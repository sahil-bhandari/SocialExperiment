export type ContentKind = "post" | "picture" | "reel" | "short" | "video";

export type Platform = "instagram" | "youtube";

export type DraftStatus =
  | "draft"
  | "audit_passed"
  | "awaiting_approval"
  | "approved"
  | "scheduled"
  | "published";

export type AdminTab = "editor" | "design" | "video" | "pipeline" | "schedule" | "analytics";

export type AudioMode = "original" | "instagram_native";

export type ReelEditingStyle =
  | "Quiet Film Poem"
  | "Kinetic Masked Reveal"
  | "Editorial Frame-Switch"
  | "Match-Cut & Speed-Ease"
  | "Title Card to Full-Bleed";

export interface ReelShot {
  id: string;
  startSec: number;
  endSec: number;
  visualNote: string;
  overlayText: string;
  sourceRef: string;
  transition: string;
}

export interface ContentDraft {
  id: string;
  kind: ContentKind;
  title: string;
  topic: string;
  locationLabel: string;
  hook: string;
  caption: string;
  captionVariantB: string;
  altText: string;
  hashtags: string;
  platforms: Platform[];
  scheduleMode: "queue" | "now" | "custom";
  scheduledFor: string;
  status: DraftStatus;
  mediaName: string;
  durationSeconds: number;
  editingStyle: ReelEditingStyle;
  audioMode: AudioMode;
  instagramAudioTitle: string;
  instagramAudioUrl: string;
  instagramAudioStartSec: number;
  instagramAudioCommercialOk: boolean;
  overlayHeadline: string;
  overlaySubline: string;
  showWatermark: boolean;
  showOverlayCard: boolean;
  shots: ReelShot[];
  sourceUrls: string;
  aiAssisted: boolean;
  humanEditorReviewedOn: string;
  humanApprovedBy: string;
  notes: string;
  updatedAt: string;
}

export interface PostMetricRow {
  post_id: string;
  publication_date: string;
  platform: Platform;
  format: string;
  topic: string;
  reach: number | null;
  non_follower_reach: number | null;
  views: number | null;
  avg_watch_seconds: number | null;
  likes: number | null;
  comments: number | null;
  saves: number | null;
  shares: number | null;
  profile_visits: number | null;
  follower_conversions: number | null;
  website_clicks: number | null;
  hashtags: string;
  caption_variant: string;
  notes: string;
}

export interface AccountSnapshot {
  platform: Platform;
  handle: string;
  displayName: string;
  followers: number | null;
  following: number | null;
  postsCount: number | null;
  notes: string;
  updatedAt: string;
}

export interface BufferSettings {
  apiToken: string;
  instagramProfileId: string;
  youtubeProfileId: string;
  idleLockMinutes: number;
}

export interface VaultPayload {
  drafts: ContentDraft[];
  metrics: PostMetricRow[];
  accounts: AccountSnapshot[];
  settings: BufferSettings;
}

export interface EncryptedVaultRecord {
  version: 1;
  saltB64: string;
  ivB64: string;
  cipherB64: string;
  iterations: number;
  updatedAt: string;
}
