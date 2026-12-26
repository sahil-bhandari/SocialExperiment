import { useState } from "react";
import { buildBufferQueueJson, formatFullCaption, sendToBufferApi } from "../lib/buffer";
import type { BufferSettings, ContentDraft } from "../types";

interface BufferModalProps {
  draft: ContentDraft;
  settings: BufferSettings;
  onClose: () => void;
  onMarkQueued: () => void;
}

export function BufferModal({ draft, settings, onClose, onMarkQueued }: BufferModalProps) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const fullCaption = formatFullCaption(draft);

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice({ ok: true, text: `${label} copied to clipboard.` });
    } catch {
      setNotice({ ok: false, text: `Could not copy ${label}. Select and copy manually.` });
    }
  }

  function downloadJson() {
    const blob = new Blob([buildBufferQueueJson(draft)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${draft.kind}-${draft.id.slice(0, 8)}-buffer.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ ok: true, text: "Exported Buffer queue payload JSON." });
  }

  async function handleDirectSend() {
    setBusy(true);
    const result = await sendToBufferApi(draft, settings);
    setBusy(false);
    setNotice({ ok: result.ok, text: result.message });
    if (result.ok) onMarkQueued();
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Send to Buffer Queue">
      <div className="modal-card">
        <div className="modal-head">
          <h2>Send to Buffer Queue</h2>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>
          Channels: <strong>{draft.platforms.join(", ")}</strong> · Type:{" "}
          <strong>{draft.kind.toUpperCase()}</strong> · Mode:{" "}
          <strong>{draft.scheduleMode}</strong>
        </p>

        {draft.audioMode === "instagram_native" && (
          <div className="toast" style={{ margin: 0 }}>
            <strong>Use Buffer Mobile Notification:</strong> Instagram in-app audio cannot be attached via API. Select{" "}
            <em>Reminder / Notification</em> in Buffer, then add{" "}
            <strong>{draft.instagramAudioTitle || "your saved track"}</strong>
            {draft.instagramAudioStartSec > 0 ? ` at ${draft.instagramAudioStartSec}s` : ""} inside the Instagram app.
          </div>
        )}

        <div className="field">
          <label>Ready-to-Post Caption</label>
          <textarea readOnly rows={6} value={fullCaption} />
        </div>

        {notice && (
          <div className={`toast ${notice.ok ? "" : "error"}`} role="status">
            {notice.text}
          </div>
        )}

        <div className="inline-checks">
          <button type="button" className="btn" onClick={() => copyText(fullCaption, "Caption")}>
            Copy Caption
          </button>
          {draft.platforms.includes("youtube") && (
            <button type="button" className="btn" onClick={() => copyText(draft.title, "YouTube title")}>
              Copy YT Title
            </button>
          )}
          <button type="button" className="btn" onClick={downloadJson}>
            Export Queue JSON
          </button>
          <a
            href="https://publish.buffer.com/schedule"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
          >
            Open Buffer Queue
          </a>
        </div>

        <div className="meta-line" style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          <button type="button" className="btn btn-accent" disabled={busy} onClick={handleDirectSend}>
            {busy ? "Sending…" : "Try Direct Buffer API Push"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              onMarkQueued();
              setNotice({ ok: true, text: "Draft marked as Queued in Buffer." });
            }}
          >
            Mark as Queued
          </button>
        </div>
      </div>
    </div>
  );
}
