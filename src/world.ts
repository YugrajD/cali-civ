import rows from "./places.json";
import { factions, regions } from "./data";
import { campaignDay } from "./calendar";
import type { Game } from "./engine";

export const industries = {
  farm: "Agriculture",
  mountain: "Timber and highland services",
  desert: "Solar and desert commerce",
  works: "Manufacturing and freight",
  campus: "Education and research",
  port: "Maritime commerce",
  metro: "Services and metropolitan industry",
  rural: "Local services",
};
export type Archetype = keyof typeof industries;
export type Place = {
  id: string;
  name: string;
  county: string;
  lon: number;
  lat: number;
  kind: Archetype;
  priority: number;
};

const strategic = new Set([
  "Sacramento",
  "Eureka",
  "Bakersfield",
  "Elko",
  "Yuma",
  "Monterey",
  "Santa Barbara",
  "Carson City",
  "San Jose",
  "Chico",
  "Kingman",
  "Stockton",
]);
const regional = new Set([
  "Berkeley",
  "Oakland",
  "Santa Cruz",
  "Davis",
  "Napa",
  "Santa Rosa",
  "Modesto",
  "Merced",
  "Visalia",
  "Salinas",
  "San Luis Obispo",
  "Long Beach",
  "Anaheim",
  "Riverside",
  "San Bernardino",
  "Palm Springs",
  "Oceanside",
  "Truckee",
  "South Lake Tahoe",
  "Henderson",
  "Ashland",
  "Klamath Falls",
  "Grants Pass",
  "Lakeview",
  "Brookings",
  "Prescott",
  "Winnemucca",
  "Ely",
  "Tonopah",
  "Alturas",
  "Susanville",
  "Paso Robles",
  "El Centro",
  "Ridgecrest",
]);
export const places: Place[] = rows.map(
  ([id, name, county, lon, lat, kind]) => ({
    id: String(id),
    name: String(name),
    county: String(county),
    lon: Number(lon),
    lat: Number(lat),
    kind: kind as Archetype,
    priority: factions.some((f) => f.city === name && f.cap === county)
      ? 4
      : strategic.has(String(name)) && county !== "32011"
        ? 3
        : regional.has(String(name))
          ? 2
          : 1,
  }),
);
export const placeById = Object.fromEntries(places.map((p) => [p.id, p]));
export const byCounty: Record<string, Place[]> = {};
for (const p of places) (byCounty[p.county] ??= []).push(p);
for (const list of Object.values(byCounty))
  list.sort((a, b) => b.priority - a.priority || Number(a.id) - Number(b.id));
export const cityFor = (county: string) => byCounty[county]?.[0];
export const capitalCities = factions.map((f) => cityFor(f.cap)!);

export type TownState = {
  people: number;
  prosperity: number;
  history: [
    month: number,
    people: number,
    prosperity: number,
    development: number,
  ][];
};
const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));
const weight = (p: Place) => (p.kind === "metro" ? 3 : 1) * p.priority ** 2;
export function townStats(g: Game, p: Place) {
  const county = g.land[p.county],
    s = g.states[county.owner],
    hub = cityFor(p.county) === p,
    localLevels = county.levels.reduce((a, b) => a + b, 0),
    development = Math.floor(p.priority + county.dev * (hub ? 0.65 : 0.35)),
    town = g.towns?.[p.id],
    people =
      town?.people ??
      Math.round(
        (county.pop * 720 * weight(p)) /
          byCounty[p.county].reduce((n, t) => n + weight(t), 0),
      ),
    prosperity =
      town?.prosperity ??
      Math.round(clamp(county.order * 0.65 + p.priority * 6, 0, 100));
  return {
    people,
    prosperity,
    development,
    infrastructure: clamp(
      Math.round(development * 8 + localLevels * 2),
      0,
      100,
    ),
    activity:
      (s.cycle === "Recession" ? 0.24 : s.cycle === "Expansion" ? 1 : 0.62) *
      (0.45 + prosperity / 180),
    history: town?.history ?? [],
    district: regions[county.r][0],
    hub,
  };
}

