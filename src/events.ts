export interface Choice {
  label: string;
  cash: number;
  order: number;
  income: number;
  next?: string;
}
export interface Story {
  title: string;
  body: string;
  regions: number[];
  weight: number;
  cooldown: number;
  options: Choice[];
  winter?: boolean;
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
    "A forgotten fabrication line hums to life beneath the bay. One terminal prints a question nobody typed.",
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
    "An amber cursor blinks in a sealed room. The machine claims it can balance every ledger in the West.",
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
    option("Ratify the compact", -65, 7, 15),
    option("Keep local currency", 70, 3, 0),
    0,
  ),
];
