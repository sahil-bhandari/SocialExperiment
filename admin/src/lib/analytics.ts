import type { Platform, PostMetricRow } from "../types";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

function parseNullableNum(val: string | undefined): number | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function parseMetricsCsv(text: string): { rows: PostMetricRow[]; error?: string } {
  const lines = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { rows: [], error: "CSV file is empty." };
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  if (idx("post_id") === -1 && idx("topic") === -1 && idx("views") === -1 && idx("reach") === -1) {
    return {
      rows: [],
      error: "Expected headers from data/post-performance.csv (post_id, publication_date, format, topic, reach, views...)."
    };
  }

  const rows: PostMetricRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const get = (name: string) => {
      const k = idx(name);
      return k >= 0 ? cols[k] ?? "" : "";
    };
    const rawPlatform = get("platform").toLowerCase();
    const platform: Platform = rawPlatform === "youtube" ? "youtube" : "instagram";
    rows.push({
      post_id: get("post_id") || `row-${i}`,
      publication_date: get("publication_date") || get("date") || "",
      platform,
      format: get("format") || "post",
      topic: get("topic") || "Unspecified",
      reach: parseNullableNum(get("reach") || get("impressions")),
      non_follower_reach: parseNullableNum(get("non_follower_reach")),
      views: parseNullableNum(get("views")),
      avg_watch_seconds: parseNullableNum(get("avg_watch_seconds")),
      likes: parseNullableNum(get("likes")),
      comments: parseNullableNum(get("comments")),
      saves: parseNullableNum(get("saves")),
      shares: parseNullableNum(get("shares")),
      profile_visits: parseNullableNum(get("profile_visits")),
      follower_conversions: parseNullableNum(get("follower_conversions")),
      website_clicks: parseNullableNum(get("website_clicks")),
      hashtags: get("hashtags"),
      caption_variant: get("caption_variant"),
      notes: get("notes")
    });
  }
  return { rows };
}

function csvEscape(v: string | number | null): string {
  const s = v === null || v === undefined ? "" : String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportMetricsCsv(rows: PostMetricRow[]): string {
  const headers = [
    "post_id",
    "publication_date",
    "format",
    "topic",
    "reach",
    "non_follower_reach",
    "views",
    "avg_watch_seconds",
    "likes",
    "comments",
    "saves",
    "shares",
    "profile_visits",
    "follower_conversions",
    "website_clicks",
    "hashtags",
    "caption_variant",
    "notes"
  ];
  const lines = [headers.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.post_id,
        r.publication_date,
        r.format,
        r.topic,
        r.reach,
        r.non_follower_reach,
        r.views,
        r.avg_watch_seconds,
        r.likes,
        r.comments,
        r.saves,
        r.shares,
        r.profile_visits,
        r.follower_conversions,
        r.website_clicks,
        r.hashtags,
        r.caption_variant,
        r.notes
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  return lines.join("\n");
}

export interface AnalyticsSummary {
  totalPosts: number;
  totalReach: number;
  totalViews: number;
  totalSaves: number;
  totalShares: number;
  totalEngagement: number;
  totalProfileVisits: number;
  totalWebsiteClicks: number;
  avgWatchSeconds: number | null;
  saveRatePct: number | null;
  byFormat: { label: string; count: number; views: number; reach: number; saves: number; shares: number }[];
  byTopic: { label: string; count: number; views: number; reach: number; engagement: number }[];
  byDate: { date: string; views: number; reach: number; engagement: number }[];
}

export function summarizeMetrics(rows: PostMetricRow[]): AnalyticsSummary {
  let totalReach = 0;
  let totalViews = 0;
  let totalSaves = 0;
  let totalShares = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalProfileVisits = 0;
  let totalWebsiteClicks = 0;
  let watchSum = 0;
  let watchCount = 0;

  const formatMap = new Map<string, { count: number; views: number; reach: number; saves: number; shares: number }>();
  const topicMap = new Map<string, { count: number; views: number; reach: number; engagement: number }>();
  const dateMap = new Map<string, { views: number; reach: number; engagement: number }>();

  for (const r of rows) {
    const reach = r.reach ?? 0;
    const views = r.views ?? 0;
    const saves = r.saves ?? 0;
    const shares = r.shares ?? 0;
    const likes = r.likes ?? 0;
    const comments = r.comments ?? 0;
    const engagement = likes + comments + saves + shares;

    totalReach += reach;
    totalViews += views;
    totalSaves += saves;
    totalShares += shares;
    totalLikes += likes;
    totalComments += comments;
    totalProfileVisits += r.profile_visits ?? 0;
    totalWebsiteClicks += r.website_clicks ?? 0;
    if (r.avg_watch_seconds !== null && r.avg_watch_seconds >= 0) {
      watchSum += r.avg_watch_seconds;
      watchCount += 1;
    }

    const fKey = r.format || "unspecified";
    const f = formatMap.get(fKey) ?? { count: 0, views: 0, reach: 0, saves: 0, shares: 0 };
    f.count += 1;
    f.views += views;
    f.reach += reach;
    f.saves += saves;
    f.shares += shares;
    formatMap.set(fKey, f);

    const tKey = r.topic || "Unspecified";
    const t = topicMap.get(tKey) ?? { count: 0, views: 0, reach: 0, engagement: 0 };
    t.count += 1;
    t.views += views;
    t.reach += reach;
    t.engagement += engagement;
    topicMap.set(tKey, t);

    const dKey = r.publication_date || "Undated";
    const d = dateMap.get(dKey) ?? { views: 0, reach: 0, engagement: 0 };
    d.views += views;
    d.reach += reach;
    d.engagement += engagement;
    dateMap.set(dKey, d);
  }

  const totalEngagement = totalLikes + totalComments + totalSaves + totalShares;
  const saveRatePct = totalReach > 0 ? (totalSaves / totalReach) * 100 : null;
  const avgWatchSeconds = watchCount > 0 ? watchSum / watchCount : null;

  return {
    totalPosts: rows.length,
    totalReach,
    totalViews,
    totalSaves,
    totalShares,
    totalEngagement,
    totalProfileVisits,
    totalWebsiteClicks,
    avgWatchSeconds,
    saveRatePct,
    byFormat: Array.from(formatMap.entries())
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.views - a.views || b.reach - a.reach),
    byTopic: Array.from(topicMap.entries())
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.engagement - a.engagement || b.views - a.views),
    byDate: Array.from(dateMap.entries())
      .map(([date, v]) => ({ date, ...v }))
      .sort((a, b) => a.date.localeCompare(b.date))
  };
}
