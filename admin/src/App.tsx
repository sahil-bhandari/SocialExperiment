import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthGate } from "./components/AuthGate";
import { BufferModal } from "./components/BufferModal";
import { DraftEditor } from "./components/DraftEditor";
import { MediaPreview } from "./components/MediaPreview";
import { createEncryptedVault, encryptWithKey, unlockEncryptedVault } from "./lib/crypto";
import { clearVaultRecord, createDefaultVault, readVaultRecord, writeVaultRecord } from "./lib/storage";
import type { ContentDraft, ContentKind, VaultPayload } from "./types";

const FILTERS: { value: "all" | ContentKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "post", label: "Posts" },
  { value: "picture", label: "Pictures" },
  { value: "reel", label: "Reels" },
  { value: "short", label: "Shorts" },
  { value: "video", label: "Videos" }
];

export default function App() {
  const [record, setRecord] = useState(() => readVaultRecord());
  const [vault, setVault] = useState<VaultPayload | null>(null);
  const keyRef = useRef<CryptoKey | null>(null);
  const saltRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  const [filter, setFilter] = useState<"all" | ContentKind>("all");
  const [selectedId, setSelectedId] = useState<string>("");
  const [mediaMap, setMediaMap] = useState<Record<string, { url: string; mime: string }>>({});
  const [showBuffer, setShowBuffer] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const lockVault = useCallback(() => {
    keyRef.current = null;
    saltRef.current = null;
    setVault(null);
    setShowBuffer(false);
    setShowSettings(false);
  }, []);

  // Auto-lock after idle minutes
  useEffect(() => {
    if (!vault) return;
    const mins = Math.max(1, vault.settings.idleLockMinutes || 15);
    let timer = window.setTimeout(lockVault, mins * 60 * 1000);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(lockVault, mins * 60 * 1000);
    };
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
    };
  }, [vault, lockVault]);

  const persistVault = useCallback(async (next: VaultPayload) => {
    setVault(next);
    if (keyRef.current && saltRef.current) {
      const updated = await encryptWithKey(keyRef.current, saltRef.current, next);
      writeVaultRecord(updated);
      setRecord(updated);
    }
  }, []);

  async function handleCreateVault(passphrase: string) {
    const initial = createDefaultVault();
    const { record: rec, key, salt } = await createEncryptedVault(passphrase, initial);
    writeVaultRecord(rec);
    keyRef.current = key;
    saltRef.current = salt;
    setRecord(rec);
    setVault(initial);
    setSelectedId(initial.drafts[0]?.id ?? "");
  }

  async function handleUnlock(passphrase: string) {
    if (!record) throw new Error("No vault");
    const { payload, key, salt } = await unlockEncryptedVault(passphrase, record);
    keyRef.current = key;
    saltRef.current = salt;
    setVault(payload);
    setSelectedId(payload.drafts[0]?.id ?? "");
  }

  function handleResetVault() {
    clearVaultRecord();
    setRecord(null);
    lockVault();
  }

  const filteredDrafts = useMemo(() => {
    if (!vault) return [];
    return filter === "all" ? vault.drafts : vault.drafts.filter((d) => d.kind === filter);
  }, [vault, filter]);

  const activeDraft = useMemo(() => {
    if (!vault) return null;
    return vault.drafts.find((d) => d.id === selectedId) ?? filteredDrafts[0] ?? null;
  }, [vault, selectedId, filteredDrafts]);

  if (!vault) {
    return (
      <AuthGate
        hasVault={Boolean(record)}
        onCreateVault={handleCreateVault}
        onUnlock={handleUnlock}
        onResetVault={handleResetVault}
      />
    );
  }

  function addDraft(kind: ContentKind = "reel") {
    if (!vault) return;
    const item: ContentDraft = {
      id: crypto.randomUUID(),
      kind,
      title: `Untitled ${kind}`,
      caption: "",
      hashtags: "#VERAVIA",
      platforms: kind === "short" || kind === "video" ? ["youtube"] : ["instagram"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: "draft",
      mediaName: "",
      notes: "",
      updatedAt: new Date().toISOString()
    };
    const next: VaultPayload = { ...vault, drafts: [item, ...vault.drafts] };
    void persistVault(next);
    setSelectedId(item.id);
    setFilter("all");
  }

  function updateDraft(updated: ContentDraft) {
    if (!vault) return;
    const next: VaultPayload = {
      ...vault,
      drafts: vault.drafts.map((d) => (d.id === updated.id ? updated : d))
    };
    void persistVault(next);
  }

  function deleteDraft(id: string) {
    if (!vault) return;
    if (!window.confirm("Delete this draft permanently?")) return;
    const rest = vault.drafts.filter((d) => d.id !== id);
    void persistVault({ ...vault, drafts: rest });
    setSelectedId(rest[0]?.id ?? "");
  }

  function handlePickMedia(draftId: string, file: File | null) {
    setMediaMap((prev) => {
      const old = prev[draftId];
      if (old) URL.revokeObjectURL(old.url);
      if (!file) {
        const clone = { ...prev };
        delete clone[draftId];
        return clone;
      }
      return { ...prev, [draftId]: { url: URL.createObjectURL(file), mime: file.type } };
    });
  }

  const activeMedia = activeDraft ? mediaMap[activeDraft.id] : undefined;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <strong>VERAVIA</strong>
          <span>Admin Content Studio · Encrypted Local Vault</span>
        </div>
        <div className="topbar-actions">
          <button type="button" className="btn btn-primary" onClick={() => addDraft("reel")}>
            + New Draft
          </button>
          <button type="button" className="btn" onClick={() => setShowSettings(true)}>
            Buffer Settings
          </button>
          <button type="button" className="btn" onClick={lockVault}>
            Lock
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar" aria-label="Content drafts">
          <div className="filter-row">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`chip ${filter === f.value ? "active" : ""}`}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="draft-list">
            {filteredDrafts.length === 0 && (
              <p style={{ fontSize: 12, color: "var(--muted)" }}>No drafts in this category yet.</p>
            )}
            {filteredDrafts.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`draft-item ${activeDraft?.id === d.id ? "active" : ""}`}
                onClick={() => setSelectedId(d.id)}
              >
                <div className="draft-item-top">
                  <span>{d.kind}</span>
                  <span className={`status-pill ${d.status}`}>{d.status}</span>
                </div>
                <span className="draft-title">{d.title || "Untitled draft"}</span>
              </button>
            ))}
          </div>
        </aside>

        {activeDraft ? (
          <>
            <DraftEditor
              draft={activeDraft}
              onChange={updateDraft}
              onPickMedia={(file) => handlePickMedia(activeDraft.id, file)}
              onDelete={() => deleteDraft(activeDraft.id)}
              onOpenBuffer={() => setShowBuffer(true)}
            />
            <MediaPreview
              draft={activeDraft}
              mediaUrl={activeMedia?.url ?? null}
              mediaMime={activeMedia?.mime ?? ""}
            />
          </>
        ) : (
          <main className="editor-pane" style={{ gridColumn: "2 / -1", placeItems: "center" }}>
            <button type="button" className="btn btn-primary" onClick={() => addDraft("reel")}>
              Create Your First Draft
            </button>
          </main>
        )}
      </div>

      {showBuffer && activeDraft && (
        <BufferModal
          draft={activeDraft}
          settings={vault.settings}
          onClose={() => setShowBuffer(false)}
          onMarkQueued={() => updateDraft({ ...activeDraft, status: "queued" })}
        />
      )}

      {showSettings && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Buffer Settings">
          <div className="modal-card">
            <div className="modal-head">
              <h2>Buffer &amp; Vault Settings</h2>
              <button type="button" className="btn" onClick={() => setShowSettings(false)}>
                Close
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
              Values below are encrypted with your vault passphrase inside this browser only — never committed to Git.
            </p>
            <div className="field">
              <label htmlFor="buf-token">Buffer API Token (optional)</label>
              <input
                id="buf-token"
                type="password"
                value={vault.settings.apiToken}
                onChange={(e) =>
                  void persistVault({
                    ...vault,
                    settings: { ...vault.settings, apiToken: e.target.value }
                  })
                }
                placeholder="Stored encrypted locally"
              />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="ig-id">Instagram Profile ID</label>
                <input
                  id="ig-id"
                  type="text"
                  value={vault.settings.instagramProfileId}
                  onChange={(e) =>
                    void persistVault({
                      ...vault,
                      settings: { ...vault.settings, instagramProfileId: e.target.value }
                    })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="yt-id">YouTube Profile ID</label>
                <input
                  id="yt-id"
                  type="text"
                  value={vault.settings.youtubeProfileId}
                  onChange={(e) =>
                    void persistVault({
                      ...vault,
                      settings: { ...vault.settings, youtubeProfileId: e.target.value }
                    })
                  }
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="idle-mins">Auto-lock after idle minutes</label>
              <input
                id="idle-mins"
                type="number"
                min={1}
                max={120}
                value={vault.settings.idleLockMinutes}
                onChange={(e) =>
                  void persistVault({
                    ...vault,
                    settings: { ...vault.settings, idleLockMinutes: Number(e.target.value) || 15 }
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
