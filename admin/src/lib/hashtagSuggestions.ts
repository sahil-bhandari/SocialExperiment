export interface HashtagSuggestion {
  tag: string;
  bucket: "brand" | "topic" | "editorial" | "discovery";
  reason: string;
}

const TOPIC_BUCKETS: { keywords: string[]; tags: { tag: string; bucket: "topic" | "discovery"; reason: string }[] }[] = [
  {
    keywords: ["goa", "panjim", "fontainhas", "konkan", "calangute", "chapora", "aguada"],
    tags: [
      { tag: "#GoaStories", bucket: "topic", reason: "Place-specific story discovery" },
      { tag: "#GoaHeritage", bucket: "topic", reason: "Architecture & local history" },
      { tag: "#CoastalIndia", bucket: "discovery", reason: "Regional travel search" }
    ]
  },
  {
    keywords: ["architecture", "building", "street", "lane", "wall", "courtyard", "veranda", "stone", "heritage", "church", "fort", "tile"],
    tags: [
      { tag: "#VernacularArchitecture", bucket: "topic", reason: "Niche design & climate craft" },
      { tag: "#SpatialHistory", bucket: "topic", reason: "Historical street context" },
      { tag: "#ArchitecturalDetails", bucket: "discovery", reason: "High-intent visual browse" }
    ]
  },
  {
    keywords: ["coast", "sea", "ocean", "beach", "shore", "tide", "wave", "harbor", "harbour", "sunset", "sunrise", "dawn", "dusk"],
    tags: [
      { tag: "#CoastalLight", bucket: "topic", reason: "Atmospheric shoreline visuals" },
      { tag: "#QuietHorizons", bucket: "topic", reason: "Calm scenic reel discovery" },
      { tag: "#OceanTwilight", bucket: "discovery", reason: "Evening & sunrise travel browse" }
    ]
  },
  {
    keywords: ["monsoon", "rain", "season", "weather", "winter", "summer", "autumn", "december", "twilight", "morning"],
    tags: [
      { tag: "#SeasonalTravel", bucket: "topic", reason: "Season-led travel notes" },
      { tag: "#ChangingLight", bucket: "topic", reason: "Light & atmosphere niche" },
      { tag: "#AtmosphereAndPlace", bucket: "discovery", reason: "Reflective travel search" }
    ]
  },
  {
    keywords: ["new year", "newyear", "2027", "eve", "january"],
    tags: [
      { tag: "#HappyNewYear2027", bucket: "discovery", reason: "Seasonal year-turn search" },
      { tag: "#NewYearAroundTheWorld", bucket: "discovery", reason: "Global New Year discovery" },
      { tag: "#QuietNewYear", bucket: "topic", reason: "Calm reflective alternative" }
    ]
  },
  {
    keywords: ["christmas", "festive", "candle", "lantern", "lights", "holiday"],
    tags: [
      { tag: "#ChristmasEvenings", bucket: "topic", reason: "Warm festive atmosphere" },
      { tag: "#ChristmasLights", bucket: "discovery", reason: "Seasonal visual search" },
      { tag: "#WarmDecember", bucket: "topic", reason: "Coastal holiday tone" }
    ]
  },
  {
    keywords: ["market", "food", "spice", "cafe", "coffee", "tea", "bakery", "craft"],
    tags: [
      { tag: "#LocalMarkets", bucket: "topic", reason: "Everyday place texture" },
      { tag: "#CulturalFoodways", bucket: "topic", reason: "Culinary place context" },
      { tag: "#SlowMornings", bucket: "discovery", reason: "Calm lifestyle discovery" }
    ]
  },
  {
    keywords: ["japan", "kyoto", "tokyo", "osaka"],
    tags: [
      { tag: "#JapanStreets", bucket: "topic", reason: "Neighbourhood walk discovery" },
      { tag: "#QuietJapan", bucket: "discovery", reason: "Reflective travel niche" }
    ]
  },
  {
    keywords: ["portugal", "lisbon", "porto", "azulejo"],
    tags: [
      { tag: "#PortugalDetails", bucket: "topic", reason: "Tile & facade focus" },
      { tag: "#SlowPortugal", bucket: "discovery", reason: "Unhurried travel audience" }
    ]
  },
  {
    keywords: ["reel", "short", "video", "film", "cinema", "cinematic"],
    tags: [
      { tag: "#TravelFilm", bucket: "discovery", reason: "Short-form visual storytelling" },
      { tag: "#CinematicTravel", bucket: "discovery", reason: "Reel browsing audience" }
    ]
  }
];

function toPascalTag(phrase: string): string {
  const words = phrase
    .replace(/[^a-zA-Z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 3);
  if (words.length === 0) return "";
  return (
    "#" +
    words
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join("")
  );
}

/**
 * Generates up to 10 relevant, non-spammy hashtags for a typed topic
 * and selects a balanced 5-tag recommended set (respecting Instagram's
 * 5-hashtag cap). Never invents search volumes or guarantees viral reach.
 */
export function suggestHashtagsForTopic(
  topicInput: string,
  kind: "post" | "picture" | "reel" | "short" | "video" = "reel"
): { recommended: HashtagSuggestion[]; all: HashtagSuggestion[] } {
  const cleaned = topicInput.trim();
  const lower = cleaned.toLowerCase();
  const seen = new Set<string>();
  const out: HashtagSuggestion[] = [];

  const push = (item: HashtagSuggestion) => {
    const key = item.tag.toLowerCase();
    if (!item.tag || item.tag === "#" || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };

  // 1. Always anchor with brand tag
  push({ tag: "#Veravia", bucket: "brand", reason: "Branded journal archive" });

  // 2. Direct topic-derived tag (when meaningful)
  if (cleaned) {
    const direct = toPascalTag(cleaned);
    if (direct.length > 3) {
      push({ tag: direct, bucket: "topic", reason: "Exact typed topic phrase" });
    }
  }

  // 3. Match thematic buckets
  for (const b of TOPIC_BUCKETS) {
    if (b.keywords.some((kw) => lower.includes(kw))) {
      for (const t of b.tags) push(t);
    }
  }

  // 4. Format-appropriate editorial discovery fallbacks
  if (kind === "reel" || kind === "short" || kind === "video") {
    push({ tag: "#TravelFilm", bucket: "editorial", reason: "Short-form place storytelling" });
    push({ tag: "#VisualFieldnotes", bucket: "editorial", reason: "Journal-style video identity" });
  } else {
    push({ tag: "#TravelJournal", bucket: "editorial", reason: "Editorial journal search" });
    push({ tag: "#VisualFieldnotes", bucket: "editorial", reason: "Consistent editorial framing" });
  }

  push({ tag: "#SlowTravel", bucket: "discovery", reason: "High-fit calm travel audience" });
  push({ tag: "#CulturalTravel", bucket: "discovery", reason: "Place & history discovery" });
  push({ tag: "#TravelStories", bucket: "discovery", reason: "Story-first reader browse" });

  const all = out.slice(0, 10);
  const recommended = all.slice(0, 5);
  return { recommended, all };
}
