import assert from "node:assert/strict";
import test from "node:test";
import { exportMetricsCsv, parseMetricsCsv, summarizeMetrics } from "../src/lib/analytics.ts";
import { buildBufferQueueJson, countUniqueHashtags, formatFullCaption } from "../src/lib/buffer.ts";
import { hasBlockingErrors, runComplianceChecks } from "../src/lib/compliance.ts";
import { suggestHashtagsForTopic } from "../src/lib/hashtagSuggestions.ts";
import { normalizeDraft, normalizeVault } from "../src/lib/storage.ts";
import type { ContentDraft } from "../src/types.ts";

function makeCleanDraft(overrides: Partial<ContentDraft> = {}): ContentDraft {
  return normalizeDraft({
    id: "test-post",
    kind: "reel",
    title: "Quiet Harbor Light",
    topic: "Coastal Architecture",
    locationLabel: "",
    hook: "A quiet evening turns toward dawn.",
    caption: "Warm stone and calm salt air mark the end of day.",
    captionVariantB: "",
    altText: "Vertical coastal footage showing calm dusk light along stone walls.",
    hashtags: "#Veravia #SlowTravel #TravelJournal",
    platforms: ["instagram"],
    scheduleMode: "queue",
    scheduledFor: "",
    status: "approved",
    mediaName: "clip.mp4",
    durationSeconds: 22,
    showWatermark: true,
    showOverlayCard: true,
    aiAssisted: false,
    humanEditorReviewedOn: "2026-12-26",
    humanApprovedBy: "Owner",
    ...overrides
  });
}

test("countUniqueHashtags deduplicates case-insensitively across caption and hashtags", () => {
  const draft = makeCleanDraft({
    caption: "Quiet morning by #VERAVIA in #Goa.",
    hashtags: "#veravia #SlowTravel #goa #TravelJournal"
  });
  assert.equal(countUniqueHashtags(draft), 4);
  assert.match(formatFullCaption(draft), /#veravia #SlowTravel/);
});

test("compliance passes for clean approved Reel within 30s and 5 hashtags", () => {
  const draft = makeCleanDraft();
  assert.equal(hasBlockingErrors(draft), false);
  const errors = runComplianceChecks(draft).filter((c) => c.severity === "error");
  assert.equal(errors.length, 0);
});

test("compliance blocks >5 hashtags, >30s Reel, slogan, trademark, and engagement bait", () => {
  assert.equal(
    hasBlockingErrors(makeCleanDraft({ hashtags: "#a #b #c #d #e #f" })),
    true
  );
  assert.equal(
    hasBlockingErrors(makeCleanDraft({ kind: "reel", durationSeconds: 31 })),
    true
  );
  assert.equal(
    hasBlockingErrors(makeCleanDraft({ caption: "We celebrate places, not people." })),
    true
  );
  assert.equal(
    hasBlockingErrors(makeCleanDraft({ title: "VERAVIA® Fieldnote" })),
    true
  );
  assert.equal(
    hasBlockingErrors(makeCleanDraft({ caption: "Tag a friend to go viral!" })),
    true
  );
});

test("compliance blocks AI-assisted without review date and approved without humanApprovedBy", () => {
  const aiUnreviewed = makeCleanDraft({ aiAssisted: true, humanEditorReviewedOn: "" });
  assert.equal(hasBlockingErrors(aiUnreviewed), true);

  const unapproved = makeCleanDraft({ status: "approved", humanApprovedBy: "" });
  assert.equal(hasBlockingErrors(unapproved), true);

  const draftUnapproved = makeCleanDraft({ status: "draft", humanApprovedBy: "" });
  assert.equal(hasBlockingErrors(draftUnapproved), false);
});

test("compliance warns (without blocking) on em-dash and URL in caption", () => {
  const draft = makeCleanDraft({
    caption: "Read more at https://veravia.vercel.app — updated weekly."
  });
  assert.equal(hasBlockingErrors(draft), false);
  const warnings = runComplianceChecks(draft)
    .filter((c) => c.severity === "warn")
    .map((c) => c.id);
  assert.ok(warnings.includes("emdash"));
  assert.ok(warnings.includes("volatile"));
});

test("parseMetricsCsv rejects empty input and preserves nulls for missing values", () => {
  const empty = parseMetricsCsv("");
  assert.ok(empty.error);
  assert.equal(empty.rows.length, 0);

  const csv = [
    "post_id,publication_date,format,topic,reach,non_follower_reach,views,avg_watch_seconds,likes,comments,saves,shares,profile_visits,follower_conversions,website_clicks,hashtags,caption_variant,notes",
    'ny-reel,2026-12-31,reel,"Seasonal, Light",1000,,800,14.5,50,4,25,10,12,,3,#Veravia,editorial_hook,"First note"'
  ].join("\n");

  const parsed = parseMetricsCsv(csv);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].topic, "Seasonal, Light");
  assert.equal(parsed.rows[0].non_follower_reach, null);
  assert.equal(parsed.rows[0].follower_conversions, null);

  const exported = exportMetricsCsv(parsed.rows);
  const roundTrip = parseMetricsCsv(exported);
  assert.equal(roundTrip.rows.length, 1);
  assert.equal(roundTrip.rows[0].saves, 25);
});

