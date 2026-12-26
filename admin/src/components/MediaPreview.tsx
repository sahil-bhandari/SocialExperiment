import { useMemo, useState } from "react";
import { countUniqueHashtags, formatFullCaption } from "../lib/buffer";
import { runComplianceChecks } from "../lib/compliance";
import type { ContentDraft } from "../types";

interface MediaPreviewProps {
  draft: ContentDraft;
  mediaUrl: string | null;
  mediaMime: string;
}

export function MediaPreview({ draft, mediaUrl, mediaMime }: MediaPreviewProps) {
  const [showGuides, setShowGuides] = useState(true);
  const [variant, setVariant] = useState<"a" | "b">("a");

  const isVertical = draft.kind === "reel" || draft.kind === "short";
  const isVideo = mediaMime.startsWith("video/") || draft.mediaName.toLowerCase().endsWith(".mp4");
  const tagCount = countUniqueHashtags(draft);
  const checks = useMemo(() => runComplianceChecks(draft), [draft]);
  const errorCount = checks.filter((c) => c.severity === "error").length;

  const captionToShow =
    variant === "b" && draft.captionVariantB.trim()
      ? `${draft.captionVariantB.trim()}${draft.hashtags.trim() ? `\n\n${draft.hashtags.trim()}` : ""}`
      : formatFullCaption(draft);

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
            {showGuides ? "Hide Guides" : "Show Guides"}
          </button>
        )}
      </div>

      <div className={`preview-frame-wrap ratio-${draft.kind}`}>
        {mediaUrl ? (
          isVideo ? (
            <video className="preview-media" src={mediaUrl} controls playsInline muted loop />
          ) : (
            <img className="preview-media" src={mediaUrl} alt={draft.altText || draft.title || "Draft preview"} />
          )
        ) : (
          <div className="preview-empty">
            <span className="preview-empty-brand">VERAVIA</span>
            <span>No local media attached.</span>
            <span>Attach a photo or MP4 in the editor to test framing.</span>
          </div>
        )}

        {(draft.overlayHeadline.trim() || draft.overlaySubline.trim()) && (
          <div className={`preview-overlay ${draft.showOverlayCard ? "backed" : ""}`}>
            {draft.locationLabel.trim() && (
              <span className="preview-loc">{draft.locationLabel.trim().toUpperCase()}</span>
            )}
            {draft.overlayHeadline.trim() && (
              <div className="preview-headline">{draft.overlayHeadline.trim()}</div>
            )}
            {draft.overlaySubline.trim() && (
              <div className="preview-subline">{draft.overlaySubline.trim()}</div>
            )}
          </div>
        )}

        {draft.showWatermark && (
          <img
            className="preview-watermark-img"
            src="/veravia-watermark.png"
            alt="Official VERAVIA V watermark"
          />
        )}

        {isVertical && showGuides && (
          <>
            <div className="safe-top">TOP 15% UI</div>
            <div className="safe-bottom">BOTTOM 20% CAPTION</div>
          </>
        )}
      </div>

      <div className="meta-grid">
        <div className="meta-stat">
          <span>Hashtags</span>
          <strong className={tagCount > 5 ? "meta-warn" : ""}>{tagCount} / 5</strong>
        </div>
        <div className="meta-stat">
          <span>Audit</span>
          <strong className={errorCount > 0 ? "meta-warn" : "meta-ok"}>
            {errorCount > 0 ? `${errorCount} Err` : "Pass"}
          </strong>
        </div>
        {(draft.kind === "reel" || draft.kind === "short") && (
          <div className="meta-stat">
            <span>Length</span>
            <strong className={draft.durationSeconds > 30 ? "meta-warn" : ""}>
              {draft.durationSeconds}s
            </strong>
          </div>
        )}
      </div>

      {draft.audioMode === "instagram_native" && (
        <div className="toast" style={{ margin: 0 }}>
          <strong>IG Audio (Notification):</strong>{" "}
          {draft.instagramAudioTitle || "Pick track in IG app"}
          {draft.instagramAudioStartSec > 0 ? ` · start ${draft.instagramAudioStartSec}s` : ""}
        </div>
      )}

      <div className="field">
        <div className="meta-line">
          <label style={{ margin: 0 }}>Caption Preview</label>
          {draft.captionVariantB.trim() && (
            <div className="variant-toggle">
              <button
                type="button"
                className={`chip ${variant === "a" ? "active" : ""}`}
                onClick={() => setVariant("a")}
              >
                Var A
              </button>
              <button
                type="button"
                className={`chip ${variant === "b" ? "active" : ""}`}
                onClick={() => setVariant("b")}
              >
                Var B
              </button>
            </div>
          )}
        </div>
        <div className="preview-caption-card">
          {captionToShow || "Write a caption to preview how it will appear in Buffer."}
        </div>
      </div>
    </aside>
  );
}
