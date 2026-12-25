import type { ContentDraft, ContentKind, DraftStatus, Platform } from "../types";

interface DraftEditorProps {
  draft: ContentDraft;
  onChange: (next: ContentDraft) => void;
  onPickMedia: (file: File | null) => void;
  onDelete: () => void;
  onOpenBuffer: () => void;
}

const KINDS: { value: ContentKind; label: string }[] = [
  { value: "post", label: "Post" },
  { value: "picture", label: "Picture (4:5)" },
  { value: "reel", label: "Reel (9:16)" },
  { value: "short", label: "YouTube Short (9:16)" },
  { value: "video", label: "Video (16:9)" }
];

const STATUSES: { value: DraftStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "ready", label: "Ready" },
  { value: "queued", label: "Queued in Buffer" },
  { value: "sent", label: "Sent" }
];

export function DraftEditor({
  draft,
  onChange,
  onPickMedia,
  onDelete,
  onOpenBuffer
}: DraftEditorProps) {
  function togglePlatform(p: Platform) {
    const exists = draft.platforms.includes(p);
    const next = exists ? draft.platforms.filter((item) => item !== p) : [...draft.platforms, p];
    onChange({ ...draft, platforms: next.length ? next : [p], updatedAt: new Date().toISOString() });
  }

  function patch(partial: Partial<ContentDraft>) {
    onChange({ ...draft, ...partial, updatedAt: new Date().toISOString() });
  }

  return (
    <section className="editor-pane" aria-label="Content draft editor">
      <div className="field-row">
        <div className="field">
          <label htmlFor="kind">Content Type</label>
          <select
            id="kind"
            value={draft.kind}
            onChange={(e) => patch({ kind: e.target.value as ContentKind })}
          >
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="status">Status</label>
          <select
            id="status"
            value={draft.status}
            onChange={(e) => patch({ status: e.target.value as DraftStatus })}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="title">Title (YouTube / Internal Reference)</label>
        <input
          id="title"
          type="text"
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder="e.g., December in Warm Light — VERAVIA"
        />
      </div>

      <div className="field">
        <label htmlFor="media">Local Media File (Preview Only — Stays on Device)</label>
        <input
          id="media"
          type="file"
          accept="image/*,video/*"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            onPickMedia(file);
            patch({ mediaName: file ? file.name : "" });
          }}
        />
        {draft.mediaName && (
          <span style={{ fontSize: 12, color: "var(--muted)" }}>Selected: {draft.mediaName}</span>
        )}
      </div>

      <div className="field">
        <label htmlFor="caption">Caption / Description</label>
        <textarea
          id="caption"
          rows={6}
          value={draft.caption}
          onChange={(e) => patch({ caption: e.target.value })}
          placeholder="Write your editorial caption or story..."
        />
      </div>

      <div className="field">
        <label htmlFor="hashtags">Hashtags (Keep total unique ≤ 5 for Instagram)</label>
        <input
          id="hashtags"
          type="text"
          value={draft.hashtags}
          onChange={(e) => patch({ hashtags: e.target.value })}
          placeholder="#ChristmasLights #TravelStories #VERAVIA"
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label>Target Channels</label>
          <div className="inline-checks">
            <label className="check-pill">
              <input
                type="checkbox"
                checked={draft.platforms.includes("instagram")}
                onChange={() => togglePlatform("instagram")}
              />
              Instagram
            </label>
            <label className="check-pill">
              <input
                type="checkbox"
                checked={draft.platforms.includes("youtube")}
                onChange={() => togglePlatform("youtube")}
              />
              YouTube
            </label>
          </div>
        </div>

        <div className="field">
          <label htmlFor="schedule">Schedule Mode</label>
          <select
            id="schedule"
            value={draft.scheduleMode}
            onChange={(e) => patch({ scheduleMode: e.target.value as ContentDraft["scheduleMode"] })}
          >
            <option value="queue">Add to Buffer Queue</option>
            <option value="now">Publish Now</option>
            <option value="custom">Custom Date &amp; Time</option>
          </select>
        </div>
      </div>

      {draft.scheduleMode === "custom" && (
        <div className="field">
          <label htmlFor="scheduledFor">Scheduled Date &amp; Time</label>
          <input
            id="scheduledFor"
            type="datetime-local"
            value={draft.scheduledFor}
            onChange={(e) => patch({ scheduledFor: e.target.value })}
          />
        </div>
      )}

      <div className="field">
        <label htmlFor="notes">Rights / Production Notes</label>
        <textarea
          id="notes"
          rows={3}
          value={draft.notes}
          onChange={(e) => patch({ notes: e.target.value })}
          placeholder="Stock source URLs, licence check date, music rights, location accuracy..."
        />
      </div>

      <div className="meta-line" style={{ gap: 10, justifyContent: "flex-end", paddingTop: 6 }}>
        <button type="button" className="btn btn-danger" onClick={onDelete}>
          Delete Draft
        </button>
        <button type="button" className="btn btn-accent" onClick={onOpenBuffer}>
          Send to Buffer Queue
        </button>
      </div>
    </section>
  );
}