test("summarizeMetrics computes exact totals, save rate, and average watch time", () => {
  const csv = [
    "post_id,publication_date,format,topic,reach,views,avg_watch_seconds,likes,comments,saves,shares,profile_visits,website_clicks",
    "p1,2026-12-20,reel,Architecture,1000,1200,15.0,60,5,30,10,20,4",
    "p2,2026-12-25,carousel,Architecture,500,600,,20,2,15,5,10,2"
  ].join("\n");
  const { rows } = parseMetricsCsv(csv);
  const s = summarizeMetrics(rows);
  assert.equal(s.totalPosts, 2);
  assert.equal(s.totalReach, 1500);
  assert.equal(s.totalViews, 1800);
  assert.equal(s.totalSaves, 45);
  assert.equal(s.totalShares, 15);
  assert.equal(s.totalEngagement, 147);
  assert.equal(s.avgWatchSeconds, 15);
  assert.equal(Number(s.saveRatePct?.toFixed(2)), 3);
  assert.equal(s.byFormat.length, 2);
  assert.equal(s.byTopic[0].label, "Architecture");
});

test("normalizeVault maps legacy statuses safely", () => {
  const v = normalizeVault({
    drafts: [
      { id: "1", status: "ready" as unknown as ContentDraft["status"] },
      { id: "2", status: "queued" as unknown as ContentDraft["status"] },
      { id: "3", status: "sent" as unknown as ContentDraft["status"] }
    ] as ContentDraft[]
  });
  assert.equal(v.drafts[0].status, "approved");
  assert.equal(v.drafts[1].status, "scheduled");
  assert.equal(v.drafts[2].status, "published");
  assert.ok(v.accounts.length >= 2);
});

test("instagram_native audio sets Buffer notification scheduling and warns until commercial check", () => {
  const draft = makeCleanDraft({
    audioMode: "instagram_native",
    instagramAudioTitle: "Soft Felt Piano",
    instagramAudioStartSec: 12,
    instagramAudioCommercialOk: false
  });
  const payload = JSON.parse(buildBufferQueueJson(draft)) as {
    schedulingType: string;
    instagramAudio: { title: string; startSec: number; commercialOk: boolean };
  };
  assert.equal(payload.schedulingType, "notification");
  assert.equal(payload.instagramAudio.title, "Soft Felt Piano");
  assert.equal(payload.instagramAudio.startSec, 12);

  const warnIds = runComplianceChecks(draft)
    .filter((c) => c.severity === "warn")
    .map((c) => c.id);
  assert.ok(warnIds.includes("ig-audio-rights"));
});

test("suggestHashtagsForTopic returns <=5 recommended unique tags anchored with #Veravia", () => {
  const res = suggestHashtagsForTopic("Goa heritage monsoon architecture", "reel");
  assert.equal(res.recommended.length, 5);
  assert.equal(res.recommended[0].tag, "#Veravia");
  const lower = res.all.map((x) => x.tag.toLowerCase());
  assert.equal(new Set(lower).size, lower.length);
  assert.ok(lower.includes("#goastories"));
  assert.ok(lower.includes("#vernaculararchitecture"));
});
