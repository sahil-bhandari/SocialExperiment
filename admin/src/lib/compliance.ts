import type { ContentDraft } from "../types";
import { countUniqueHashtags } from "./buffer";

export interface ComplianceCheck {
  id: string;
  label: string;
  severity: "error" | "warn" | "pass";
  detail: string;
}

const BAIT_TERMS = [
  "tag a friend",
  "comment yes",
  "double tap",
  "share to win",
  "viral",
  "guaranteed reach",
  "guaranteed engagement"
];

const NEWSROOM_TERMS = ["journalism", "reporters", "reporter", "breaking news"];

const VOLATILE_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /https?:\/\/|www\./i, label: "URL/domain detected in caption (prefer link in bio)." },
  { re: /₹\s?\d+|\$\s?\d+|€\s?\d+|£\s?\d+/, label: "Price/currency value detected (volatile detail)." }
];

export function runComplianceChecks(draft: ContentDraft): ComplianceCheck[] {
  const checks: ComplianceCheck[] = [];
  const combined = `${draft.title}\n${draft.hook}\n${draft.caption}\n${draft.captionVariantB}\n${draft.overlayHeadline}\n${draft.overlaySubline}`;
  const lower = combined.toLowerCase();

  // 1. Hashtag limit (<= 5)
  const tagCount = countUniqueHashtags(draft);
  if (tagCount > 5) {
    checks.push({
      id: "hashtags",
      label: "Instagram hashtag cap (<= 5)",
      severity: "error",
      detail: `${tagCount} unique hashtags found. Trim to 5 or fewer.`
    });
  } else {
    checks.push({
      id: "hashtags",
      label: "Instagram hashtag cap (<= 5)",
      severity: "pass",
      detail: `${tagCount} / 5 unique hashtags.`
    });
  }

  // 2. Reel/Short duration (<= 30s)
  if (draft.kind === "reel" || draft.kind === "short") {
    if (draft.durationSeconds > 30) {
      checks.push({
        id: "duration",
        label: "Reel / Short duration (<= 30s)",
        severity: "error",
        detail: `${draft.durationSeconds}s exceeds the 30s brand limit.`
      });
    } else if (draft.durationSeconds <= 0) {
      checks.push({
        id: "duration",
        label: "Reel / Short duration (<= 30s)",
        severity: "warn",
        detail: "Set a target duration between 10s and 30s."
      });
    } else {
      checks.push({
        id: "duration",
        label: "Reel / Short duration (<= 30s)",
        severity: "pass",
        detail: `${draft.durationSeconds}s fits within the 30s cap.`
      });
    }
  }

  // 3. Do not print "Places, not people"
  if (lower.includes("places, not people") || lower.includes("places not people")) {
    checks.push({
      id: "internal-slogan",
      label: "No internal slogan printed",
      severity: "error",
      detail: 'Remove "Places, not people" from public copy or graphics.'
    });
  } else {
    checks.push({
      id: "internal-slogan",
      label: "No internal slogan printed",
      severity: "pass",
      detail: "Internal positioning phrase is kept private."
    });
  }

  // 4. Trademark symbol misuse
  if (/veravia\s*®/i.test(combined)) {
    checks.push({
      id: "trademark",
      label: "No ® with VERAVIA",
      severity: "error",
      detail: "Remove ® from VERAVIA prior to trademark registration."
    });
  } else {
    checks.push({
      id: "trademark",
      label: "No ® with VERAVIA",
      severity: "pass",
      detail: "Clean brand name usage."
    });
  }

  // 5. Tone: avoid newsroom language
  const foundNewsroom = NEWSROOM_TERMS.find((t) => lower.includes(t));
  if (foundNewsroom) {
    checks.push({
      id: "tone",
      label: "Story journal voice",
      severity: "warn",
      detail: `Avoid "${foundNewsroom}" (VERAVIA is a travel & cultural story journal).`
    });
  } else {
    checks.push({
      id: "tone",
      label: "Story journal voice",
      severity: "pass",
      detail: "No hard-newsroom phrasing detected."
    });
  }

  // 6. Em-dash preference
  if (combined.includes("—")) {
    checks.push({
      id: "emdash",
      label: "Clean punctuation (no em-dashes)",
      severity: "warn",
      detail: "Replace em-dashes (—) with a colon, comma, or full stop where cleaner."
    });
  } else {
    checks.push({
      id: "emdash",
      label: "Clean punctuation (no em-dashes)",
      severity: "pass",
      detail: "No em-dashes found."
    });
  }

  // 7. Engagement bait / viral guarantees
  const foundBait = BAIT_TERMS.find((t) => lower.includes(t));
  if (foundBait) {
    checks.push({
      id: "bait",
      label: "No engagement bait or reach guarantees",
      severity: "error",
      detail: `Remove "${foundBait}" to stay compliant.`
    });
  } else {
    checks.push({
      id: "bait",
      label: "No engagement bait or reach guarantees",
      severity: "pass",
      detail: "Restrained natural CTA."
    });
  }

  // 8. Volatile details inside caption
  const volatileHit = VOLATILE_PATTERNS.find((p) => p.re.test(draft.caption));
  if (volatileHit) {
    checks.push({
      id: "volatile",
      label: "No volatile details in caption",
      severity: "warn",
      detail: volatileHit.label
    });
  } else {
    checks.push({
      id: "volatile",
      label: "No volatile details in caption",
      severity: "pass",
      detail: "No URLs or prices in caption."
    });
  }

  // 9. Alt text completeness
  if (!draft.altText.trim()) {
    checks.push({
      id: "alt-text",
      label: "Descriptive alt text",
      severity: "warn",
      detail: "Add descriptive image/Reel alt text for accessibility and search."
    });
  } else {
    checks.push({
      id: "alt-text",
      label: "Descriptive alt text",
      severity: "pass",
      detail: `${draft.altText.trim().length} characters.`
    });
  }

  // 10. AI-assisted human review gate
  if (draft.aiAssisted && !draft.humanEditorReviewedOn.trim()) {
    checks.push({
      id: "ai-review",
      label: "AI-assisted human review date",
      severity: "error",
      detail: "Required before approval when AI-assisted is enabled."
    });
  } else {
    checks.push({
      id: "ai-review",
      label: "AI-assisted human review date",
      severity: "pass",
      detail: draft.aiAssisted ? `Reviewed on ${draft.humanEditorReviewedOn}.` : "Not flagged AI-assisted."
    });
  }

  // 11. Human approval gate
  if (
    (draft.status === "approved" || draft.status === "scheduled" || draft.status === "published") &&
    !draft.humanApprovedBy.trim()
  ) {
    checks.push({
      id: "approval",
      label: "Human approval recorded",
      severity: "error",
      detail: "Record human_approved_by before setting approved, scheduled, or published."
    });
  } else {
    checks.push({
      id: "approval",
      label: "Human approval recorded",
      severity: "pass",
      detail: draft.humanApprovedBy.trim() ? `Approved by ${draft.humanApprovedBy.trim()}.` : "Pending approval."
    });
  }

  // 12. Watermark reminder
  if (!draft.showWatermark) {
    checks.push({
      id: "watermark",
      label: "Official V watermark enabled",
      severity: "warn",
      detail: "Enable the bottom-right official V monogram watermark for brand consistency."
    });
  } else {
    checks.push({
      id: "watermark",
      label: "Official V watermark enabled",
      severity: "pass",
      detail: "Official V monogram watermark active."
    });
  }

  // 13. Instagram native audio commercial-use check
  if (draft.audioMode === "instagram_native" && !draft.instagramAudioCommercialOk) {
    checks.push({
      id: "ig-audio-rights",
      label: "Instagram audio commercial/business check",
      severity: "warn",
      detail: "Confirm the selected IG track is cleared for Business accounts and schedule via Buffer mobile notification."
    });
  }

  return checks;
}

export function hasBlockingErrors(draft: ContentDraft): boolean {
  return runComplianceChecks(draft).some((c) => c.severity === "error");
}
