import type { Incident } from "./world";
import type { Game, Province } from "./engine";
import type { Character } from "./politics";
import { factions as F, regions } from "./data";
import { campaignDay } from "./calendar";

export const goods = [
  "Food",
  "Water",
  "Energy",
  "Industrial goods",
  "Technology",
];
import { facilities } from "./data";
// Resource order follows goods. Production travels with territory, obligations with governments.
type Profile = {
  supply: number[];
  export: number;
  need: number;
  spirits: string[];
  bonus: number;
  insignia: string;
  maintenance: number;
  ability: string;
};
export const profiles: Profile[] = [
  {
    supply: [4, 4, 3, 4, 9],
    export: 4,
    need: 2,
    spirits: ["Research coast", "Server load", "Venture trusts"],
    bonus: 8,
    insignia: "◆",
    maintenance: 7,
    ability: "Analysts · +1 strength",
  },
  {
    supply: [10, 3, 5, 4, 4],
    export: 0,
    need: 1,
    spirits: ["Orchard belt", "Canal losses", "Grower credit"],
    bonus: 5,
    insignia: "✦",
    maintenance: 4,
    ability: "Local volunteers · low upkeep",
  },
  {
    supply: [3, 4, 4, 9, 6],
    export: 3,
    need: 0,
    spirits: ["Workshop unions", "Metropolitan demand", "Studio exports"],
    bonus: 9,
    insignia: "★",
    maintenance: 6,
    ability: "Civic pride · +10 initial morale",
  },
  {
    supply: [6, 4, 4, 6, 3],
    export: 0,
    need: 4,
    spirits: ["Fishing fleet", "Navigation imports", "Port dues"],
    bonus: 12,
    insignia: "⚓",
    maintenance: 5,
    ability: "Port logistics · faster recovery",
  },
  {
    supply: [5, 8, 5, 5, 3],
    export: 1,
    need: 4,
    spirits: ["Rain catchments", "Rural broadband gap", "Timber auctions"],
    bonus: 4,
    insignia: "▲",
    maintenance: 4,
    ability: "Local guard · low upkeep",
  },
  {
    supply: [3, 6, 6, 8, 4],
    export: 3,
    need: 0,
    spirits: ["Ore concessions", "Short growing season", "Pass tolls"],
    bonus: 6,
    insignia: "⛰",
    maintenance: 7,
    ability: "Highland training · +1 strength",
  },
  {
    supply: [4, 3, 10, 4, 5],
    export: 2,
    need: 1,
    spirits: ["Solar corridor", "Dry basin", "Night economy"],
    bonus: 11,
    insignia: "☀",
    maintenance: 6,
    ability: "Mobile workshops · faster recovery",
  },
  {
    supply: [6, 9, 4, 3, 5],
    export: 1,
    need: 3,
    spirits: ["River stewardship", "Mill closures", "Forest leases"],
    bonus: 5,
    insignia: "♠",
    maintenance: 5,
    ability: "Home networks · +10 initial morale",
  },
  {
    supply: [4, 3, 7, 8, 5],
    export: 3,
    need: 1,
    spirits: ["Fabrication belt", "Aquifer stress", "Export terminals"],
    bonus: 7,
    insignia: "✹",
    maintenance: 6,
    ability: "Technical corps · +1 strength",
  },
];
export type Officer = Character & {
  ambition: string;
  friend: string;
  region: number;
  xp: number;
};
export type Formation = {
  id: number;
  at: string;
  r: number;
  officer: Officer;
  morale: number;
  readiness: number;
  strength: number;
  xp: number;
  record: string[];
};
export type Project = {
  kind: "build" | "recruit";
  at: string;
  item: number;
  ends: number;
  cost: number;
};
export type Treaty = {
  alliance: boolean;
  union: boolean;
  war: boolean;
  truce: number;
  disputes: number;
  conference: number;
  since: number;
};
export type NewsKind =
  | "construction"
  | "economy"
  | "relations"
  | "population"
  | "crisis"
  | "season"
  | "military"
  | "election"
  | "career"
  | "policy"
  | "story"
  | "milestone";
