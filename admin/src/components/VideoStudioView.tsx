import { useEffect, useMemo, useState } from "react";
import { fetchAvailableMedia, fetchRegisteredAssets, renderReelMp4 } from "../lib/repoSync";
import type { ContentDraft } from "../types";

interface VideoStudioViewProps {
  activeDraft: ContentDraft | null;
  bridgeAvailable: boolean;
  onAttachRendered: (fileName: string, durationSec: number) => void;
}

type FilterKey = "natural" | "warm_film" | "coastal_mute" | "bw";

interface ClipItem {
  id: string;
  path: string;
  startSec: number;
  durationSec: number;
  overlayText: string;
}

const FILTER_CSS: Record<FilterKey, string> = {
  natural: "contrast(1.02) saturate(1)",
  warm_film: "contrast(1.04) saturate(0.88) sepia(0.16)",
  coastal_mute: "contrast(0.98) brightness(1.03) saturate(0.76) sepia(0.06)",
  bw: "grayscale(1) contrast(1.1)"
};

const FILTER_LABELS: { key: FilterKey; label: string }[] = [
  { key: "natural", label: "Natural" },
  { key: "warm_film", label: "Warm Film" },
  { key: "coastal_mute", label: "Coastal Mute" },
  { key: "bw", label: "Editorial B&W" }
];

