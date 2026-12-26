import { useEffect, useRef, useState } from "react";
import type { ContentDraft } from "../types";

interface DesignStudioViewProps {
  activeDraft: ContentDraft | null;
  onAttachExport: (fileName: string, headline: string, subline: string) => void;
}

type CanvasFormat = {
  id: string;
  label: string;
  width: number;
  height: number;
};

type TemplateId = "editorial-card" | "fieldnote-photo" | "reel-cover" | "story-vertical";
type VPos = "top" | "middle" | "bottom";

interface SlideState {
  id: string;
  bgColor: string;
  inkColor: string;
  accentColor: string;
  eyebrow: string;
  headline: string;
  subline: string;
  fontSize: number;
  align: "left" | "center";
  vPos: VPos;
  showBar: boolean;
  showFrame: boolean;
  showWordmark: boolean;
  showWatermark: boolean;
  watermarkOpacity: number;
  scrim: number;
  brightness: number;
  contrast: number;
  saturation: number;
  sepia: number;
}

const FORMATS: CanvasFormat[] = [
  { id: "portrait", label: "4:5 Feed (1080×1350)", width: 1080, height: 1350 },
  { id: "reel", label: "9:16 Story / Reel (1080×1920)", width: 1080, height: 1920 },
  { id: "square", label: "1:1 Square (1080×1080)", width: 1080, height: 1080 },
  { id: "yt", label: "16:9 YouTube (1280×720)", width: 1280, height: 720 }
];

const BRAND_COLORS = [
  { label: "Warm Alabaster", hex: "#F6F3EE" },
  { label: "Deep Charcoal", hex: "#232426" },
  { label: "Forest Sage", hex: "#5E7161" },
  { label: "Brushed Terracotta", hex: "#B88B6A" },
  { label: "Warm Sand", hex: "#D7C4B0" }
];

const FILTER_PRESETS: { label: string; b: number; c: number; s: number; sep: number }[] = [
  { label: "Natural", b: 100, c: 100, s: 100, sep: 0 },
  { label: "Warm Film", b: 102, c: 96, s: 88, sep: 18 },
  { label: "Coastal Mute", b: 104, c: 95, s: 76, sep: 8 },
  { label: "Editorial B&W", b: 102, c: 112, s: 0, sep: 0 }
];

const TEMPLATES: {
  id: TemplateId;
  label: string;
  formatId: string;
  patch: Partial<SlideState>;
}[] = [
  {
    id: "editorial-card",
    label: "Editorial Card",
    formatId: "portrait",
    patch: {
      bgColor: "#F6F3EE",
      inkColor: "#232426",
      accentColor: "#B88B6A",
      align: "left",
      vPos: "middle",
      eyebrow: "FIELDNOTE",
      headline: "Streets remember the weather they were built for.",
      subline: "Shade, lime walls, and quiet afternoon light.",
      scrim: 0
    }
  },
  {
    id: "fieldnote-photo",
    label: "Photo Poster",
    formatId: "portrait",
    patch: {
      bgColor: "#232426",
      inkColor: "#F6F3EE",
      accentColor: "#B88B6A",
      align: "left",
      vPos: "bottom",
      eyebrow: "GOA, INDIA",
      headline: "First light along the quiet shore.",
      subline: "Observed slowly before the town wakes.",
      scrim: 0.42
    }
  },
  {
    id: "reel-cover",
    label: "Reel Cover",
    formatId: "portrait",
    patch: {
      bgColor: "#5E7161",
      inkColor: "#F6F3EE",
      accentColor: "#D7C4B0",
      align: "center",
      vPos: "middle",
      eyebrow: "SHORT FILM",
      headline: "A new year arrives quietly.",
      subline: "22 seconds of evening light & calm water.",
      scrim: 0.35
    }
  },
  {
    id: "story-vertical",
    label: "9:16 Story",
    formatId: "reel",
    patch: {
      bgColor: "#F6F3EE",
      inkColor: "#232426",
      accentColor: "#5E7161",
      align: "center",
      vPos: "middle",
      eyebrow: "NEW DISPATCH",
      headline: "Places, observed more closely.",
      subline: "Tap the link in bio to read the latest note.",
      scrim: 0
    }
  }
];

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) line = test;
    else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function makeInitialSlide(activeDraft: ContentDraft | null): SlideState {
  return {
    id: crypto.randomUUID(),
    bgColor: "#F6F3EE",
    inkColor: "#232426",
    accentColor: "#B88B6A",
    eyebrow: activeDraft?.locationLabel?.toUpperCase() || "FIELDNOTE",
    headline: activeDraft?.overlayHeadline || activeDraft?.title || "A new year arrives quietly.",
    subline: activeDraft?.overlaySubline || activeDraft?.hook || "Quiet light across architecture and coast.",
    fontSize: 72,
    align: "left",
    vPos: "middle",
    showBar: true,
    showFrame: true,
    showWordmark: true,
    showWatermark: true,
    watermarkOpacity: 0.78,
    scrim: 0.34,
    brightness: 100,
    contrast: 100,
    saturation: 92,
    sepia: 6
  };
}

