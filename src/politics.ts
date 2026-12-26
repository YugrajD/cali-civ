import { historical, portraitSources } from "./history";

type Charter = {
  form: string;
  office: string;
  parties: [string, string, string];
  seats: [number, number, number];
  approval: number;
  stability: number;
  objective: string;
};
export const charters: Charter[] = [
  {
    form: "Parliamentary republic",
    office: "First Minister",
    parties: ["Civic League", "Bay Labor", "Local Assembly"],
    seats: [49, 31, 20],
    approval: 62,
    stability: 61,
    objective: "Restore public institutions and reopen Pacific trade.",
  },
  {
    form: "Federal council",
    office: "Federal Chair",
    parties: ["Growers’ Union", "Water Commons", "County Caucus"],
    seats: [56, 27, 17],
    approval: 63,
    stability: 64,
    objective: "Keep the harvest moving and secure reliable water.",
  },
  {
    form: "Civic commonwealth",
    office: "Executive Commissioner",
    parties: ["Commonwealth Labor", "Metro Alliance", "Arts Coalition"],
    seats: [45, 39, 16],
    approval: 56,
    stability: 53,
    objective: "Restart metropolitan industry and cultural exchange.",
  },
  {
    form: "Port federation",
    office: "Harbor President",
    parties: ["Harbor League", "Dockworkers’ List", "Coastal Forum"],
    seats: [51, 34, 15],
    approval: 66,
    stability: 65,
    objective: "Coordinate ports and keep commerce open by sea.",
  },
  {
    form: "County confederation",
    office: "Council Convenor",
    parties: ["Forest Commons", "County Union", "Timber List"],
    seats: [44, 36, 20],
    approval: 58,
    stability: 67,
    objective: "Rebuild roads while conserving North Coast watersheds.",
  },
  {
    form: "Mountain republic",
    office: "President",
    parties: ["Highland Charter", "Municipal League", "Miners’ List"],
    seats: [53, 30, 17],
    approval: 59,
    stability: 63,
    objective: "Connect isolated mountain settlements and modernize mines.",
  },
  {
    form: "Municipal republic",
    office: "Chief Executive",
    parties: ["Desert Coalition", "Sun Alliance", "Service Guild"],
    seats: [48, 32, 20],
    approval: 56,
    stability: 55,
    objective: "Diversify Las Vegas and stabilize desert utilities.",
  },
  {
    form: "Regional authority",
    office: "Administrator",
    parties: ["Watershed Forum", "Rural Partnership", "Cooperative List"],
    seats: [46, 38, 16],
    approval: 60,
    stability: 68,
    objective:
      "Link southern Oregon’s towns through forest stewardship and trade.",
  },
  {
    form: "Federal republic",
    office: "Federal President",
    parties: ["Sonoran Compact", "Municipal Labor", "Water League"],
    seats: [50, 31, 19],
    approval: 61,
    stability: 56,
    objective: "Expand manufacturing within a sustainable water budget.",
  },
];
export type Background = "historical" | "fictional" | "generated";
export type Character = {
  id: string;
  name: string;
  born: string;
  kind: Background;
  portrait: string;
  bio: string;
  traits: string[];
  history: { turn: number; text: string }[];
};
export type Leader = Character & { party: number };
export type Politics = {
  leader: Leader;
  former: Leader[];
  approval: number;
  stability: number;
  parties: string[];
  seats: number[];
  nextElection: number;
  lastElection?: { turn: number; winner: string; seats: number[] };
};
export function initialPolitics(i: number): Politics {
  const h = historical[i],
    c = charters[i];
  return {
    leader: {
      id: h.id,
      name: h.short,
      born: h.born,
      kind: "historical",
      portrait: portraitSources[h.id].asset,
      bio: h.bio,
      traits: ["Founding mandate"],
      party: 0,
      history: [
        { turn: 0, text: "Took office under the provisional charter." },
      ],
    },
    former: [],
    parties: [...c.parties],
    approval: c.approval,
    stability: c.stability,
    seats: [...c.seats],
    nextElection: 12,
  };
}
export const fictionalPortrait = (index: number) =>
  "/portraits/fiction-" + (index % 6) + ".webp";

export function leadershipEffect(leader: Leader) {
  const has = (trait: string) => leader.traits.includes(trait);
  return {
    stability: has("Founding mandate") || has("Steadfast") ? 3 : 0,
    approval: has("Charismatic") || has("Diligent") ? 3 : 0,
    trade: has("Pragmatic") || has("Ambitious") ? 4 : 0,
  };
}
