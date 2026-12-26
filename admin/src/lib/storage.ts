import type {
  AccountSnapshot,
  ContentDraft,
  DraftStatus,
  EncryptedVaultRecord,
  PostMetricRow,
  ReelEditingStyle,
  VaultPayload
} from "../types";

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

function mapLegacyStatus(status: string): DraftStatus {
  if (status === "ready") return "approved";
  if (status === "queued") return "scheduled";
  if (status === "sent") return "published";
  if (
    status === "draft" ||
    status === "audit_passed" ||
    status === "awaiting_approval" ||
    status === "approved" ||
    status === "scheduled" ||
    status === "published"
  ) {
    return status;
  }
  return "draft";
}

export function normalizeDraft(raw: Partial<ContentDraft>): ContentDraft {
  const kind = raw.kind ?? "post";
  const defaultStyle: ReelEditingStyle = "Quiet Film Poem";
  return {
    id: raw.id ?? crypto.randomUUID(),
    kind,
    title: raw.title ?? "Untitled draft",
    topic: raw.topic ?? "",
    locationLabel: raw.locationLabel ?? "",
    hook: raw.hook ?? "",
    caption: raw.caption ?? "",
    captionVariantB: raw.captionVariantB ?? "",
    altText: raw.altText ?? "",
    hashtags: raw.hashtags ?? "#VERAVIA",
    platforms: raw.platforms?.length ? raw.platforms : kind === "short" || kind === "video" ? ["youtube"] : ["instagram"],
    scheduleMode: raw.scheduleMode ?? "queue",
    scheduledFor: raw.scheduledFor ?? "",
    status: mapLegacyStatus(raw.status ?? "draft"),
    mediaName: raw.mediaName ?? "",
    durationSeconds: typeof raw.durationSeconds === "number" ? raw.durationSeconds : kind === "reel" || kind === "short" ? 20 : 0,
    editingStyle: raw.editingStyle ?? defaultStyle,
    audioMode: raw.audioMode === "instagram_native" ? "instagram_native" : "original",
    instagramAudioTitle: raw.instagramAudioTitle ?? "",
    instagramAudioUrl: raw.instagramAudioUrl ?? "",
    instagramAudioStartSec: typeof raw.instagramAudioStartSec === "number" ? raw.instagramAudioStartSec : 0,
    instagramAudioCommercialOk: Boolean(raw.instagramAudioCommercialOk),
    overlayHeadline: raw.overlayHeadline ?? "",
    overlaySubline: raw.overlaySubline ?? "",
    showWatermark: raw.showWatermark ?? true,
    showOverlayCard: raw.showOverlayCard ?? true,
    shots: Array.isArray(raw.shots) ? raw.shots : [],
    sourceUrls: raw.sourceUrls ?? "",
    aiAssisted: Boolean(raw.aiAssisted),
    humanEditorReviewedOn: raw.humanEditorReviewedOn ?? "",
    humanApprovedBy: raw.humanApprovedBy ?? "",
    notes: raw.notes ?? "",
    updatedAt: raw.updatedAt ?? new Date().toISOString()
  };
}

export function createDefaultAccounts(): AccountSnapshot[] {
  const now = new Date().toISOString();
  return [
    {
      platform: "instagram",
      handle: "@kannivia",
      displayName: "VERAVIA",
      followers: null,
      following: null,
      postsCount: null,
      notes: "Exact @veravia unavailable on 2026-12-21. Update handle & bio link when finalized.",
      updatedAt: now
    },
    {
      platform: "youtube",
      handle: "KANNIVIA",
      displayName: "VERAVIA",
      followers: null,
      following: null,
      postsCount: null,
      notes: "Pending YouTube channel rename window. Switch Short category to Travel & Events.",
      updatedAt: now
    }
  ];
}

