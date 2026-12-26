import { useMemo, useState } from "react";
import { countUniqueHashtags } from "../lib/buffer";
import { runComplianceChecks } from "../lib/compliance";
import { suggestHashtagsForTopic } from "../lib/hashtagSuggestions";
import type {
  AudioMode,
  ContentDraft,
  ContentKind,
  DraftStatus,
  Platform,
  ReelEditingStyle,
  ReelShot
} from "../types";

const IG_AUDIO_MOODS: { label: string; query: string }[] = [
  { label: "Quiet Felt Piano", query: "soft felt piano instrumental" },
  { label: "Coastal Dawn Ambience", query: "ocean waves sunrise ambient" },
  { label: "Warm Acoustic Drift", query: "slow acoustic guitar instrumental" },
  { label: "Twilight Bells & Pad", query: "minimalist ambient bells warm pad" },
  { label: "Solo Cello Minimal", query: "calm cello instrumental travel" }
];

interface DraftEditorProps {
  draft: ContentDraft;
  onChange: (next: ContentDraft) => void;
  onPickMedia: (file: File | null) => void;
  onDuplicate: () => void;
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
  { value: "draft", label: "1. Draft" },
  { value: "audit_passed", label: "2. Audit Passed" },
  { value: "awaiting_approval", label: "3. Awaiting Approval" },
  { value: "approved", label: "4. Approved" },
  { value: "scheduled", label: "5. Scheduled" },
  { value: "published", label: "6. Published" }
];

const EDITING_STYLES: ReelEditingStyle[] = [
  "Quiet Film Poem",
  "Kinetic Masked Reveal",
  "Editorial Frame-Switch",
  "Match-Cut & Speed-Ease",
  "Title Card to Full-Bleed"
];

