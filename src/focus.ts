export type PolicyEffect = {
  cash?: number;
  approval?: number;
  stability?: number;
  income?: number;
  order?: number;
  capitalOutput?: number;
  relations?: number;
};
type Focus = {
  id: string;
  title: string;
  detail: string;
  months: number;
  requires: string[];
  excludes?: string;
  column: number;
  row: number;
  effect: PolicyEffect;
};
const localCulture = [
  "Bay Area Public Media",
  "Harvest Festival Circuit",
  "Cinema Without Borders",
  "Harbor Exchange Year",
  "Redwood Oral Histories",
  "Highland Winter Games",
  "The Neon Archive",
  "Rogue Valley Folklife",
  "Desert Arts Biennial",
];
const localScience = [
  "Open Semiconductor Standard",
  "Salt-Tolerant Orchards",
  "Clean Foundry Network",
  "Tidal Energy Pilot",
  "Forest Canopy Survey",
  "Geothermal Commons",
  "Thermal Storage Towers",
  "Rogue River Field Station",
  "Closed-Loop Water Lab",
];
const localPrograms = [
  [
    "Silicon Renaissance",
    "University Fabrication Labs",
    "Pacific Commercial Union",
    "Bay Commons Charter",
    "Finance the Recovery",
    "Open Research Network",
    "Pacific Innovation Corridor",
  ],
  [
    "Secure the Harvest",
    "Agricultural Modernization",
    "Interstate Grain Exchange",
    "County Water Boards",
    "The Breadbasket of the West",
    "Drought Research Stations",
    "San Joaquin Distribution Grid",
  ],
  [
    "Industrial Revival",
    "Metropolitan Development",
    "Western Media Exchange",
    "Borough Charter",
    "Cultural Renaissance",
    "Public Studio Fund",
    "Southland Production Network",
  ],
  [
    "Reopen the Harbors",
    "Modernize the Shipyards",
    "Pacific Shipping Pact",
    "Municipal Port Trust",
    "Coastal Commerce",
    "Maritime Research Fleet",
    "Harbors of the West",
  ],
  [
    "Restore the Timber Roads",
    "Watershed Stewardship",
    "North Coast Timber Accord",
    "County Conservation Charter",
    "Redwood Recovery",
    "Forest Research Stations",
    "The Northern Link",
  ],
  [
    "Highland Engineering",
    "Mountain Communities",
    "Intermountain Trade Pact",
    "Local Water Trusts",
    "The Sierra Renaissance",
    "Highland Materials Lab",
    "Sierra Transport Grid",
  ],
  [
    "Desert Innovation",
    "Solar Independence",
    "Desert Commerce Pact",
    "Municipal Utility Boards",
    "The Entertainment Capital",
    "Desert Design Institute",
    "Sun Corridor",
  ],
  [
    "Restore the Watersheds",
    "Resilient Timber Towns",
    "Southern Oregon Trade Pact",
    "Community Forest Charter",
    "Cascadian Green Industry",
    "Rogue Valley Research Fund",
    "The Cascadian Connection",
  ],
  [
    "Manufacturing Recovery",
    "The Sonoran Water Budget",
    "Southwest Freight Accord",
    "City Water Cooperatives",
    "The Desert Workshop",
    "Arizona Research Exchange",
    "Sonoran Supply Network",
  ],
];
export const focusTrees: Focus[][] = localPrograms.map(
  ([industry, research, pact, local, signature, labs, network], i) => [
    {
      id: "start",
      title:
        i === 0
          ? "Restore Regional Institutions"
          : "Convene the Provisional Assembly",
      detail: "Establish a civil register and a functioning public budget.",
      months: 2,
      requires: [],
      column: 1,
      row: 0,
      effect: { approval: 6, stability: 6 },
    },
    {
      id: "industry",
      title: industry,
      detail: "Fund the region’s largest employers and reopen supply lines.",
      months: 3,
      requires: ["start"],
      column: 0,
      row: 1,
      effect: { capitalOutput: 5 + (i % 3), income: 4 },
    },
    {
      id: "research",
      title: research,
      detail:
        "Share facilities between public institutions and local employers.",
      months: 3,
      requires: ["start"],
      column: 2,
      row: 1,
      effect: { income: 5, stability: 5 },
    },
    {
      id: "pact",
      title: pact,
      detail: "Seek mutual recognition and shared commercial standards.",
      months: 4,
      requires: ["industry"],
      excludes: "local",
      column: 0,
      row: 2,
      effect: { relations: 15, income: 8 },
    },
    {
      id: "local",
      title: local,
      detail: "Keep the recovery under local control through civic trusts.",
      months: 4,
      requires: ["industry"],
      excludes: "pact",
      column: 1,
      row: 2,
      effect: { order: 10, approval: 9 },
    },
    {
      id: "labs",
      title: labs,
      detail: "Fund practical research on regional infrastructure.",
      months: 3,
      requires: ["research"],
      column: 2,
      row: 2,
      effect: { capitalOutput: 6, approval: 3 },
    },
    {
      id: "signature",
      title: signature,
      detail: "Commit national funds to the region’s signature industry.",
      months: 5,
      requires: ["industry"],
      column: 0,
      row: 3,
      effect: { income: 12, cash: 95 },
    },
    {
      id: "services",
      title: "Restore Public Services",
      detail: "Reopen clinics, libraries and county administrative offices.",
      months: 4,
      requires: ["start"],
      column: 1,
      row: 3,
      effect: { stability: 9, approval: 5, order: 6 },
    },
    {
      id: "network",
      title: network,
      detail:
        "Connect the capital’s recovery to research and public services across the region.",
      months: 7,
      requires: ["labs", "services"],
      column: 2,
      row: 4,
      effect: { income: 16, order: 8, capitalOutput: 4 },
    },
    {
      id: "culture",
      title: localCulture[i],
      detail:
        "Establish a permanent cultural exchange. Neighboring councils will also recognize your credentials (+8 reputation).",
      months: 6,
      requires: ["signature"],
      column: 0,
      row: 4,
      effect: { approval: 8, relations: 6 },
    },
    {
      id: "science",
      title: localScience[i],
      detail:
        "Turn regional research into a public utility. Meet two additional units of local resource demand each month.",
      months: 6,
      requires: ["network"],
      column: 1,
      row: 5,
      effect: { stability: 7, capitalOutput: 5 },
    },
  ],
);
export const describeEffect = (e: PolicyEffect) =>
  [
    ["Treasury", e.cash],
    ["Approval", e.approval],
    ["Stability", e.stability],
    ["Monthly income", e.income],
    ["Provincial order", e.order],
    ["Capital output", e.capitalOutput],
    ["Neighbor relations", e.relations],
  ]
    .filter(([, value]) => value)
    .map(
      ([label, value]) => label + " " + (Number(value) > 0 ? "+" : "") + value,
    )
    .join(" · ");