export function createStarterDrafts(): ContentDraft[] {
  const now = new Date().toISOString();
  return [
    {
      id: "new-year-arrives-quietly",
      kind: "reel",
      title: "A New Year Arrives Quietly | VERAVIA",
      topic: "Seasonal Transition",
      locationLabel: "",
      hook: "A new year arrives quietly.",
      caption:
        "Before the noise reaches the coast, a year turns in quieter ways.\n\nWarm lamps along empty streets, salt air moving past old stone, and the first calm horizon waiting ahead.\n\nVERAVIA wishes you all a Happy New Year.",
      captionVariantB:
        "Not every new year begins with fireworks. Some begin with quiet light on old walls and a slow tide turning toward morning.\n\nSave this fieldnote for the turn of the year.",
      altText:
        "Vertical quiet film showing warm coastal twilight, illuminated evening streets, and calm horizon light marking the transition into the new year.",
      hashtags: "#Veravia #HappyNewYear2027 #NewYearAroundTheWorld #SlowTravel #TravelJournal",
      platforms: ["instagram"],
      scheduleMode: "custom",
      scheduledFor: "2026-12-31T19:00",
      status: "scheduled",
      mediaName: "veravia-new-year-reel-2026.mp4",
      durationSeconds: 22,
      editingStyle: "Quiet Film Poem",
      audioMode: "original",
      instagramAudioTitle: "",
      instagramAudioUrl: "",
      instagramAudioStartSec: 0,
      instagramAudioCommercialOk: true,
      overlayHeadline: "A new year arrives quietly.",
      overlaySubline: "VERAVIA wishes you all a Happy New Year.",
      showWatermark: true,
      showOverlayCard: true,
      shots: [
        {
          id: "ny-1",
          startSec: 0,
          endSec: 4.4,
          visualNote: "Warm sunset coastline tide",
          overlayText: "Before the night grows loud,",
          sourceRef: "Pexels 39006565",
          transition: "Clean fade"
        },
        {
          id: "ny-2",
          startSec: 4.4,
          endSec: 8.8,
          visualNote: "Evening street glow & shadows",
          overlayText: "the last light rests on quiet walls.",
          sourceRef: "Pexels 29614351",
          transition: "Cross dissolve"
        },
        {
          id: "ny-3",
          startSec: 8.8,
          endSec: 13.2,
          visualNote: "Calm golden dusk reflections",
          overlayText: "Every street holds the year behind it.",
          sourceRef: "Pexels 38904626",
          transition: "Cross dissolve"
        },
        {
          id: "ny-4",
          startSec: 13.2,
          endSec: 17.6,
          visualNote: "Coastal night lights over water",
          overlayText: "A calm turning toward what comes next.",
          sourceRef: "Pexels 20063577",
          transition: "Cross dissolve"
        },
        {
          id: "ny-5",
          startSec: 17.6,
          endSec: 22,
          visualNote: "First morning horizon light",
          overlayText: "VERAVIA wishes you all a Happy New Year.",
          sourceRef: "Pexels 41543500",
          transition: "Slow settle"
        }
      ],
      sourceUrls: "https://www.pexels.com/license/",
      aiAssisted: false,
      humanEditorReviewedOn: "2026-12-25",
      humanApprovedBy: "Owner",
      notes: "Buffer post ID 6b2eb09b20526577bb712ade scheduled for Thu 31 Dec 2026, 7:00 PM IST.",
      updatedAt: now
    },
    {
      id: "christmas-warm-light",
      kind: "reel",
      title: "December in Warm Light: A Christmas Fieldnote | VERAVIA",
      topic: "Seasonal Light",
      locationLabel: "",
      hook: "December wakes as twilight falls.",
      caption:
        "December in warm light: a quiet Christmas fieldnote by #VERAVIA.\n\nWarm salt air and painted walls, December wakes as twilight falls. From glowing star toppers and golden palms to shuttered doors, candlelight, and sparklers after dark, this short film celebrates the warmth of the season.\n\nMay your corner of the world feel warm.",
      captionVariantB: "",
      altText:
        "Vertical coastal Christmas fieldnote featuring star toppers, lit palms, warm candlelight, and sparklers against dark twilight skies.",
      hashtags: "#ChristmasLights #ChristmasEvenings #HolidaySpirit #TravelStories",
      platforms: ["instagram", "youtube"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: "published",
      mediaName: "veravia-christmas-reel-2026.mp4",
      durationSeconds: 20,
      editingStyle: "Quiet Film Poem",
      audioMode: "original",
      instagramAudioTitle: "",
      instagramAudioUrl: "",
      instagramAudioStartSec: 0,
      instagramAudioCommercialOk: true,
      overlayHeadline: "December in warm light.",
      overlaySubline: "A quiet Christmas fieldnote",
      showWatermark: true,
      showOverlayCard: false,
      shots: [],
      sourceUrls: "https://www.pexels.com/license/",
      aiAssisted: false,
      humanEditorReviewedOn: "2026-12-25",
      humanApprovedBy: "Owner",
      notes: "Published Dec 25, 2026. IG Reel DhYQZHSJ04_ & YT Short OfE0mnRDImo.",
      updatedAt: now
    },
    {
      id: "how-climate-shapes-streets",
      kind: "picture",
      title: "How climate writes the shape of a street",
      topic: "Architecture & Climate",
      locationLabel: "",
      hook: "Streets remember the weather they were built for.",
      caption:
        "Deep eaves, shaded verandas, narrow lanes, and porous stone are not decoration. They are quiet answers to sun, monsoon rain, and coastal wind.\n\nSave this note for the next street you walk slowly.",
      captionVariantB: "",
      altText:
        "Warm alabaster editorial card series exploring how eaves, shaded verandas, and street widths respond to regional climate.",
      hashtags: "#VernacularArchitecture #SpatialHistory #SlowTravel #VERAVIA",
      platforms: ["instagram"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: "approved",
      mediaName: "climate-shapes-streets-01.png",
      durationSeconds: 0,
      editingStyle: "Editorial Frame-Switch",
      audioMode: "original",
      instagramAudioTitle: "",
      instagramAudioUrl: "",
      instagramAudioStartSec: 0,
      instagramAudioCommercialOk: false,
      overlayHeadline: "How climate shapes a street",
      overlaySubline: "Shade, stone & seasonal rain",
      showWatermark: true,
      showOverlayCard: true,
      shots: [],
      sourceUrls: "",
      aiAssisted: false,
      humanEditorReviewedOn: "2026-12-21",
      humanApprovedBy: "Owner",
      notes: "4-slide Warm Alabaster carousel ready in assets/posts/climate-shapes-streets-01..04.png.",
      updatedAt: now
    },
    {
      id: "goa-liberation-day-fieldnote",
      kind: "picture",
      title: "Goa Liberation Day Fieldnote",
      topic: "Spatial History",
      locationLabel: "Goa, India",
      hook: "A coastline shaped by memory and transition.",
      caption:
        "Every 19 December marks a turning point in Goa's modern history. Across forts, courtyards, and coastal roads, the landscape holds quiet layers of the past.\n\nExplore further through the journal link in bio.",
      captionVariantB: "",
      altText:
        "Watercolor silhouette illustration of Goa framed in warm alabaster with the official VERAVIA mark.",
      hashtags: "#Goa #SpatialHistory #TravelJournal #VERAVIA",
      platforms: ["instagram"],
      scheduleMode: "queue",
      scheduledFor: "",
      status: "approved",
      mediaName: "goa-liberation-day.jpg",
      durationSeconds: 0,
      editingStyle: "Editorial Frame-Switch",
      audioMode: "original",
      instagramAudioTitle: "",
      instagramAudioUrl: "",
      instagramAudioStartSec: 0,
      instagramAudioCommercialOk: false,
      overlayHeadline: "19 December",
      overlaySubline: "Goa, India",
      showWatermark: true,
      showOverlayCard: true,
      shots: [],
      sourceUrls: "https://goa.gov.in\nhttps://pib.gov.in",
      aiAssisted: true,
      humanEditorReviewedOn: "2026-12-20",
      humanApprovedBy: "Owner",
      notes: "Single 1080x1350 framed illustration in assets/posts/goa-liberation-day.jpg.",
      updatedAt: now
    }
  ];
}

export function normalizeVault(raw: Partial<VaultPayload>): VaultPayload {
  const drafts = Array.isArray(raw.drafts) ? raw.drafts.map(normalizeDraft) : createStarterDrafts();
  const metrics: PostMetricRow[] = Array.isArray(raw.metrics) ? raw.metrics : [];
  const accounts = Array.isArray(raw.accounts) && raw.accounts.length ? raw.accounts : createDefaultAccounts();
  return {
    drafts,
    metrics,
    accounts,
    settings: {
      apiToken: raw.settings?.apiToken ?? "",
      instagramProfileId: raw.settings?.instagramProfileId ?? "",
      youtubeProfileId: raw.settings?.youtubeProfileId ?? "",
      idleLockMinutes: raw.settings?.idleLockMinutes ?? 15
    }
  };
}

export function createDefaultVault(): VaultPayload {
  return {
    drafts: createStarterDrafts(),
    metrics: [],
    accounts: createDefaultAccounts(),
    settings: {
      apiToken: "",
      instagramProfileId: "",
      youtubeProfileId: "",
      idleLockMinutes: 15
    }
  };
}
