import type { ContentDraft, DraftStatus, Platform, PostMetricRow } from "../types";
import { exportMetricsCsv, parseMetricsCsv } from "./analytics";

interface RepoStoryRecord {
  file: string;
  meta: Record<string, string | string[]>;
  body: string;
}

function asString(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

function asArray(v: string | string[] | undefined): string[] {
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v.trim()) return [v.trim()];
  return [];
}

function mapStatus(s: string): DraftStatus {
  if (
    s === "draft" ||
    s === "audit_passed" ||
    s === "awaiting_approval" ||
    s === "approved" ||
    s === "scheduled" ||
    s === "published"
  ) {
    return s;
  }
  return "draft";
}

export async function checkLocalBridge(): Promise<boolean> {
  try {
    const res = await fetch("/__veravia_api/health");
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function fetchRepoDrafts(): Promise<ContentDraft[]> {
  const res = await fetch("/__veravia_api/stories");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { stories: RepoStoryRecord[] };
  return data.stories.map((s) => {
    const slug = asString(s.meta.slug) || s.file.replace(/\.md$/, "");
    const title = asString(s.meta.title) || slug;
    const mediaFiles = asArray(s.meta.media_files);
    const channels = asArray(s.meta.publish_channels).filter(
      (c): c is Platform => c === "instagram" || c === "youtube"
    );
    const isReel =
      slug.includes("reel") ||
      slug.includes("new-year") ||
      s.body.toLowerCase().includes("vertical");
    const hashtags = (s.body.match(/#[A-Za-z0-9_]+/g) ?? []).slice(0, 5).join(" ") || "#VERAVIA";
    return {
      id: slug,
      kind: isReel ? "reel" : "post",
      title,
      topic: asString(s.meta.story_type) || "Editorial",
      locationLabel: asString(s.meta.location),
      hook: asString(s.meta.summary),
      caption: s.body.split("\n\n## ")[0]?.trim() || "",
      captionVariantB: "",
      altText: asString(s.meta.alt_text),
      hashtags,
      platforms: channels.length ? channels : ["instagram"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: mapStatus(asString(s.meta.status)),
      mediaName: mediaFiles[0] ?? "",
      durationSeconds: isReel ? 22 : 0,
      editingStyle: "Quiet Film Poem",
      audioMode: "original",
      instagramAudioTitle: "",
      instagramAudioUrl: "",
      instagramAudioStartSec: 0,
      instagramAudioCommercialOk: false,
      overlayHeadline: title,
      overlaySubline: asString(s.meta.location),
      showWatermark: true,
      showOverlayCard: true,
      shots: [],
      sourceUrls: asArray(s.meta.source_urls).join("\n"),
      aiAssisted: false,
      humanEditorReviewedOn: asString(s.meta.human_editor_reviewed_on),
      humanApprovedBy: asString(s.meta.human_approved_by),
      notes: `Synced from content/stories/${s.file}`,
      updatedAt: new Date().toISOString()
    };
  });
}

export async function saveDraftToRepo(draft: ContentDraft): Promise<{ ok: boolean; file?: string; error?: string }> {
  try {
    const res = await fetch("/__veravia_api/stories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: draft.id,
        title: draft.title,
        summary: draft.hook || draft.caption.slice(0, 140),
        location: draft.locationLabel,
        story_type: draft.topic || "fieldnote",
        status: draft.status,
        human_approved_by: draft.humanApprovedBy,
        human_editor_reviewed_on: draft.humanEditorReviewedOn,
        source_urls: draft.sourceUrls
          .split("\n")
          .map((u) => u.trim())
          .filter(Boolean),
        publish_channels: draft.platforms,
        media_files: draft.mediaName ? [draft.mediaName] : [],
        alt_text: draft.altText,
        body: draft.caption
      })
    });
    const data = (await res.json()) as { ok?: boolean; file?: string; error?: string };
    if (!res.ok || !data.ok) return { ok: false, error: data.error || `HTTP ${res.status}` };
    return { ok: true, file: data.file };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to save" };
  }
}

export async function fetchRepoMetrics(): Promise<PostMetricRow[]> {
  const res = await fetch("/__veravia_api/metrics");
  if (!res.ok) return [];
  const data = (await res.json()) as { csv?: string };
  if (!data.csv) return [];
  return parseMetricsCsv(data.csv).rows;
}

export async function saveRepoMetrics(rows: PostMetricRow[]): Promise<{ ok: boolean; error?: string }> {
  try {
    const csv = exportMetricsCsv(rows);
    const res = await fetch("/__veravia_api/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv })
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) return { ok: false, error: data.error || `HTTP ${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to save CSV" };
  }
}

export async function fetchAvailableMedia(): Promise<{ videos: string[]; audios: string[] }> {
  try {
    const res = await fetch("/__veravia_api/media");
    if (!res.ok) return { videos: [], audios: [] };
    const data = (await res.json()) as { videos?: string[]; audios?: string[] };
    return { videos: data.videos ?? [], audios: data.audios ?? [] };
  } catch {
    return { videos: [], audios: [] };
  }
}

export interface RenderReelRecipe {
  slug: string;
  filter_preset: "natural" | "warm_film" | "coastal_mute" | "bw";
  location_label: string;
  show_watermark: boolean;
  show_overlay_card: boolean;
  audio_path: string;
  clips: { path: string; start_sec: number; duration_sec: number; overlay_text: string }[];
}

export interface RenderReelResult {
  ok: boolean;
  outputFile?: string;
  outputPath?: string;
  durationSec?: number;
  bytes?: number;
  clipsUsed?: number;
  error?: string;
}

export async function renderReelMp4(recipe: RenderReelRecipe): Promise<RenderReelResult> {
  try {
    const res = await fetch("/__veravia_api/render-reel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(recipe)
    });
    const data = (await res.json()) as RenderReelResult;
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || `HTTP ${res.status}` };
    }
    return data;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Render request failed" };
  }
}

export async function fetchRegisteredAssets(): Promise<string[]> {
  try {
    const res = await fetch("/__veravia_api/assets");
    if (!res.ok) return [];
    const data = (await res.json()) as { assets?: string[] };
    return data.assets ?? [];
  } catch {
    return [];
  }
}

export interface BufferLedgerEntry {
  slug?: string;
  service?: string;
  post_id?: string;
  buffer_post_id?: string;
  due_at?: string;
  mode?: string;
  instagram_type?: string;
}

export async function fetchBufferLedger(): Promise<BufferLedgerEntry[]> {
  try {
    const res = await fetch("/__veravia_api/ledger");
    if (!res.ok) return [];
    const data = (await res.json()) as { entries?: BufferLedgerEntry[] };
    return data.entries ?? [];
  } catch {
    return [];
  }
}

export interface RepoAuditResult {
  ok: boolean;
  filesChecked: number;
  errors: number;
  notes: number;
  report: string;
}

export async function runRepoAudit(): Promise<RepoAuditResult | null> {
  try {
    const res = await fetch("/__veravia_api/audit", { method: "POST" });
    if (!res.ok) return null;
    return (await res.json()) as RepoAuditResult;
  } catch {
    return null;
  }
}
