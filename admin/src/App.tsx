import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnalyticsView } from "./components/AnalyticsView";
import { AuthGate } from "./components/AuthGate";
import { BufferModal } from "./components/BufferModal";
import { DesignStudioView } from "./components/DesignStudioView";
import { DraftEditor } from "./components/DraftEditor";
import { MediaPreview } from "./components/MediaPreview";
import { PipelineView } from "./components/PipelineView";
import { ScheduleView } from "./components/ScheduleView";
import { VideoStudioView } from "./components/VideoStudioView";
import { createEncryptedVault, encryptWithKey, unlockEncryptedVault } from "./lib/crypto";
import {
  checkLocalBridge,
  fetchRepoDrafts,
  fetchRepoMetrics,
  saveDraftToRepo,
  saveRepoMetrics
} from "./lib/repoSync";
import {
  clearVaultRecord,
  createDefaultVault,
  normalizeVault,
  readVaultRecord,
  writeVaultRecord
} from "./lib/storage";
import type {
  AccountSnapshot,
  AdminTab,
  ContentDraft,
  ContentKind,
  DraftStatus,
  PostMetricRow,
  VaultPayload
} from "./types";

const FILTERS: { value: "all" | ContentKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "post", label: "Posts" },
  { value: "picture", label: "Pictures" },
  { value: "reel", label: "Reels" },
  { value: "short", label: "Shorts" },
  { value: "video", label: "Videos" }
];

const NAV_TABS: { value: AdminTab; label: string }[] = [
  { value: "editor", label: "Editor Studio" },
  { value: "design", label: "Design Studio" },
  { value: "video", label: "Video Studio" },
  { value: "pipeline", label: "Pipeline" },
  { value: "schedule", label: "Schedule" },
  { value: "analytics", label: "Analytics" }
];

function shortStatusLabel(status: DraftStatus): string {
  switch (status) {
    case "audit_passed":
      return "audited";
    case "awaiting_approval":
      return "review";
    default:
      return status;
  }
}