function drawSlideToCanvas(
  canvas: HTMLCanvasElement,
  slide: SlideState,
  fmt: CanvasFormat,
  bgImg: HTMLImageElement | null,
  watermarkImg: HTMLImageElement | null
) {
  canvas.width = fmt.width;
  canvas.height = fmt.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = fmt.width;
  const h = fmt.height;
  const pad = Math.round(Math.min(w, h) * 0.085);

  ctx.fillStyle = slide.bgColor;
  ctx.fillRect(0, 0, w, h);

  if (bgImg) {
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const canvasRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;
    if (imgRatio > canvasRatio) {
      dh = h;
      dw = h * imgRatio;
      dx = (w - dw) / 2;
    } else {
      dw = w;
      dh = w / imgRatio;
      dy = (h - dh) / 2;
    }
    ctx.save();
    ctx.filter = `brightness(${slide.brightness}%) contrast(${slide.contrast}%) saturate(${slide.saturation}%) sepia(${slide.sepia}%)`;
    ctx.drawImage(bgImg, dx, dy, dw, dh);
    ctx.restore();
    if (slide.scrim > 0) {
      ctx.fillStyle = `rgba(24, 25, 27, ${slide.scrim})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  const isLightText = Boolean(bgImg) || slide.bgColor === "#232426" || slide.bgColor === "#5E7161";

  if (slide.showFrame) {
    const inset = Math.round(Math.min(w, h) * 0.04);
    ctx.strokeStyle = isLightText ? "rgba(246, 243, 238, 0.42)" : "rgba(35, 36, 38, 0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  }

  const textInk = isLightText ? "#F6F3EE" : slide.inkColor;
  const maxTextW = w - pad * 2;
  const xAnchor = slide.align === "center" ? w / 2 : pad;

  ctx.font = `400 ${slide.fontSize}px Georgia, serif`;
  const hLines = wrapLines(ctx, slide.headline.trim(), maxTextW);
  const subSize = Math.round(slide.fontSize * 0.42);
  ctx.font = `italic 400 ${subSize}px Georgia, serif`;
  const sLines = slide.subline.trim() ? wrapLines(ctx, slide.subline.trim(), maxTextW) : [];

  const totalBlockH =
    (slide.showBar ? 32 : 0) +
    (slide.eyebrow.trim() ? Math.round(slide.fontSize * 0.56) : 0) +
    hLines.length * Math.round(slide.fontSize * 1.18) +
    (sLines.length ? 16 + sLines.length * Math.round(subSize * 1.45) : 0);

  let cursorY = pad * 1.3;
  if (slide.vPos === "middle") cursorY = Math.max(pad, (h - totalBlockH) / 2 - pad * 0.2);
  if (slide.vPos === "bottom") cursorY = Math.max(pad, h - pad - 110 - totalBlockH);

  ctx.textAlign = slide.align;
  ctx.textBaseline = "top";

  if (slide.showBar) {
    const barW = 72;
    const barX = slide.align === "center" ? w / 2 - barW / 2 : pad;
    ctx.fillStyle = slide.accentColor;
    ctx.fillRect(barX, cursorY, barW, 4);
    cursorY += 28;
  }

  if (slide.eyebrow.trim()) {
    ctx.font = `700 ${Math.round(slide.fontSize * 0.28)}px Arial, Helvetica, sans-serif`;
    ctx.fillStyle = slide.accentColor;
    ctx.fillText(slide.eyebrow.trim().toUpperCase(), xAnchor, cursorY);
    cursorY += Math.round(slide.fontSize * 0.56);
  }

  ctx.font = `400 ${slide.fontSize}px Georgia, serif`;
  ctx.fillStyle = textInk;
  for (const line of hLines) {
    ctx.fillText(line, xAnchor, cursorY);
    cursorY += Math.round(slide.fontSize * 1.18);
  }

  if (sLines.length) {
    cursorY += 16;
    ctx.font = `italic 400 ${subSize}px Georgia, serif`;
    ctx.fillStyle = isLightText ? "rgba(246, 243, 238, 0.86)" : "rgba(35, 36, 38, 0.72)";
    for (const line of sLines) {
      ctx.fillText(line, xAnchor, cursorY);
      cursorY += Math.round(subSize * 1.45);
    }
  }

  if (slide.showWordmark) {
    const footerY = h - pad - 18;
    ctx.textAlign = "left";
    ctx.font = "700 24px Arial, Helvetica, sans-serif";
    ctx.fillStyle = textInk;
    ctx.fillText("V E R A V I A", pad, footerY - 26);

    ctx.font = "400 18px Arial, Helvetica, sans-serif";
    ctx.fillStyle = isLightText ? "rgba(246, 243, 238, 0.72)" : "rgba(35, 36, 38, 0.58)";
    ctx.fillText("Independent travel & cultural journal", pad, footerY + 4);
  }

  if (slide.showWatermark && watermarkImg) {
    const wmSize = Math.round(Math.min(w, h) * 0.085);
    ctx.save();
    ctx.globalAlpha = slide.watermarkOpacity;
    ctx.drawImage(watermarkImg, w - pad - wmSize, h - pad - wmSize + 6, wmSize, wmSize);
    ctx.restore();
  }
}

const DS_STORAGE_KEY = "veravia_design_studio_v1";

export function DesignStudioView({ activeDraft, onAttachExport }: DesignStudioViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [formatId, setFormatId] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DS_STORAGE_KEY) || "null") as { formatId?: string } | null;
      return saved?.formatId || "portrait";
    } catch {
      return "portrait";
    }
  });
  const [templateId, setTemplateId] = useState<TemplateId>("editorial-card");
  const [slides, setSlides] = useState<SlideState[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DS_STORAGE_KEY) || "null") as { slides?: SlideState[] } | null;
      if (Array.isArray(saved?.slides) && saved.slides.length > 0) return saved.slides;
    } catch {
      // ignore invalid cache
    }
    return [makeInitialSlide(activeDraft)];
  });
  const [activeIdx, setActiveIdx] = useState(0);
  const [bgImgs, setBgImgs] = useState<Record<string, HTMLImageElement>>({});
  const [watermarkImg, setWatermarkImg] = useState<HTMLImageElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fmt = FORMATS.find((f) => f.id === formatId) ?? FORMATS[0];
  const slide = slides[activeIdx] ?? slides[0];
  const activeBg = bgImgs[slide.id] ?? null;

  useEffect(() => {
    const img = new Image();
    img.src = "/veravia-watermark.png";
    img.onload = () => setWatermarkImg(img);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !slide) return;
    drawSlideToCanvas(canvas, slide, fmt, activeBg, watermarkImg);
  }, [slide, fmt, activeBg, watermarkImg]);

  useEffect(() => {
    try {
      localStorage.setItem(DS_STORAGE_KEY, JSON.stringify({ formatId, slides }));
    } catch {
      // ignore storage quota errors
    }
  }, [formatId, slides]);

  function patchSlide(partial: Partial<SlideState>) {
    setSlides((prev) =>
      prev.map((s, i) => (i === activeIdx ? { ...s, ...partial } : s))
    );
  }

  function applyTemplate(id: TemplateId) {
    const t = TEMPLATES.find((item) => item.id === id);
    if (!t) return;
    setTemplateId(t.id);
    setFormatId(t.formatId);
    patchSlide(t.patch);
  }

  function addSlide() {
    const next: SlideState = {
      ...slide,
      id: crypto.randomUUID(),
      eyebrow: `0${slides.length + 1}`,
      headline: "Next observation.",
      subline: "Add a short supporting line."
    };
    setSlides((prev) => [...prev, next]);
    setActiveIdx(slides.length);
  }

  function duplicateSlide() {
    const copy: SlideState = { ...slide, id: crypto.randomUUID() };
    const next = [...slides];
    next.splice(activeIdx + 1, 0, copy);
    if (activeBg) {
      setBgImgs((prev) => ({ ...prev, [copy.id]: activeBg }));
    }
    setSlides(next);
    setActiveIdx(activeIdx + 1);
  }

  function deleteSlide() {
    if (slides.length <= 1) return;
    const removed = slide.id;
    const rest = slides.filter((_, i) => i !== activeIdx);
    setBgImgs((prev) => {
      const clone = { ...prev };
      delete clone[removed];
      return clone;
    });
    setSlides(rest);
    setActiveIdx(Math.max(0, activeIdx - 1));
  }

  function handleBgUpload(file: File | null) {
    if (!file) {
      setBgImgs((prev) => {
        const clone = { ...prev };
        delete clone[slide.id];
        return clone;
      });
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setBgImgs((prev) => ({ ...prev, [slide.id]: img }));
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function downloadSlide(targetSlide: SlideState, index: number) {
    const offscreen = document.createElement("canvas");
    drawSlideToCanvas(offscreen, targetSlide, fmt, bgImgs[targetSlide.id] ?? null, watermarkImg);
    const safeName = (targetSlide.headline || "veravia-design")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32);
    const fileName = `veravia-${String(index + 1).padStart(2, "0")}-${safeName || "slide"}-${fmt.width}x${fmt.height}.png`;
    const link = document.createElement("a");
    link.download = fileName;
    link.href = offscreen.toDataURL("image/png");
    link.click();
    return fileName;
  }

  function handleExportCurrent() {
    const fileName = downloadSlide(slide, activeIdx);
    setNotice(`Exported ${fileName}`);
    if (activeDraft) onAttachExport(fileName, slide.headline, slide.subline);
  }

  function handleExportAll() {
    slides.forEach((s, i) => downloadSlide(s, i));
    setNotice(`Exported ${slides.length} carousel slide PNGs.`);
  }

  async function handleCopyPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Blob failed");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setNotice("Copied PNG image to clipboard.");
    } catch {
      setNotice("Clipboard image copy isn't supported in this browser; use Export PNG instead.");
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="brand-eyebrow" style={{ marginBottom: 4 }}>BUILT-IN DESIGN STUDIO</p>
          <h1 className="page-title">Brand Graphics, Filters &amp; Carousel Maker</h1>
        </div>
        <div className="header-actions">
          <select
            className="header-select"
            value={formatId}
            aria-label="Magic Resize format"
            onChange={(e) => setFormatId(e.target.value)}
          >
            {FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-nowrap" onClick={() => void handleCopyPng()}>
            Copy PNG
          </button>
          {slides.length > 1 && (
            <button type="button" className="btn btn-nowrap" onClick={handleExportAll}>
              Export All ({slides.length})
            </button>
          )}
          <button type="button" className="btn btn-primary btn-nowrap" onClick={handleExportCurrent}>
            Export PNG
          </button>
        </div>
      </div>

      {notice && (
        <div className="toast" role="status" style={{ marginBottom: 14 }}>
          {notice}
        </div>
      )}

      <div className="slide-strip">
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            className={`slide-pill ${idx === activeIdx ? "active" : ""}`}
            onClick={() => setActiveIdx(idx)}
          >
            Slide {idx + 1}
          </button>
        ))}
        <button type="button" className="chip" onClick={addSlide}>
          + Slide
        </button>
        <button type="button" className="chip" onClick={duplicateSlide}>
          Duplicate
        </button>
        {slides.length > 1 && (
          <button type="button" className="chip chip-danger" onClick={deleteSlide}>
            Delete
          </button>
        )}
      </div>

      <div className="design-workspace">
        <aside className="panel-card design-controls">
          <div>
            <span className="eyebrow-mini">TEMPLATES</span>
            <div className="template-grid">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`template-chip ${templateId === t.id ? "active" : ""}`}
                  onClick={() => applyTemplate(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="ds-bg-file">Background Photo</label>
            <input
              id="ds-bg-file"
              type="file"
              accept="image/*"
              onChange={(e) => handleBgUpload(e.target.files?.[0] ?? null)}
            />
            {activeBg && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                <div className="inline-checks">
                  {FILTER_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className="chip"
                      onClick={() =>
                        patchSlide({
                          brightness: p.b,
                          contrast: p.c,
                          saturation: p.s,
                          sepia: p.sep
                        })
                      }
                    >
                      {p.label}
                    </button>
                  ))}
                  <button type="button" className="chip chip-danger" onClick={() => handleBgUpload(null)}>
                    Remove
                  </button>
                </div>
                <div className="range-row">
                  <span className="helper-text" style={{ width: 70 }}>Dim</span>
                  <input type="range" min={0} max={0.75} step={0.05} value={slide.scrim} onChange={(e) => patchSlide({ scrim: Number(e.target.value) })} />
                </div>
                <div className="range-row">
                  <span className="helper-text" style={{ width: 70 }}>Bright</span>
                  <input type="range" min={70} max={130} value={slide.brightness} onChange={(e) => patchSlide({ brightness: Number(e.target.value) })} />
                </div>
                <div className="range-row">
                  <span className="helper-text" style={{ width: 70 }}>Contrast</span>
                  <input type="range" min={70} max={135} value={slide.contrast} onChange={(e) => patchSlide({ contrast: Number(e.target.value) })} />
                </div>
                <div className="range-row">
                  <span className="helper-text" style={{ width: 70 }}>Warmth</span>
                  <input type="range" min={0} max={45} value={slide.sepia} onChange={(e) => patchSlide({ sepia: Number(e.target.value) })} />
                </div>
              </div>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label>Background</label>
              <div className="swatch-row">
                {BRAND_COLORS.map((c) => (
                  <button
                    key={`bg-${c.hex}`}
                    type="button"
                    className={`swatch ${slide.bgColor === c.hex ? "active" : ""}`}
                    style={{ background: c.hex }}
                    title={c.label}
                    aria-label={`Background ${c.label}`}
                    onClick={() =>
                      patchSlide({
                        bgColor: c.hex,
                        inkColor: c.hex === "#232426" || c.hex === "#5E7161" ? "#F6F3EE" : "#232426"
                      })
                    }
                  />
                ))}
              </div>
            </div>

            <div className="field">
              <label>Accent</label>
              <div className="swatch-row">
                {BRAND_COLORS.map((c) => (
                  <button
                    key={`ac-${c.hex}`}
                    type="button"
                    className={`swatch ${slide.accentColor === c.hex ? "active" : ""}`}
                    style={{ background: c.hex }}
                    title={c.label}
                    aria-label={`Accent ${c.label}`}
                    onClick={() => patchSlide({ accentColor: c.hex })}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="field">
            <label htmlFor="ds-eyebrow">Eyebrow Label</label>
            <input id="ds-eyebrow" type="text" value={slide.eyebrow} onChange={(e) => patchSlide({ eyebrow: e.target.value })} />
          </div>

          <div className="field">
            <label htmlFor="ds-headline">Headline (Georgia Serif)</label>
            <textarea id="ds-headline" rows={2} value={slide.headline} onChange={(e) => patchSlide({ headline: e.target.value })} />
          </div>

          <div className="field">
            <label htmlFor="ds-subline">Subline (Georgia Italic)</label>
            <input id="ds-subline" type="text" value={slide.subline} onChange={(e) => patchSlide({ subline: e.target.value })} />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="ds-size">Size ({slide.fontSize}px)</label>
              <input id="ds-size" type="range" min={42} max={108} step={2} value={slide.fontSize} onChange={(e) => patchSlide({ fontSize: Number(e.target.value) })} />
            </div>

            <div className="field">
              <label>Align / Position</label>
              <div className="inline-checks">
                <button type="button" className={`chip ${slide.align === "left" ? "active" : ""}`} onClick={() => patchSlide({ align: "left" })}>L</button>
                <button type="button" className={`chip ${slide.align === "center" ? "active" : ""}`} onClick={() => patchSlide({ align: "center" })}>C</button>
                <button type="button" className={`chip ${slide.vPos === "top" ? "active" : ""}`} onClick={() => patchSlide({ vPos: "top" })}>Top</button>
                <button type="button" className={`chip ${slide.vPos === "middle" ? "active" : ""}`} onClick={() => patchSlide({ vPos: "middle" })}>Mid</button>
                <button type="button" className={`chip ${slide.vPos === "bottom" ? "active" : ""}`} onClick={() => patchSlide({ vPos: "bottom" })}>Bot</button>
              </div>
            </div>
          </div>

          <div className="inline-checks">
            <label className="check-pill"><input type="checkbox" checked={slide.showBar} onChange={(e) => patchSlide({ showBar: e.target.checked })} />Accent Bar</label>
            <label className="check-pill"><input type="checkbox" checked={slide.showFrame} onChange={(e) => patchSlide({ showFrame: e.target.checked })} />Frame</label>
            <label className="check-pill"><input type="checkbox" checked={slide.showWordmark} onChange={(e) => patchSlide({ showWordmark: e.target.checked })} />Wordmark</label>
            <label className="check-pill"><input type="checkbox" checked={slide.showWatermark} onChange={(e) => patchSlide({ showWatermark: e.target.checked })} />V Mark</label>
          </div>

          {slide.showWatermark && (
            <div className="range-row">
              <span className="helper-text">Watermark opacity</span>
              <input type="range" min={0.35} max={1} step={0.05} value={slide.watermarkOpacity} onChange={(e) => patchSlide({ watermarkOpacity: Number(e.target.value) })} />
            </div>
          )}
        </aside>

        <section className="design-stage" aria-label="Live canvas preview">
          <canvas ref={canvasRef} className="design-canvas" />
          <p className="helper-text" style={{ marginTop: 10 }}>
            Slide {activeIdx + 1} of {slides.length} · {fmt.width} × {fmt.height} px · Magic Resize supported
          </p>
        </section>
      </div>
    </div>
  );
}
