import { chronicles } from "./chronicles";
import type { PolicyEffect } from "./focus";

export interface Choice {
  label: string;
  cash: number;
  order: number;
  income: number;
  next?: string;
  policy?: PolicyEffect;
  newParty?: string;
  supply?: number;
  mentor?: number;
}
export interface Story {
  title: string;
  body: string;
  regions: number[];
  weight: number;
  cooldown: number;
  options: Choice[];
  winter?: boolean;
  faction?: number;
  personal?: boolean;
  commander?: boolean;
  trigger?: string;
}
function option(
  label: string,
  cash: number,
  order: number,
  income: number,
  next?: string,
): Choice {
  return { label, cash, order, income, next };
}
function story(
  title: string,
  body: string,
  regions: number[],
  a: Choice,
  b: Choice,
  weight = 3,
  cooldown = 18,
): Story {
  return { title, body, regions, options: [a, b], weight, cooldown };
}
export const events: Story[] = [
  {
    ...story(
      "The Long Winter",
      "Passes are closing faster than the plows can clear them. The mountain towns are calling for fuel.",
      [4, 5, 7],
      option("Open reserves", -70, 8, 0),
      option("Auction fuel", 42, -6, -3),
    ),
    winter: true,
  },
  story(
    "The Second Gold Rush",
    "A creek bed gleams in the morning light. By noon, tents line the banks.",
    [5, 4],
    option("License prospectors", 60, -3, 3),
    option("Establish a public mine", -80, 3, 14),
  ),
  story(
    "The Golden Harvest",
    "Grain towers overflow. The rail unions want a share of this extraordinary yield.",
    [1],
    option("Share the surplus", 25, 8, 0),
    option("Export it all", 100, -4, 5),
  ),
  story(
    "The Desert Renaissance",
    "Night markets bloom under miles of solar glass. Their founders seek a civic charter.",
    [6, 8],
    option("Grant autonomy", -30, 7, 5),
    option("Tax the stalls", 70, -4, 3),
  ),
  story(
    "The Silicon Miracle",
    "A Bay Area university consortium restarts a pilot chip line. Researchers ask the cabinet how to share the breakthrough.",
    [0],
    option("Connect the terminal", -60, 1, 10, "The Silicon Oracle"),
    option("Sell chips", 85, -3, 2),
  ),
  story(
    "The Last Library",
    "Archivists have found a climate-controlled vault of books. A collector arrives with cash.",
    [],
    option("Open reading rooms", -45, 7, 3),
    option("Take the offer", 90, -5, 0),
  ),
  story(
    "The Genius of Reno",
    "A young engineer proposes a new tunnel through the mountains. The city council is split.",
    [5],
    option("Finance the tunnel", -100, 2, 18),
    option("Exhibit the plans", 20, 4, 0),
  ),
  story(
    "The Merchant Prince of Vegas",
    "A caravan magnate offers to rebuild the old exchange in return for a monopoly.",
    [6],
    option("Sign the deal", 90, -7, 8),
    option("Form a cooperative", -50, 6, 5),
  ),
  story(
    "The Hundred-Year Drought",
    "A white ring marks the old waterline. Farmers and city councils want a decision before dawn.",
    [1, 2, 3, 6, 8],
    option("Import water", -85, 5, 0),
    option("Impose quotas", 0, -5, -5),
  ),
  story(
    "The Great Quake",
    "The seismograph needle snaps. Within minutes the radio fills with voices asking for help.",
    [0, 2, 3, 4],
    option("Rebuild immediately", -110, 4, 4),
    option("Rely on volunteers", 0, -6, -6),
    2,
    32,
  ),
  story(
    "The Last In-N-Out",
    "A neon arrow glows again beside the old highway. The queue stretches into the next county.",
    [],
    option("Protect the landmark", -20, 9, 1),
    option("License franchises", 45, -1, 6),
  ),
  story(
    "Bigfoot Sightings",
    "Rangers return with a single enormous plaster footprint. Reporters are already on the road.",
    [4, 7],
    option("Protect the forest", -30, 6, 1),
    option("Sell trail permits", 35, -2, 6),
  ),
  story(
    "The Silicon Oracle",
    "The consortium presents a prototype that can simulate electricity demand. Public utilities and manufacturers are both asking for access.",
    [],
    option("Publish its methods", -30, 6, 7),
    option("Privatize access", 65, -6, 11),
    0,
  ),
  story(
    "The Sacramento Congress",
    "Under a patched capitol dome, delegates debate a common charter. A vacant chair bears your seal.",
    [],
    option("Send a delegation", -35, 4, 2, "The Western Question"),
    option("Boycott the talks", 35, -2, 0),
    5,
    24,
  ),
  story(
    "The Western Question",
    "Your delegates return with a draft compact. The fate of a common western currency rests on your vote.",
    [],
    {
      ...option("Ratify the compact", -65, 7, 15),
      policy: { relations: 10, income: 3 },
    },
    option("Keep local currency", 70, 3, 0),
    0,
  ),

  story(
    "The First Mandate",
    "The legislature has certified the vote. The new executive must decide how to turn the result into a working government.",
    [],
    {
      ...option("Form a broad cabinet", -30, 3, 0),
      policy: { stability: 8, relations: 5 },
    },
    {
      ...option("Back the largest caucus", 0, 0, 0, "A New Opposition"),
      policy: { approval: 4, stability: -5 },
    },
    0,
  ),
  story(
    "A New Opposition",
    "Regional caucuses demand committee seats and time on the legislative floor. A new party could emerge from their coalition.",
    [],
    { ...option("Share committee power", -25, 2, 0), policy: { stability: 6 } },
    {
      ...option("Recognize the Regional Forum", 20, -2, 0),
      newParty: "Regional Forum",
      policy: { income: 2, approval: -4 },
    },
    0,
  ),
  story(
    "The Colorado Water Table",
    "Reservoir monitors report another sharp decline. Municipal water authorities offer to share live flow data across the new borders.",
    [1, 3, 6, 8],
    {
      ...option(
        "Negotiate a shared baseline",
        -35,
        3,
        0,
        "The Reservoir Protocol",
      ),
      policy: { relations: 6 },
    },
    {
      ...option("Fund local recycling", -70, 0, 0),
      policy: { capitalOutput: 4, income: 2 },
    },
    4,
    30,
  ),
  story(
    "The Reservoir Protocol",
    "A draft agreement would connect gauges, share drought thresholds and coordinate conservation rebates.",
    [],
    {
      ...option("Ratify shared rules", -40, 3, 0),
      policy: { relations: 12, stability: 5, income: 4 },
    },
    {
      ...option("Keep a local standard", 0, 0, 0),
      policy: { approval: 4, relations: -4 },
    },
    0,
  ),
  story(
    "Mutual Recognition",
    "Freight waits at the border while two governments dispute electronic manifests and professional credentials.",
    [],
    {
      ...option("Adopt common permits", -35, 0, 0, "The Interstate Exchange"),
      policy: { relations: 8 },
    },
    {
      ...option("Build a domestic clearinghouse", -55, 1, 0),
      policy: { capitalOutput: 3 },
    },
    3,
    28,
  ),
  story(
    "The Interstate Exchange",
    "Port commissions and trade associations submit a proposal for an interstate settlement network.",
    [],
    {
      ...option("Join the clearing network", -45, 0, 0),
      policy: { income: 7, relations: 9 },
    },
    {
      ...option("Negotiate bilateral terms", 0, 3, 0),
      policy: { approval: 4, income: 2 },
    },
    0,
  ),
  story(
    "The West on Air",
    "Local broadcasters, independent filmmakers and public libraries form a network to exchange news and recover regional archives.",
    [0, 2, 3, 4, 7],
    {
      ...option("Endow the archives", -50, 4, 0),
      policy: { approval: 6, stability: 3 },
    },
    {
      ...option("License a commercial network", 45, 0, 0),
      policy: { income: 3 },
    },
    3,
    24,
  ),
  ...chronicles,
];
