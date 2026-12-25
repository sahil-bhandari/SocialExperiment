import type { ContentDraft, EncryptedVaultRecord, VaultPayload } from "../types";

const STORAGE_KEY = "veravia_admin_vault_v1";

export function readVaultRecord(): EncryptedVaultRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EncryptedVaultRecord;
    if (!parsed || parsed.version !== 1 || !parsed.saltB64 || !parsed.cipherB64 || !parsed.ivB64) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeVaultRecord(record: EncryptedVaultRecord): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}

export function clearVaultRecord(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function createStarterDrafts(): ContentDraft[] {
  const now = new Date().toISOString();
  return [
    {
      id: crypto.randomUUID(),
      kind: "reel",
      title: "December in Warm Light — A Christmas Fieldnote | VERAVIA",
      caption:
        "December in warm light : a quiet Christmas fieldnote by #VERAVIA.\n\nWarm salt air and painted walls, December wakes as twilight falls. From glowing star toppers and golden palms to shuttered doors, candlelight, and sparklers after dark, this short film celebrates the warmth people bring to the season.\n\nMay your corner of the world feel warm.",
      hashtags: "#ChristmasLights #ChristmasEvenings #HolidaySpirit #TravelStories",
      platforms: ["instagram", "youtube"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: "sent",
      mediaName: "veravia-christmas-reel-2026.mp4",
      notes: "Published via Buffer Dec 25, 2026 to Instagram Reel and YouTube Short.",
      updatedAt: now
    },
    {
      id: crypto.randomUUID(),
      kind: "picture",
      title: "Morning Courtyard Study",
      caption:
        "Lime-washed walls hold the first hour of light before the street wakes.\n\nA quiet frame from the journal.",
      hashtags: "#HeritageArchitecture #SlowTravel #MorningLight #VERAVIA",
      platforms: ["instagram"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: "draft",
      mediaName: "",
      notes: "Attach a 4:5 (1080×1350) still with the official V watermark in bottom-right corner.",
      updatedAt: now
    }
  ];
}

export function createDefaultVault(): VaultPayload {
  return {
    drafts: createStarterDrafts(),
    settings: {
      apiToken: "",
      instagramProfileId: "",
      youtubeProfileId: "",
      idleLockMinutes: 15
    }
  };
}