export type Dispatch = {
  turn: number;
  kind: NewsKind;
  faction: number;
  title: string;
  body: string;
  place?: string;
  other?: number;
  person?: string;
  incident?: { kind: Incident; months: number };
};
export function publish(
  g: Game,
  i: number,
  kind: NewsKind,
  title: string,
  body: string,
  details: Partial<
    Pick<Dispatch, "other" | "person" | "place" | "incident">
  > = {},
) {
  g.news.push({ turn: g.turn, kind, faction: i, title, body, ...details });
}
export const pair = (i: number, j: number) =>
  [Math.min(i, j), Math.max(i, j)].join("-");
export const treaty = (g: Game, i: number, j: number) => g.treaties[pair(i, j)];
export function newWest(i: number) {
  return {
    stock: goods.map<number>((_, k) => (k === profiles[i].need ? 10 : 16)),
    capacity: goods.map(() => 0),
    projects: [] as Project[],
    army: [] as Formation[],
    reputation: 50,
    cycle: "Stable",
    lastStory: 0,
    streak: 0,
    records: [] as string[],
    mandate: "",
    wins: [] as string[],
    goal: -1,
    progress: 0,
  };
}
export const phase = (turn: number) =>
  turn < 12
    ? "Stabilization"
    : turn < 48
      ? "Regional competition"
      : "Western settlement";
export const regionalName = (p: Province, k: number) =>
  [regions[p.r][2], "Civic hall", "Garrison", ...facilities][k];
export const stationed = (g: Game, p: Province) =>
  g.states[p.owner].army.filter((u) => u.at === p.id);
export const rating = (u: Formation) =>
  Math.max(
    0,
    Math.round(
      ((((2 +
        Number([0, 5, 8].includes(u.r)) +
        Math.min(3, Math.floor(u.xp / 16))) *
        u.strength) /
        100) *
        (u.readiness + u.morale)) /
        160,
    ),
  );
