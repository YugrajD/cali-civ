import type { Story } from "./events";

const special: Record<string, string> = {
  "Beyond the last repeater": "mystery",
  "Saws without teeth": "industry",
  "Neon at noon": "desert",
  "The heat budget": "drought",
  "The Golden Harvest": "farm",
  "The Farmers’ Congress": "farm",
  "The Last Library": "press",
  "The Genius of Reno": "mountain",
  "The Merchant Prince of Vegas": "desert",
  "The Second Gold Rush": "industry",
  "The West on Air": "press",
  "A pass before snowfall": "mountain",
  "The darkened bay": "expansion",
  "A city on the night shift": "industry",
  "The Sacramento Congress": "convention",
  "The Western Question": "diplomacy",
  "The First Mandate": "election",
  "The Long Winter": "mountain",
  "The Great Quake": "disaster",
  "The Hundred-Year Drought": "drought",
  "Bigfoot Sightings": "mystery",
};
export const fieldArt = (key: string) => "/field-art/" + key + ".webp";
export function eventArt(e: Story) {
  const words = e.title.toLowerCase();
  const categories: [RegExp, string][] = [
    [/drought|water table|reservoir/, "drought"],
    [/quake|landslide|flood|fire/, "disaster"],
    [/election|pension|ballot|mandate/, "election"],
    [
      /oracle|silicon|checksum|laboratory|research|university|patent/,
      "science",
    ],
    [/harvest|farmer|orchard|seed|canal/, "farm"],
    [/pass\b|winter|reno|avalanche/, "mountain"],
    [/vegas|desert|solar|night market/, "desert"],
    [/port|coast|tide|dock|harbor/, "coast"],
    [/mine|mining|foundry|industry|freight|mill/, "industry"],
    [/festival|holiday|broadcast|west on air|in-n-out/, "culture"],
    [/compact|conference|accord|interstate|recognition|congress/, "diplomacy"],
    [/forest|redwood|sighting|ghost/, "mystery"],
    [/recession|closure|shortage|layoff/, "recession"],
    [/rush|commerce|market|expansion|exchange/, "expansion"],
  ];
  return fieldArt(
    special[e.title] ??
      categories.find(([test]) => test.test(words))?.[1] ??
      (e.trigger === "shortage"
        ? "recession"
        : e.trigger === "trade"
          ? "diplomacy"
          : e.trigger === "research"
            ? "science"
            : e.trigger === "building"
              ? "industry"
              : e.personal
                ? "press"
                : "convention"),
  );
}

export function staffArt(role: string, id: number) {
  const group =
    role === "Commander"
      ? 0
      : /engineer|mechanic|machinist/i.test(role)
        ? 1
        : /scientist|programmer|physician/i.test(role)
          ? 2
          : /merchant|trader/i.test(role)
            ? 3
            : /administrator|diplomat/i.test(role)
              ? 4
              : 5;
  return fieldArt("staff-" + (group * 2 + (id % 2)));
}
export const unitArt = (region: number) => fieldArt("unit-" + region);