export function VideoStudioView({
  activeDraft,
  bridgeAvailable,
  onAttachRendered
}: VideoStudioViewProps) {
  const [videos, setVideos] = useState<string[]>([]);
  const [audios, setAudios] = useState<string[]>([]);
  const [registeredAssets, setRegisteredAssets] = useState<string[]>([]);
  const [slug, setSlug] = useState(
    activeDraft?.id ? `${activeDraft.id}-render` : "veravia-reel-edit"
  );
  const [filterPreset, setFilterPreset] = useState<FilterKey>("warm_film");
  const [locationLabel, setLocationLabel] = useState(activeDraft?.locationLabel || "");
  const [showCard, setShowCard] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [audioPath, setAudioPath] = useState("");
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [clips, setClips] = useState<ClipItem[]>([
    {
      id: crypto.randomUUID(),
      path: "",
      startSec: 0,
      durationSec: 5,
      overlayText: activeDraft?.overlayHeadline || "A new year arrives quietly."
    }
  ]);
  const [activeClipIdx, setActiveClipIdx] = useState(0);
  const [rendering, setRendering] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [renderedPath, setRenderedPath] = useState<string | null>(null);

  useEffect(() => {
    if (!bridgeAvailable) return;
    void fetchAvailableMedia().then((m) => {
      setVideos(m.videos);
      setAudios(m.audios);
      if (m.videos.length > 0) {
        setClips((prev) =>
          prev.map((c, i) => (i === 0 && !c.path ? { ...c, path: m.videos[0] } : c))
        );
      }
    });
    void fetchRegisteredAssets().then(setRegisteredAssets);
  }, [bridgeAvailable]);

  const reusedWarnings = useMemo(() => {
    if (registeredAssets.length === 0) return [];
    const regLower = new Set(registeredAssets.map((a) => a.toLowerCase()));
    const hits: string[] = [];
    for (const c of clips) {
      if (!c.path) continue;
      const base = c.path.split("/").pop()?.toLowerCase() ?? "";
      const idHit = registeredAssets.some((a) => base && a.toLowerCase().includes(base));
      if (regLower.has(base) || idHit) {
        hits.push(c.path);
      }
    }
    return Array.from(new Set(hits));
  }, [clips, registeredAssets]);

  const totalDuration = useMemo(
    () => clips.reduce((sum, c) => sum + (Number.isFinite(c.durationSec) ? c.durationSec : 0), 0),
    [clips]
  );

  const activeClip = clips[activeClipIdx] ?? clips[0];

  const previewUrl = renderedPath
    ? `/__veravia_api/media-file?path=${encodeURIComponent(renderedPath)}&t=${Date.now()}`
    : localPreviewUrl
      ? localPreviewUrl
      : activeClip?.path
        ? `/__veravia_api/media-file?path=${encodeURIComponent(activeClip.path)}`
        : null;

  function patchClip(id: string, partial: Partial<ClipItem>) {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...partial } : c)));
    setRenderedPath(null);
  }

  function addClip() {
    const next: ClipItem = {
      id: crypto.randomUUID(),
      path: videos[clips.length % Math.max(1, videos.length)] ?? "",
      startSec: 0,
      durationSec: Math.min(5, Math.max(1, 30 - totalDuration)),
      overlayText: ""
    };
    setClips((prev) => [...prev, next]);
    setActiveClipIdx(clips.length);
  }

  function removeClip(id: string) {
    if (clips.length <= 1) return;
    setClips((prev) => prev.filter((c) => c.id !== id));
    setActiveClipIdx(0);
  }

  function handleLocalFile(file: File | null) {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    if (!file) {
      setLocalPreviewUrl(null);
      return;
    }
    setRenderedPath(null);
    setLocalPreviewUrl(URL.createObjectURL(file));
  }

  async function handleRender() {
    setStatus(null);
    const validClips = clips.filter((c) => c.path.trim() && c.durationSec > 0);
    if (validClips.length === 0) {
      setStatus({ ok: false, text: "Pick at least one repository video clip from assets/ to render." });
      return;
    }
    if (totalDuration > 30) {
      setStatus({ ok: false, text: `Total duration is ${totalDuration.toFixed(1)}s. Trim clips to 30s or shorter.` });
      return;
    }
    setRendering(true);
    const res = await renderReelMp4({
      slug,
      filter_preset: filterPreset,
      location_label: locationLabel,
      show_watermark: showWatermark,
      show_overlay_card: showCard,
      audio_path: audioPath,
      clips: validClips.map((c) => ({
        path: c.path,
        start_sec: c.startSec,
        duration_sec: c.durationSec,
        overlay_text: c.overlayText
      }))
    });
    setRendering(false);

    if (!res.ok || !res.outputPath || !res.outputFile) {
      setStatus({ ok: false, text: res.error || "FFmpeg render failed." });
      return;
    }

    setRenderedPath(res.outputPath);
    const mb = ((res.bytes ?? 0) / (1024 * 1024)).toFixed(2);
    setStatus({
      ok: true,
      text: `Rendered ${res.outputPath} (${res.durationSec}s, ${mb} MB) — playing live on the right.`
    });
    onAttachRendered(res.outputFile, res.durationSec ?? totalDuration);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="brand-eyebrow" style={{ marginBottom: 4 }}>LIVE PREVIEW + LOCAL FFMPEG RENDERER</p>
          <h1 className="page-title">Reel &amp; Video Studio</h1>
        </div>
        <div className="header-actions">
          <span className={`pill-mini ${totalDuration > 30 ? "err" : "ok"}`}>
            {totalDuration.toFixed(1)}s / 30s max
          </span>
          <button
            type="button"
            className="btn btn-primary btn-nowrap"
            disabled={rendering || !bridgeAvailable}
            onClick={() => void handleRender()}
          >
            {rendering ? "Rendering MP4…" : "Render MP4"}
          </button>
        </div>
      </div>

      {!bridgeAvailable && (
        <div className="toast error" style={{ marginBottom: 14 }}>
          Start via <code>npm --prefix admin run dev</code> on localhost to enable local FFmpeg MP4 rendering. Live browser preview still works with uploaded MP4s below.
        </div>
      )}

      {status && (
        <div className={`toast ${status.ok ? "" : "error"}`} role="status" style={{ marginBottom: 14 }}>
          {status.text}
        </div>
      )}

      {reusedWarnings.length > 0 && (
        <div className="toast error" role="alert" style={{ marginBottom: 14 }}>
          <strong>Asset-reuse guardrail:</strong> {reusedWarnings.join(", ")} already appears in{" "}
          <code>rights/asset-register.csv</code>. Remember VERAVIA never reuses stock clips across posts.
        </div>
      )}

      <div className="design-workspace">
        <aside className="panel-card design-controls">
          <div className="field-row">
            <div className="field">
              <label htmlFor="vs-slug">Output Filename (assets/posts/*.mp4)</label>
              <input
                id="vs-slug"
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="veravia-new-reel"
              />
            </div>
            <div className="field">
              <label htmlFor="vs-loc">Opening Place Label</label>
              <input
                id="vs-loc"
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="Leave blank if general"
              />
            </div>
          </div>

          <div className="field">
            <label>Color Grade Preset</label>
            <div className="inline-checks">
              {FILTER_LABELS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`chip ${filterPreset === f.key ? "active" : ""}`}
                  onClick={() => {
                    setFilterPreset(f.key);
                    setRenderedPath(null);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="inline-checks">
            <label className="check-pill">
              <input type="checkbox" checked={showCard} onChange={(e) => setShowCard(e.target.checked)} />
              Charcoal text backing
            </label>
            <label className="check-pill">
              <input type="checkbox" checked={showWatermark} onChange={(e) => setShowWatermark(e.target.checked)} />
              Official V watermark
            </label>
          </div>

          <div className="field">
            <label htmlFor="vs-audio">Audio Track (assets/ — optional)</label>
            <select id="vs-audio" value={audioPath} onChange={(e) => setAudioPath(e.target.value)}>
              <option value="">Silent (add IG viral audio in app)</option>
              {audios.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="vs-local">Quick Local Video Preview (Optional)</label>
            <input
              id="vs-local"
              type="file"
              accept="video/*"
              onChange={(e) => handleLocalFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="storyboard-box">
            <div className="meta-line">
              <strong>Timeline Clips ({clips.length})</strong>
              <button type="button" className="chip" onClick={addClip}>
                + Clip
              </button>
            </div>
            <div className="shot-list">
              {clips.map((c, idx) => (
                <div
                  key={c.id}
                  className="shot-card"
                  style={idx === activeClipIdx ? { borderColor: "var(--terracotta)" } : undefined}
                  onClick={() => setActiveClipIdx(idx)}
                >
                  <div className="shot-head">
                    <span className="shot-num">Clip {idx + 1}</span>
                    <div className="shot-times">
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={c.startSec}
                        aria-label="Clip trim start"
                        onChange={(e) => patchClip(c.id, { startSec: Number(e.target.value) || 0 })}
                      />
                      <span>for</span>
                      <input
                        type="number"
                        min={0.5}
                        max={30}
                        step={0.5}
                        value={c.durationSec}
                        aria-label="Clip duration"
                        onChange={(e) => patchClip(c.id, { durationSec: Number(e.target.value) || 1 })}
                      />
                      <span>s</span>
                    </div>
                    {clips.length > 1 && (
                      <button type="button" className="chip chip-danger" onClick={() => removeClip(c.id)}>
                        Del
                      </button>
                    )}
                  </div>

                  <select
                    value={c.path}
                    onChange={(e) => patchClip(c.id, { path: e.target.value })}
                    aria-label={`Select video file for clip ${idx + 1}`}
                  >
                    <option value="">Choose repo video clip…</option>
                    {videos.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={c.overlayText}
                    onChange={(e) => patchClip(c.id, { overlayText: e.target.value })}
                    placeholder="Georgia serif overlay text (optional)"
                  />
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="design-stage" aria-label="Live Reel preview">
          <div className="preview-frame-wrap ratio-reel" style={{ width: "min(340px, 100%)" }}>
            {previewUrl ? (
              <video
                key={previewUrl}
                className="preview-media"
                src={previewUrl}
                controls
                playsInline
                muted
                loop
                style={{ filter: renderedPath ? "none" : FILTER_CSS[filterPreset] }}
              />
            ) : (
              <div className="preview-empty">
                <span className="preview-empty-brand">VERAVIA</span>
                <span>Add a video clip in assets/posts/ or upload a local MP4 to preview.</span>
              </div>
            )}

            {!renderedPath && activeClip?.overlayText && (
              <div className={`preview-overlay ${showCard ? "backed" : ""}`}>
                {locationLabel && activeClipIdx === 0 && (
                  <span className="preview-loc">{locationLabel.toUpperCase()}</span>
                )}
                <div className="preview-headline">{activeClip.overlayText}</div>
              </div>
            )}

            {!renderedPath && showWatermark && (
              <img
                className="preview-watermark-img"
                src="/veravia-watermark.png"
                alt="Official VERAVIA V watermark"
              />
            )}

            <div className="safe-top">TOP 15% UI</div>
            <div className="safe-bottom">BOTTOM 20% CAPTION</div>
          </div>
          <p className="helper-text" style={{ marginTop: 10 }}>
            {renderedPath
              ? `Playing rendered H.264 MP4: ${renderedPath}`
              : "Live filter & overlay preview · Click Render MP4 for full 1080×1920 H.264 export"}
          </p>
        </section>
      </div>
    </div>
  );
}
