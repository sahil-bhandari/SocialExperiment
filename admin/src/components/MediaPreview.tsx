import { useState } from "react";
import { countUniqueHashtags, formatFullCaption } from "../lib/buffer";
import type { ContentDraft } from "../types";

interface MediaPreviewProps {
  draft: ContentDraft;
  mediaUrl: string | null;
  mediaMime: string;
}

export function MediaPreview({ draft, mediaUrl, mediaMime }: MediaPreviewProps) {
  const [showGuides, setShowGuides] = useState(true);
  const isVertical = draft.kind === "reel" || draft.kind === "short";
  const isVideo = mediaMime.startsWith("video/") || draft.mediaName.toLowerCase().endsWith(".mp4");
  const tagCount = countUniqueHashtags(draft);
  const fullCaption = formatFullCaption(draft);

  return (
    <aside className="preview-pane" aria-label="Live post preview">
      <div className="meta-line">
        <strong>Live Preview ({draft.kind.toUpperCase()})</strong>
        {isVertical && (
          <button
            type="button"
            className="chip"
            onClick={() => setShowGuides((v) => !v)}
          >
            {showGuides ? "Hide Safe Zone" : "Show Safe Zone"}
          </button>
        )}
      </div>

      <div className={`preview-frame-wrap ratio-${draft.kind}`}>
        {mediaUrl ? (
          isVideo ? (
            <video className="preview-media" src={mediaUrl} controls playsInline muted loop />
          ) : (
            <img className="preview-media" src={mediaUrl} alt={draft.title || "Draft media preview"} />
          )
        ) : (
          <div className="preview-empty">
            No local media attached yet.
            <br />
            Choose a photo or MP4 in the editor to preview framing before sending to Buffer.
          </div>
        )}

        {isVertical && showGuides && (
          <>
            <div className="safe-top">TOP 15% UI</div>
            <div className="safe-bottom">BOTTOM 20% CAPTION</div>
          </>
        )}
      </div>

      <div className="meta-line">
        <span>Unique hashtags</span>
        <span className={tagCount > 5 ? "meta-warn" : ""}>
          {tagCount} / 5 {tagCount > 5 ? "(Instagram cap)" : ""}
        </span>
      </div>

      <div className="field">
        <label>Combined Caption Preview</label>
        <div className="preview-caption-card">
          {fullCaption || "Write a caption to preview how it will appear in Buffer."}
        </div>
      </div>
    </aside>
  );
}