export function DraftEditor({
  draft,
  onChange,
  onPickMedia,
  onDuplicate,
  onDelete,
  onOpenBuffer
}: DraftEditorProps) {
  const [subTab, setSubTab] = useState<"copy" | "visual" | "compliance">("copy");
  const [hashtagTopic, setHashtagTopic] = useState("");
  const isVideoKind = draft.kind === "reel" || draft.kind === "short" || draft.kind === "video";
  const tagCount = countUniqueHashtags(draft);
  const checks = useMemo(() => runComplianceChecks(draft), [draft]);
  const suggestions = useMemo(
    () => suggestHashtagsForTopic(hashtagTopic || draft.topic || draft.title, draft.kind),
    [hashtagTopic, draft.topic, draft.title, draft.kind]
  );

  function addSuggestedTag(tag: string) {
    const existing = draft.hashtags
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const hasTag = existing.some((t) => t.toLowerCase() === tag.toLowerCase());
    if (hasTag) return;
    if (existing.length >= 5) return;
    patch({ hashtags: [...existing, tag].join(" ") });
  }

  function applyRecommendedTags() {
    patch({ hashtags: suggestions.recommended.map((s) => s.tag).join(" ") });
  }
  const errorCount = checks.filter((c) => c.severity === "error").length;
  const warnCount = checks.filter((c) => c.severity === "warn").length;

  function patch(partial: Partial<ContentDraft>) {
    onChange({ ...draft, ...partial, updatedAt: new Date().toISOString() });
  }

  function togglePlatform(p: Platform) {
    const exists = draft.platforms.includes(p);
    const next = exists ? draft.platforms.filter((item) => item !== p) : [...draft.platforms, p];
    patch({ platforms: next.length ? next : [p] });
  }

  function addShot() {
    const lastEnd = draft.shots.length ? draft.shots[draft.shots.length - 1].endSec : 0;
    const nextEnd = Math.min(30, Number((lastEnd + 4).toFixed(1)));
    const newShot: ReelShot = {
      id: crypto.randomUUID(),
      startSec: lastEnd,
      endSec: nextEnd > lastEnd ? nextEnd : lastEnd + 3,
      visualNote: "",
      overlayText: "",
      sourceRef: "",
      transition: "Cross dissolve"
    };
    patch({ shots: [...draft.shots, newShot] });
  }

  function updateShot(id: string, partial: Partial<ReelShot>) {
    patch({
      shots: draft.shots.map((s) => (s.id === id ? { ...s, ...partial } : s))
    });
  }

  function removeShot(id: string) {
    patch({ shots: draft.shots.filter((s) => s.id !== id) });
  }

  return (
    <section className="editor-pane" aria-label="Content draft editor">
      <div className="editor-header">
        <div>
          <span className="eyebrow-mini">{draft.kind.toUpperCase()}</span>
          <h2 className="editor-title">{draft.title || "Untitled Draft"}</h2>
        </div>
        <div className="subtab-bar" role="tablist" aria-label="Editor sections">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "copy"}
            className={`subtab ${subTab === "copy" ? "active" : ""}`}
            onClick={() => setSubTab("copy")}
          >
            Copy &amp; SEO
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "visual"}
            className={`subtab ${subTab === "visual" ? "active" : ""}`}
            onClick={() => setSubTab("visual")}
          >
            {isVideoKind ? "Reel & Shots" : "Visual & Overlay"}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "compliance"}
            className={`subtab ${subTab === "compliance" ? "active" : ""}`}
            onClick={() => setSubTab("compliance")}
          >
            Compliance {errorCount > 0 ? `(${errorCount})` : ""}
          </button>
        </div>
      </div>

      {subTab === "copy" && (
        <div className="editor-stack">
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
              <label htmlFor="status">Workflow Status</label>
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
              placeholder="e.g., A New Year Arrives Quietly | VERAVIA"
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="topic">Topic / Theme</label>
              <input
                id="topic"
                type="text"
                value={draft.topic}
                onChange={(e) => patch({ topic: e.target.value })}
                placeholder="e.g., Architecture & Climate"
              />
            </div>

            <div className="field">
              <label htmlFor="locationLabel">Place Label (only if place-specific)</label>
              <input
                id="locationLabel"
                type="text"
                value={draft.locationLabel}
                onChange={(e) => patch({ locationLabel: e.target.value })}
                placeholder="Leave blank for general notes"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="hook">Opening Hook (4 to 7 words)</label>
            <input
              id="hook"
              type="text"
              value={draft.hook}
              onChange={(e) => patch({ hook: e.target.value })}
              placeholder="A new year arrives quietly."
            />
          </div>

          <div className="field">
            <label htmlFor="caption">Caption Variant A (Primary)</label>
            <textarea
              id="caption"
              rows={5}
              value={draft.caption}
              onChange={(e) => patch({ caption: e.target.value })}
              placeholder="Write your restrained editorial caption..."
            />
          </div>

          <div className="field">
            <label htmlFor="captionB">Caption Variant B (Optional A/B Test)</label>
            <textarea
              id="captionB"
              rows={3}
              value={draft.captionVariantB}
              onChange={(e) => patch({ captionVariantB: e.target.value })}
              placeholder="Alternative opening angle or shorter dispatch..."
            />
          </div>

          <div className="field">
            <label htmlFor="hashtags">
              Hashtags ({tagCount} / 5 unique)
            </label>
            <input
              id="hashtags"
              type="text"
              value={draft.hashtags}
              onChange={(e) => patch({ hashtags: e.target.value })}
              placeholder="#Veravia #SlowTravel #TravelJournal"
            />
            <div className="storyboard-box" style={{ marginTop: 8, padding: 10 }}>
              <div className="meta-line" style={{ gap: 8 }}>
                <input
                  type="text"
                  value={hashtagTopic}
                  onChange={(e) => setHashtagTopic(e.target.value)}
                  placeholder="Type a topic (e.g., Goa monsoon, Old churches, Japan streets)"
                  aria-label="Topic for hashtag suggestions"
                />
                <button
                  type="button"
                  className="btn btn-compact btn-nowrap"
                  onClick={applyRecommendedTags}
                >
                  Use Top 5
                </button>
              </div>
              <div className="inline-checks" style={{ marginTop: 6 }}>
                {suggestions.all.map((s) => {
                  const selected = draft.hashtags.toLowerCase().includes(s.tag.toLowerCase());
                  return (
                    <button
                      key={s.tag}
                      type="button"
                      className={`chip ${selected ? "active" : ""}`}
                      onClick={() => addSuggestedTag(s.tag)}
                      title={`${s.bucket}: ${s.reason}`}
                    >
                      {selected ? "✓ " : "+ "}
                      {s.tag}
                    </button>
                  );
                })}
              </div>
              <span className="helper-text">
                Curated discovery mix (capped at 5 for Instagram). No invented reach volumes or viral guarantees.
              </span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="altText">Descriptive Alt Text (Accessibility &amp; Search)</label>
            <textarea
              id="altText"
              rows={2}
              value={draft.altText}
              onChange={(e) => patch({ altText: e.target.value })}
              placeholder="Describe the scene, light, architecture, or mood clearly..."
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
              <label htmlFor="scheduleMode">Schedule Mode</label>
              <select
                id="scheduleMode"
                value={draft.scheduleMode}
                onChange={(e) =>
                  patch({ scheduleMode: e.target.value as "queue" | "now" | "custom" })
                }
              >
                <option value="queue">Add to Queue</option>
                <option value="custom">Custom Date &amp; Time</option>
                <option value="now">Publish Now (Manual)</option>
              </select>
            </div>
          </div>

          {draft.scheduleMode === "custom" && (
            <div className="field">
              <label htmlFor="scheduledFor">Scheduled Date &amp; Time (Local)</label>
              <input
                id="scheduledFor"
                type="datetime-local"
                value={draft.scheduledFor}
                onChange={(e) => patch({ scheduledFor: e.target.value })}
              />
            </div>
          )}
        </div>
      )}

      {subTab === "visual" && (
        <div className="editor-stack">
          <div className="field">
            <label htmlFor="media">Local Media File (Preview stays on device)</label>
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
              <span className="helper-text">Attached: {draft.mediaName}</span>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="editingStyle">Editorial Style / Template</label>
              <select
                id="editingStyle"
                value={draft.editingStyle}
                onChange={(e) => patch({ editingStyle: e.target.value as ReelEditingStyle })}
              >
                {EDITING_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {style}
                  </option>
                ))}
              </select>
            </div>

            {(draft.kind === "reel" || draft.kind === "short") && (
              <div className="field">
                <label htmlFor="durationSeconds">
                  Duration ({draft.durationSeconds}s / 30s max)
                </label>
                <div className="range-row">
                  <input
                    id="durationSeconds"
                    type="range"
                    min={5}
                    max={40}
                    step={1}
                    value={draft.durationSeconds || 0}
                    onChange={(e) => patch({ durationSeconds: Number(e.target.value) })}
                  />
                  <span className={`pill-mini ${draft.durationSeconds > 30 ? "err" : "ok"}`}>
                    {draft.durationSeconds}s
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="overlayHeadline">Preview Overlay Headline (Georgia)</label>
              <input
                id="overlayHeadline"
                type="text"
                value={draft.overlayHeadline}
                onChange={(e) => patch({ overlayHeadline: e.target.value })}
                placeholder="A new year arrives quietly."
              />
            </div>

            <div className="field">
              <label htmlFor="overlaySubline">Overlay Subline (Optional)</label>
              <input
                id="overlaySubline"
                type="text"
                value={draft.overlaySubline}
                onChange={(e) => patch({ overlaySubline: e.target.value })}
                placeholder="Short secondary line"
              />
            </div>
          </div>

          <div className="inline-checks">
            <label className="check-pill">
              <input
                type="checkbox"
                checked={draft.showOverlayCard}
                onChange={(e) => patch({ showOverlayCard: e.target.checked })}
              />
              Translucent charcoal text backing
            </label>
            <label className="check-pill">
              <input
                type="checkbox"
                checked={draft.showWatermark}
                onChange={(e) => patch({ showWatermark: e.target.checked })}
              />
              Official V monogram watermark
            </label>
          </div>

          {isVideoKind && (
            <div className="storyboard-box">
              <div className="meta-line">
                <strong>Audio &amp; Instagram Music Library</strong>
                <div className="inline-checks">
                  <a
                    href="https://www.instagram.com/reels/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="chip"
                    style={{ textDecoration: "none" }}
                  >
                    Browse IG Reels
                  </a>
                  <a
                    href="https://www.facebook.com/sound/collection/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="chip"
                    style={{ textDecoration: "none" }}
                  >
                    Meta Sound Collection
                  </a>
                </div>
              </div>

              <div className="field">
                <label htmlFor="audioMode">Audio Source</label>
                <select
                  id="audioMode"
                  value={draft.audioMode}
                  onChange={(e) => patch({ audioMode: e.target.value as AudioMode })}
                >
                  <option value="original">Original / Cleared Ambient Audio (auto-publish OK)</option>
                  <option value="instagram_native">Instagram In-App Audio (Buffer mobile reminder)</option>
                </select>
              </div>

              {draft.audioMode === "instagram_native" && (
                <>
                  <p className="helper-text" style={{ margin: 0 }}>
                    Instagram does not allow third-party apps or Buffer to stream or auto-attach copyrighted IG tracks. Browse a mood below, paste the saved track details here, and Buffer will send a mobile notification so you can attach it in-app.
                  </p>

                  <div className="inline-checks">
                    {IG_AUDIO_MOODS.map((m) => (
                      <button
                        key={m.label}
                        type="button"
                        className="chip"
                        onClick={() => patch({ instagramAudioTitle: m.query })}
                        title={`Use search cue: ${m.query}`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="igAudioTitle">Track Name / Artist or Mood Query</label>
                      <input
                        id="igAudioTitle"
                        type="text"
                        value={draft.instagramAudioTitle}
                        onChange={(e) => patch({ instagramAudioTitle: e.target.value })}
                        placeholder="e.g., Soft Felt Piano — Artist"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="igAudioStart">Start Offset (seconds)</label>
                      <input
                        id="igAudioStart"
                        type="number"
                        min={0}
                        max={180}
                        value={draft.instagramAudioStartSec}
                        onChange={(e) =>
                          patch({ instagramAudioStartSec: Number(e.target.value) || 0 })
                        }
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="igAudioUrl">Saved Instagram Audio / Reel URL</label>
                    <input
                      id="igAudioUrl"
                      type="text"
                      value={draft.instagramAudioUrl}
                      onChange={(e) => patch({ instagramAudioUrl: e.target.value })}
                      placeholder="https://www.instagram.com/reels/audio/..."
                    />
                  </div>

                  <label className="check-pill">
                    <input
                      type="checkbox"
                      checked={draft.instagramAudioCommercialOk}
                      onChange={(e) =>
                        patch({ instagramAudioCommercialOk: e.target.checked })
                      }
                    />
                    Verified available for Instagram Business / Commercial use
                  </label>
                </>
              )}
            </div>
          )}

          {isVideoKind && (
            <div className="storyboard-box">
              <div className="meta-line">
                <strong>Storyboard &amp; Shot List ({draft.shots.length})</strong>
                <button type="button" className="btn" onClick={addShot}>
                  + Add Shot
                </button>
              </div>
              {draft.shots.length === 0 ? (
                <p className="helper-text">
                  No shots planned yet. Add 4 to 7 timestamped shots with unique stock/original source refs.
                </p>
              ) : (
                <div className="shot-list">
                  {draft.shots.map((shot, idx) => (
                    <div key={shot.id} className="shot-card">
                      <div className="shot-head">
                        <span className="shot-num">Shot {idx + 1}</span>
                        <div className="shot-times">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={shot.startSec}
                            aria-label="Shot start seconds"
                            onChange={(e) => updateShot(shot.id, { startSec: Number(e.target.value) })}
                          />
                          <span>to</span>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={shot.endSec}
                            aria-label="Shot end seconds"
                            onChange={(e) => updateShot(shot.id, { endSec: Number(e.target.value) })}
                          />
                          <span>s</span>
                        </div>
                        <button
                          type="button"
                          className="chip"
                          onClick={() => removeShot(shot.id)}
                          aria-label={`Remove shot ${idx + 1}`}
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        type="text"
                        value={shot.visualNote}
                        onChange={(e) => updateShot(shot.id, { visualNote: e.target.value })}
                        placeholder="Visual subject & framing"
                      />
                      <input
                        type="text"
                        value={shot.overlayText}
                        onChange={(e) => updateShot(shot.id, { overlayText: e.target.value })}
                        placeholder="On-screen poetic line (optional)"
                      />
                      <div className="field-row">
                        <input
                          type="text"
                          value={shot.sourceRef}
                          onChange={(e) => updateShot(shot.id, { sourceRef: e.target.value })}
                          placeholder="Source / Asset ID (never reuse)"
                        />
                        <input
                          type="text"
                          value={shot.transition}
                          onChange={(e) => updateShot(shot.id, { transition: e.target.value })}
                          placeholder="Transition"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {subTab === "compliance" && (
        <div className="editor-stack">
          <div className="compliance-summary">
            <span className={`pill-mini ${errorCount > 0 ? "err" : "ok"}`}>
              {errorCount} blocking {errorCount === 1 ? "error" : "errors"}
            </span>
            <span className={`pill-mini ${warnCount > 0 ? "warn" : "ok"}`}>
              {warnCount} {warnCount === 1 ? "warning" : "warnings"}
            </span>
          </div>

          <ul className="check-list">
            {checks.map((c) => (
              <li key={c.id} className={`check-item ${c.severity}`}>
                <span className="check-dot" aria-hidden="true" />
                <div>
                  <strong>{c.label}</strong>
                  <p>{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="field">
            <label htmlFor="sourceUrls">Primary Source URLs (one per line)</label>
            <textarea
              id="sourceUrls"
              rows={2}
              value={draft.sourceUrls}
              onChange={(e) => patch({ sourceUrls: e.target.value })}
              placeholder="https://..."
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label className="check-pill">
                <input
                  type="checkbox"
                  checked={draft.aiAssisted}
                  onChange={(e) => patch({ aiAssisted: e.target.checked })}
                />
                AI-generated / AI-assisted
              </label>
            </div>

            <div className="field">
              <label htmlFor="reviewedOn">Human Editor Reviewed On</label>
              <input
                id="reviewedOn"
                type="date"
                value={draft.humanEditorReviewedOn}
                onChange={(e) => patch({ humanEditorReviewedOn: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="approvedBy">Human Approved By (required before scheduling)</label>
            <input
              id="approvedBy"
              type="text"
              value={draft.humanApprovedBy}
              onChange={(e) => patch({ humanApprovedBy: e.target.value })}
              placeholder="Owner name"
            />
          </div>

          <div className="field">
            <label htmlFor="notes">Internal Production Notes</label>
            <textarea
              id="notes"
              rows={2}
              value={draft.notes}
              onChange={(e) => patch({ notes: e.target.value })}
              placeholder="Buffer ID, rights reference, audio reminders..."
            />
          </div>
        </div>
      )}

      <div className="editor-footer">
        <div className="inline-checks">
          <button type="button" className="btn btn-primary" onClick={onOpenBuffer}>
            Buffer Handoff
          </button>
          <button type="button" className="btn" onClick={onDuplicate}>
            Duplicate
          </button>
        </div>
        <button type="button" className="btn btn-danger" onClick={onDelete}>
          Delete
        </button>
      </div>
    </section>
  );
}
