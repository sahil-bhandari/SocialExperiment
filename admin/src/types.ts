export type ContentKind = "post" | "picture" | "reel" | "short" | "video";

export type Platform = "instagram" | "youtube";

export type DraftStatus = "draft" | "ready" | "queued" | "sent";

export interface ContentDraft {
  id: string;
  kind: ContentKind;
  title: string;
  caption: string;
  hashtags: string;
  platforms: Platform[];
  scheduleMode: "queue" | "now" | "custom";
  scheduledFor: string;
  status: DraftStatus;
  mediaName: string;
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