export function seedTowns(g: Game) {
  if (g.towns) return;
  g.towns = Object.fromEntries(
    places.map((p) => {
      const { people, prosperity, development } = townStats(g, p);
      return [
        p.id,
        {
          people,
          prosperity,
          history: [[g.turn, people, prosperity, development]],
        },
      ];
    }),
  );
}

export function settleTowns(g: Game) {
  seedTowns(g);
  const emergencies = activeIncidents(g);
  for (const p of places) {
    const t = g.towns![p.id];
    const { development, infrastructure } = townStats(g, p);
    const county = g.land[p.county];
    const s = g.states[county.owner];
    const specialization =
      p.kind === "farm"
        ? 3
        : p.kind === "desert"
          ? 5
          : p.kind === "campus"
            ? 7
            : p.kind === "works"
              ? 6
              : 0;
    const target = clamp(
      county.levels[specialization] * 3 +
        (p.kind === "port" ? Math.min(9, s.trade.length * 3) : 0) +
        (emergencies.has(p.county) ? -18 : 0) +
        county.order * 0.63 +
        infrastructure * 0.23 +
        (s.cycle === "Expansion" ? 19 : s.cycle === "Recession" ? -9 : 8),
      15,
      100,
    );
    t.prosperity = Math.round(t.prosperity + (target - t.prosperity) / 4);
    const growth = (t.prosperity - 45) / 7500 + development / 22000;
    t.people = Math.max(
      80,
      Math.round(t.people * (1 + clamp(growth, -0.006, 0.008))),
    );
  }
  // Leave room for rural households outside the modeled towns. County census and taxation stay authoritative.
  for (const [id, list] of Object.entries(byCounty)) {
    const capacity = g.land[id].pop * 960;
    const total = list.reduce((sum, p) => sum + g.towns![p.id].people, 0);
    for (const p of list) {
      const t = g.towns![p.id];
      if (total > capacity)
        t.people = Math.floor((t.people * capacity) / total);
      if (g.turn % 12 !== 0) continue;
      const { development } = townStats(g, p);
      t.history.push([g.turn, t.people, t.prosperity, development]);
      if (t.history.length > 60) t.history.splice(1, 1);
    }
  }
}

// A single local summer fire can be triggered by dry reserves or sustained unrest.
export function summerFire(g: Game) {
  if (g.turn % 12 !== 8) return;
  const vulnerable = places.filter(
    (p) =>
      p.kind === "mountain" &&
      (g.land[p.county].order < 55 ||
        g.states[g.land[p.county].owner].stock[1] < 8),
  );
  if (!vulnerable.length) return;
  const p = vulnerable[((g.seed + g.turn) >>> 0) % vulnerable.length];
  const county = g.land[p.county];
  const loss = Math.min(4, county.order);
  county.order -= loss;
  g.news.push({
    turn: g.turn,
    kind: "crisis",
    title: "Wildfire near " + p.name,
    body:
      "Evacuations reduced county order by " +
      loss +
      " points, with smoke expected for two months.",
    faction: county.owner,
    place: county.id,
    incident: { kind: "fire", months: 2 },
  });
}
export type Incident = "snow" | "drought" | "quake" | "fire";
const incidents: Record<string, Incident> = {
  "The Long Winter": "snow",
  "The Hundred-Year Drought": "drought",
  "The Great Quake": "quake",
};
export function incidentFor(title: string) {
  return incidents[title];
}
export function activeIncidents(g: Game) {
  const latest = new Map<string, Incident>();
  for (let n = g.news.length - 1; n >= 0; n--) {
    const d = g.news[n];
    if (d.turn < g.turn - 3) break;
    if (d.place && d.incident && g.turn - d.turn < d.incident.months)
      if (!latest.has(d.place)) latest.set(d.place, d.incident.kind);
  }
  return latest;
}
export const seasonOf = (turn: number) =>
  (["Winter", "Spring", "Summer", "Autumn"] as const)[
    Math.floor(((campaignDay(turn).getUTCMonth() + 1) % 12) / 3)
  ];
