import type { BufferSettings, ContentDraft } from "../types";

export function formatFullCaption(draft: ContentDraft): string {
  const cap = draft.caption.trim();
  const tags = draft.hashtags.trim();
  if (!tags) return cap;
  return `${cap}\n\n${tags}`;
}

export function countUniqueHashtags(draft: ContentDraft): number {
  const combined = `${draft.caption} ${draft.hashtags}`;
  const matches = combined.match(/#[A-Za-z0-9_]+/g) ?? [];
  return new Set(matches.map((m) => m.toLowerCase())).size;
}

export function buildBufferQueueJson(draft: ContentDraft): string {
  return JSON.stringify(
    {
      id: draft.id,
      kind: draft.kind,
      title: draft.title,
      text: formatFullCaption(draft),
      platforms: draft.platforms,
      scheduleMode: draft.scheduleMode,
      scheduledFor: draft.scheduleMode === "custom" ? draft.scheduledFor : null,
      schedulingType: draft.audioMode === "instagram_native" ? "notification" : "automatic",
      audioMode: draft.audioMode,
      instagramAudio:
        draft.audioMode === "instagram_native"
          ? {
              title: draft.instagramAudioTitle || null,
              url: draft.instagramAudioUrl || null,
              startSec: draft.instagramAudioStartSec || 0,
              commercialOk: draft.instagramAudioCommercialOk
            }
          : null,
      mediaName: draft.mediaName || null,
      exportedAt: new Date().toISOString()
    },
    null,
    2
  );
}

export interface BufferSendResult {
  ok: boolean;
  mode: "api" | "fallback";
  message: string;
}

/**
 * Attempts a direct Buffer API push only when the admin has saved a token & profile IDs.
 * Because Buffer endpoints may block browser-origin CORS requests without a proxy,
 * failures return a clear, actionable message rather than faking success.
 */
export async function sendToBufferApi(
  draft: ContentDraft,
  settings: BufferSettings
): Promise<BufferSendResult> {
  const profileIds: string[] = [];
  if (draft.platforms.includes("instagram") && settings.instagramProfileId.trim()) {
    profileIds.push(settings.instagramProfileId.trim());
  }
  if (draft.platforms.includes("youtube") && settings.youtubeProfileId.trim()) {
    profileIds.push(settings.youtubeProfileId.trim());
  }

  if (!settings.apiToken.trim() || profileIds.length === 0) {
    return {
      ok: false,
      mode: "fallback",
      message: "Add a Buffer API token and matching profile ID(s) in Settings, or use Copy & Open Buffer below."
    };
  }

  const body = new URLSearchParams();
  body.append("text", formatFullCaption(draft));
  profileIds.forEach((id) => body.append("profile_ids[]", id));
  if (draft.scheduleMode === "now") {
    body.append("now", "true");
  } else if (draft.scheduleMode === "custom" && draft.scheduledFor) {
    body.append("scheduled_at", new Date(draft.scheduledFor).toISOString());
  }

  try {
    const res = await fetch("https://api.bufferapp.com/1/updates/create.json", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiToken.trim()}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        mode: "api",
        message: `Buffer returned HTTP ${res.status}: ${errText.slice(0, 180) || "Check token/endpoint."}`
      };
    }

    return {
      ok: true,
      mode: "api",
      message: "Draft sent to Buffer queue successfully."
    };
  } catch {
    return {
      ok: false,
      mode: "fallback",
      message:
        "Direct browser request was blocked by CORS or network rules. Copy the caption below and click Open Buffer to finish queuing (note: local media files must be uploaded in Buffer)."
    };
  }
}