export default function App() {
  const [record, setRecord] = useState(() => readVaultRecord());
  const [vault, setVault] = useState<VaultPayload | null>(null);
  const keyRef = useRef<CryptoKey | null>(null);
  const saltRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  const [tab, setTab] = useState<AdminTab>("editor");
  const [filter, setFilter] = useState<"all" | ContentKind>("all");
  const [selectedId, setSelectedId] = useState<string>("");
  const [mediaMap, setMediaMap] = useState<Record<string, { url: string; mime: string }>>({});
  const [showBuffer, setShowBuffer] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [bridgeAvailable, setBridgeAvailable] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void checkLocalBridge().then(setBridgeAvailable);
  }, []);

  const lockVault = useCallback(() => {
    keyRef.current = null;
    saltRef.current = null;
    setVault(null);
    setShowBuffer(false);
    setShowSettings(false);
  }, []);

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
    const normalized = normalizeVault(payload);
    keyRef.current = key;
    saltRef.current = salt;
    setVault(normalized);
    setSelectedId(normalized.drafts[0]?.id ?? "");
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
      topic: "",
      locationLabel: "",
      hook: "",
      caption: "",
      captionVariantB: "",
      altText: "",
      hashtags: "#VERAVIA",
      platforms: kind === "short" || kind === "video" ? ["youtube"] : ["instagram"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: "draft",
      mediaName: "",
      durationSeconds: kind === "reel" || kind === "short" ? 20 : 0,
      editingStyle: "Quiet Film Poem",
      audioMode: "original",
      instagramAudioTitle: "",
      instagramAudioUrl: "",
      instagramAudioStartSec: 0,
      instagramAudioCommercialOk: false,
      overlayHeadline: "",
      overlaySubline: "",
      showWatermark: true,
      showOverlayCard: true,
      shots: [],
      sourceUrls: "",
      aiAssisted: false,
      humanEditorReviewedOn: "",
      humanApprovedBy: "",
      notes: "",
      updatedAt: new Date().toISOString()
    };
    const next: VaultPayload = { ...vault, drafts: [item, ...vault.drafts] };
    void persistVault(next);
    setSelectedId(item.id);
    setFilter("all");
    setTab("editor");
  }

  function updateDraft(updated: ContentDraft) {
    if (!vault) return;
    const next: VaultPayload = {
      ...vault,
      drafts: vault.drafts.map((d) => (d.id === updated.id ? updated : d))
    };
    void persistVault(next);
  }

  function updateStatus(id: string, status: DraftStatus) {
    if (!vault) return;
    const next: VaultPayload = {
      ...vault,
      drafts: vault.drafts.map((d) =>
        d.id === id ? { ...d, status, updatedAt: new Date().toISOString() } : d
      )
    };
    void persistVault(next);
  }

  function duplicateDraft(id: string) {
    if (!vault) return;
    const src = vault.drafts.find((d) => d.id === id);
    if (!src) return;
    const copy: ContentDraft = {
      ...src,
      id: crypto.randomUUID(),
      title: `${src.title} (Copy)`,
      status: "draft",
      humanApprovedBy: "",
      scheduledFor: "",
      updatedAt: new Date().toISOString(),
      shots: src.shots.map((s) => ({ ...s, id: crypto.randomUUID() }))
    };
    void persistVault({ ...vault, drafts: [copy, ...vault.drafts] });
    setSelectedId(copy.id);
    setTab("editor");
  }

  function deleteDraft(id: string) {
    if (!vault) return;
    if (!window.confirm("Delete this draft permanently?")) return;
    const rest = vault.drafts.filter((d) => d.id !== id);
    void persistVault({ ...vault, drafts: rest });
    if (selectedId === id) setSelectedId(rest[0]?.id ?? "");
  }

  function handleOpenDraft(id: string) {
    setSelectedId(id);
    setTab("editor");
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

  function updateMetrics(metrics: PostMetricRow[]) {
    if (!vault) return;
    void persistVault({ ...vault, metrics });
  }

  function updateAccounts(accounts: AccountSnapshot[]) {
    if (!vault) return;
    void persistVault({ ...vault, accounts });
  }

  async function handleSyncFromRepo() {
    if (!vault) return;
    setSyncNotice(null);
    try {
      const [repoDrafts, repoMetrics] = await Promise.all([fetchRepoDrafts(), fetchRepoMetrics()]);
      const existingById = new Map(vault.drafts.map((d) => [d.id, d]));
      let updatedCount = 0;
      let addedCount = 0;
      for (const rd of repoDrafts) {
        if (existingById.has(rd.id)) {
          existingById.set(rd.id, rd);
          updatedCount += 1;
        } else {
          existingById.set(rd.id, rd);
          addedCount += 1;
        }
      }
      const mergedDrafts = Array.from(existingById.values());
      const nextMetrics = repoMetrics.length > 0 ? repoMetrics : vault.metrics;
      await persistVault({ ...vault, drafts: mergedDrafts, metrics: nextMetrics });
      setSyncNotice({
        ok: true,
        text: `Synced repo: ${addedCount} added, ${updatedCount} refreshed, ${repoMetrics.length} metric rows.`
      });
    } catch (err) {
      setSyncNotice({
        ok: false,
        text: err instanceof Error ? err.message : "Failed to sync from repo."
      });
    }
  }

  async function handleSaveToRepo() {
    if (!vault) return;
    setSyncNotice(null);
    if (tab === "analytics") {
      const res = await saveRepoMetrics(vault.metrics);
      setSyncNotice(
        res.ok
          ? { ok: true, text: "Saved metrics to data/post-performance.csv." }
          : { ok: false, text: res.error || "Failed to save metrics." }
      );
      return;
    }
    if (!activeDraft) return;
    const res = await saveDraftToRepo(activeDraft);
    setSyncNotice(
      res.ok
        ? { ok: true, text: `Saved draft to ${res.file}.` }
        : { ok: false, text: res.error || "Failed to save draft." }
    );
  }

  const activeMedia = activeDraft ? mediaMap[activeDraft.id] : undefined;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="topbar-brand">
            <strong>VERAVIA</strong>
            <span>Social Media Admin Console</span>
          </div>
          <nav className="nav-tabs" aria-label="Admin console views">
            {NAV_TABS.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`nav-tab ${tab === item.value ? "active" : ""}`}
                onClick={() => setTab(item.value)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="topbar-actions">
          {bridgeAvailable && (
            <>
              <button type="button" className="btn btn-compact" onClick={() => void handleSyncFromRepo()} title="Pull latest stories & metrics from repository">
                Sync
              </button>
              {(tab === "editor" || tab === "analytics") && (
                <button type="button" className="btn btn-accent btn-compact" onClick={() => void handleSaveToRepo()} title="Write changes back to repository">
                  {tab === "analytics" ? "Save CSV" : "Save"}
                </button>
              )}
            </>
          )}
          <button type="button" className="btn btn-primary" onClick={() => addDraft("reel")}>
            + New Draft
          </button>
          <button type="button" className="btn" onClick={() => setShowSettings(true)}>
            Settings
          </button>
          <button type="button" className="btn" onClick={lockVault}>
            Lock
          </button>
        </div>
      </header>

      {syncNotice && (
        <div
          className={`toast ${syncNotice.ok ? "" : "error"}`}
          role="status"
          style={{ margin: "10px 22px 0" }}
        >
          {syncNotice.text}
        </div>
      )}

      {tab === "editor" && (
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
                    <span className={`status-pill ${d.status}`}>{shortStatusLabel(d.status)}</span>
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
                onDuplicate={() => duplicateDraft(activeDraft.id)}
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
      )}

      {tab === "design" && (
        <DesignStudioView
          activeDraft={activeDraft}
          onAttachExport={(fileName, headline, subline) => {
            if (!activeDraft) return;
            updateDraft({
              ...activeDraft,
              mediaName: fileName,
              overlayHeadline: headline,
              overlaySubline: subline
            });
          }}
        />
      )}

      {tab === "video" && (
        <VideoStudioView
          activeDraft={activeDraft}
          bridgeAvailable={bridgeAvailable}
          onAttachRendered={(fileName, durationSec) => {
            if (!activeDraft) return;
            updateDraft({
              ...activeDraft,
              mediaName: fileName,
              durationSeconds: Math.round(durationSec)
            });
          }}
        />
      )}

      {tab === "pipeline" && (
        <PipelineView
          drafts={vault.drafts}
          bridgeAvailable={bridgeAvailable}
          onOpenDraft={handleOpenDraft}
          onUpdateStatus={updateStatus}
          onNewDraft={addDraft}
          onDuplicate={duplicateDraft}
          onDelete={deleteDraft}
        />
      )}

      {tab === "schedule" && (
        <ScheduleView
          drafts={vault.drafts}
          bridgeAvailable={bridgeAvailable}
          onOpenDraft={handleOpenDraft}
        />
      )}

      {tab === "analytics" && (
        <AnalyticsView
          metrics={vault.metrics}
          accounts={vault.accounts}
          onChangeMetrics={updateMetrics}
          onChangeAccounts={updateAccounts}
        />
      )}

      {showBuffer && activeDraft && (
        <BufferModal
          draft={activeDraft}
          settings={vault.settings}
          onClose={() => setShowBuffer(false)}
          onMarkQueued={() =>
            updateDraft({ ...activeDraft, status: "scheduled", updatedAt: new Date().toISOString() })
          }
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
              Values below are encrypted with your vault passphrase inside this browser only and are never committed to Git.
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