export const nameOf = (u: Formation) => regions[u.r][3] + " № " + u.id;
export function balance(g: Game, i: number) {
  const s = g.states[i],
    profile = profiles[i],
    land = Object.values(g.land).filter((p) => p.owner === i);
  const production = goods.map(
    (_, k) =>
      Math.round(
        land.reduce((n, p) => n + profiles[p.r].supply[k], 0) / land.length,
      ) +
      land.reduce(
        (n, p) =>
          n +
          p.levels[3 + k] * 2 +
          (profiles[p.r].export === k ? p.levels[0] : 0),
        0,
      ) +
      s.capacity[k] +
      Number(profile.export === k),
  );
  const imports = goods.map((_, k) =>
    s.trade.reduce((n, j) => n + (profiles[j].export === k ? 3 : 0), 0),
  );
  const demand = goods.map(
    (_, k) =>
      4 +
      (k === profile.need ? 2 : 0) +
      (k === 0 ? Math.floor(s.army.length / 5) : 0) +
      (k === 2 ? Math.floor(land.reduce((n, p) => n + p.levels[0], 0) / 7) : 0),
  );
  return production.map((made, k) => ({
    made,
    imports: imports[k],
    need: demand[k],
    net: made + imports[k] - demand[k],
  }));
}
export function shortage(g: Game, i: number) {
  return balance(g, i).findIndex(
    (x, k) => x.net < 0 && g.states[i].stock[k] + x.net < 0,
  );
}
export function supply(g: Game, i: number) {
  const s = g.states[i],
    flow = balance(g, i);
  const gap = shortage(g, i),
    old = s.cycle;
  flow.forEach(
    ({ net }, k) => (s.stock[k] = Math.min(36, Math.max(0, s.stock[k] + net))),
  );
  s.cycle =
    gap >= 0
      ? "Recession"
      : flow.every((x) => x.net >= 0)
        ? "Expansion"
        : "Stable";
  if (s.cycle !== old)
    publish(
      g,
      i,
      gap >= 0 ? "crisis" : "economy",
      F[i].city + " enters " + s.cycle.toLowerCase() + " conditions",
      gap >= 0
        ? goods[gap] +
            " ran short. Tax receipts fell and local order is under pressure."
        : "The treasury reports " +
            s.cycle.toLowerCase() +
            " conditions after this month’s deliveries.",
    );
  s.streak = s.cycle === "Expansion" ? s.streak + 1 : 0;
  if (s.streak && !(s.streak % 6)) {
    const p = g.land[F[i].cap];
    p.pop += 6;
    publish(
      g,
      i,
      "population",
      "New arrivals in " + F[i].city,
      "Six months of sustained expansion brought 6,000 new residents to the capital.",
      { place: p.id },
    );
  }
}
export function exchange(g: Game, i: number, k: number, buy: boolean) {
  const s = g.states[i];
  if (!goods[k] || (buy ? s.cash < 45 || s.stock[k] > 26 : s.stock[k] < 10))
    return;
  s.stock[k] += buy ? 10 : -10;
  s.cash += buy ? -45 : 18;
  publish(
    g,
    i,
    "economy",
    goods[k] + " " + (buy ? "purchased" : "sold"),
    F[i].city +
      (buy
        ? " bought ten reserve units for $45."
        : " sold ten reserve units for $18."),
  );
}
export function outcomes(g: Game, i: number) {
  const s = g.states[i],
    partners = F.filter((_, j) => i !== j && treaty(g, i, j).union).length;
  const count = Object.values(g.land).filter(
    (p) => p.owner === i && p.levels[0] > 0,
  ).length;
  return [
    {
      title: "Western compact",
      condition: "A political union and 3 active trade agreements",
      met: partners > 0 && s.trade.length >= 3,
    },
    {
      title: "Industrial renaissance",
      condition: "12 months of expansion and 3 regional industries",
      met: s.streak >= 12 && count >= 3,
    },
    {
      title: "Civic mandate",
      condition: "8 completed focuses, 80 approval and 80 stability",
      met:
        s.completed.length >= 8 &&
        s.politics.approval >= 80 &&
        s.politics.stability >= 80,
    },
  ];
}
export function achievements(g: Game, i: number) {
  const s = g.states[i];
  for (const [title, met, detail] of [
    [
      "First harvest",
      s.streak >= 3,
      "reported three consecutive months of economic expansion.",
    ],
    [
      "Founding coalition",
      s.trade.length >= 2,
      "now holds trade agreements with at least two governments.",
    ],
    [
      "New charter",
      !!s.mandate,
      "adopted a new charter for its regional economy.",
    ],
    [
      "Veteran corps",
      s.army.some((u) => u.xp >= 20),
      "has its first formation with 20 experience points.",
    ],
  ] as const) {
    if (met && !s.records.includes(title)) {
      s.records.push(title);
      publish(g, i, "milestone", title, F[i].name + " " + detail);
    }
  }
  if (g.turn >= 48 && s.goal >= 0 && !s.wins.length) {
    const goal = outcomes(g, i)[s.goal];
    s.progress = goal.met
      ? Math.min(12, s.progress + 1)
      : Math.max(0, s.progress - 2);
    if (s.progress >= 12) {
      s.wins.push(goal.title);
      publish(
        g,
        i,
        "milestone",
        goal.title + " achieved",
        F[i].name + " secured a campaign victory. " + goal.condition + ".",
      );
    }
  }
  if (i === 0 && g.turn % 3 === 0)
    publish(
      g,
      i,
      "season",
      ["Winter", "Spring", "Summer", "Autumn"][
        Math.floor(((campaignDay(g.turn).getUTCMonth() + 1) % 12) / 3)
      ] + " edition",
      "Regional returns for " + phase(g.turn).toLowerCase() + ".",
    );
}
export function commitGoal(g: Game, i: number, k: number) {
  const s = g.states[i],
    goal = outcomes(g, i)[k];
  if (
    !goal ||
    g.turn < 24 ||
    s.goal === k ||
    s.wins.length ||
    s.cash < 300 ||
    s.stock[4] < 8
  )
    return;
  s.cash -= 300;
  s.stock[4] -= 8;
  s.goal = k;
  s.progress = 0;
  publish(
    g,
    i,
    "milestone",
    F[i].city + " adopts a national objective",
    goal.title + " • " + goal.condition + ".",
  );
}
