import type { Story, Choice } from "./events";
import { profiles } from "./west";
type Scene = [string, string, string, string];
// Each opening has two distinct, exclusive continuations.
const openings: [Scene, Scene, Scene][] = [
  [
    [
      "The darkened bay",
      "San Francisco’s research network can sell designs across the West, but its servers are draining the grid. The last evening ferry arrives with two proposals.",
      "Power the public exchange",
      "Lease the spare computing time",
    ],
    [
      "Code by candlelight",
      "University engineers have written a low-power operating system. Their license committee awaits a verdict.",
      "Share it with the ports",
      "Endow the campus lab",
    ],
    [
      "The private wire",
      "The first commercial tenants ask to connect a neighborhood clinic to their private network.",
      "Extend the line",
      "Charge for guaranteed access",
    ],
  ],
  [
    [
      "The Farmers’ Congress",
      "Fresno’s grain silos are full. Without new water agreements the next planting is in doubt. Delegates pack the fairground before sunrise.",
      "Pool district water rights",
      "Guarantee export prices",
    ],
    [
      "The last lateral",
      "The smallest district lies beyond the canal’s last working gate. Its delegates are threatening to leave.",
      "Repair the gate together",
      "Give the district a local trust",
    ],
    [
      "Futures at dawn",
      "Buyers arrive with promises to pay in generators instead of currency.",
      "Accept equipment contracts",
      "Build a growers’ exchange",
    ],
  ],
  [
    [
      "A city on the night shift",
      "Los Angeles can build almost anything except a steady supply of food. Freight space is scarce and the studios are reopening.",
      "Reserve trucks for markets",
      "Sell priority to the studios",
    ],
    [
      "The produce line",
      "Empty sound stages have become indoor markets. A neighborhood association asks to manage them.",
      "Issue community leases",
      "Start a public market authority",
    ],
    [
      "Midnight premiere",
      "The new film’s credits take twelve minutes. Every district wants its own screening.",
      "Send a traveling cinema",
      "Restore the downtown theaters",
    ],
  ],
  [
    [
      "The silent harbor",
      "San Diego’s fishing fleet has returned, but foreign navigation subscriptions expired overnight. Two captains compete for the last working receiver.",
      "Publish a shared chart",
      "Open a commercial pilot service",
    ],
    [
      "The open channel",
      "Students are correcting the charts from shore. Other ports request copies.",
      "Exchange coastal surveys",
      "Charter a survey school",
    ],
    [
      "The pilot’s fee",
      "Small craft are waiting offshore while large freighters receive priority clearance.",
      "Set a common tariff",
      "Invest in a second pilot station",
    ],
  ],
  [
    [
      "Beyond the last repeater",
      "Redding has clean rivers and isolated towns. With data lines down, a volunteer radio club has become the only link to the coast.",
      "Fund the radio network",
      "Auction timber concessions",
    ],
    [
      "The midnight check-in",
      "A distant voice reads out the names of isolated households. The radio club asks for permanent status.",
      "Create a regional service",
      "Let the towns run it",
    ],
    [
      "Terms of the forest",
      "The winning bidder wants to replace a public trail with a timber road.",
      "Require public access",
      "Build a separate route",
    ],
  ],
  [
    [
      "A pass before snowfall",
      "Reno’s workshops have tools to spare. Fresh food is another matter. The pass committee has one open freight slot.",
      "Bring in seed and grain",
      "Export precision tools",
    ],
    [
      "Greenhouses in the snow",
      "Hot water from the machine shop can heat a greenhouse or a school.",
      "Heat both on a shared loop",
      "Open a growers’ institute",
    ],
    [
      "The return manifest",
      "The outgoing shipment brought back a stack of orders from unfamiliar towns.",
      "Standardize the contracts",
      "Back the independent shops",
    ],
  ],
  [
    [
      "Neon at noon",
      "Las Vegas produces more midday power than its customers can use. Its water reserves are falling. The hotels have a plan for both.",
      "Power a reclamation pilot",
      "Sell the surplus to resorts",
    ],
    [
      "The fountain vote",
      "Reclaimed water is flowing again. An old fountain and a community garden both want the first delivery.",
      "Dedicate it to gardens",
      "Revive the public square",
    ],
    [
      "One more night",
      "Workers ask the resort association to run its new shuttle beyond the Strip.",
      "Extend the night route",
      "Negotiate a housing fund",
    ],
  ],
  [
    [
      "Saws without teeth",
      "Medford’s rivers are running high, but the repair depot has run out of machine parts. Millworkers bring in crates of salvage.",
      "Start a repair collective",
      "Export water rights for tools",
    ],
    [
      "A workshop in every town",
      "The first apprentices can rebuild a worn bearing from a paper drawing.",
      "Publish the workshop manual",
      "Give journeymen a charter",
    ],
    [
      "The downstream clause",
      "A neighboring council wants minimum river flows written into the contract.",
      "Accept joint monitoring",
      "Endow local river wardens",
    ],
  ],
  [
    [
      "The heat budget",
      "Phoenix has eager manufacturers and a dwindling water allowance. Two design teams propose competing uses for the last public grant.",
      "Install closed-loop cooling",
      "Expand the fabrication district",
    ],
    [
      "Cooling the classroom",
      "A demonstration plant can serve nearby schools if the city extends its pipe network.",
      "Connect the schools",
      "Train municipal engineers",
    ],
    [
      "The second shift",
      "The first production run sold out. Workers ask for a voice in the next expansion.",
      "Offer seats on the board",
      "Finance a skills college",
    ],
  ],
];
function choice(
  label: string,
  policy: Choice["policy"],
  cash = 0,
  next?: string,
): Choice {
  const { order = 0, ...effects } = policy ?? {};
  return { label, cash, order, income: 0, policy: effects, next };
}
function scene([title, body]: Scene, a: Choice, b: Choice, weight = 0): Story {
  return { title, body, options: [a, b], regions: [], weight, cooldown: 36 };
}
export const openingTitles = openings.map(([intro]) => intro[0]);
const regional = openings.flatMap(([intro, publicPath, privatePath], i) => {
  const p = profiles[i];
  return [
    scene(
      intro,
      {
        ...choice(intro[2], { approval: 4 }, -35, publicPath[0]),
        supply: p.need,
      },
      {
        ...choice(intro[3], { income: 4, approval: -3 }, 40, privatePath[0]),
        supply: p.export,
      },
    ),
    scene(
      publicPath,
      choice(publicPath[2], { relations: 9, stability: 3 }, -55),
      choice(publicPath[3], { approval: 6, capitalOutput: 2 }, -35),
    ),
    scene(
      privatePath,
      choice(privatePath[2], { approval: 7, relations: 4 }, -65),
      choice(privatePath[3], { capitalOutput: 5, stability: 3 }, -90),
    ),
  ].map((e) => ({ ...e, faction: i }));
});
const careers: [Scene, Scene][] = [
  [
    [
      "A missing checksum",
      "A specialist traced a transit billing error to an abandoned server. Publishing the fix could expose years of underpayments.",
      "Publish the audit",
      "Quietly fix the ledger",
    ],
    [
      "The refund queue",
      "Passengers have brought paper receipts dating back years.",
      "Honor old tickets",
      "Fund a transit archive",
    ],
  ],
  [
    [
      "Seeds in an envelope",
      "A specialist finds an unlisted seed variety in a desk drawer. The handwriting on the envelope belongs to a retired grower.",
      "Start a field trial",
      "Preserve the sample",
    ],
    [
      "Rows of violet",
      "The new crop has an unexpected color and a following among chefs.",
      "License it to small farms",
      "Found a seed library",
    ],
  ],
  [
    [
      "A borrowed camera",
      "A member of staff has started recording oral histories during lunch breaks. A producer wants the tapes.",
      "Commission a documentary",
      "Keep the recordings local",
    ],
    [
      "The final cut",
      "A three-hour film about the night shift draws a standing ovation.",
      "Tour the districts",
      "Endow a film school",
    ],
  ],
  [
    [
      "The vanished buoy",
      "A harbor specialist has plotted a chain of missing buoys. They appear to be tied together in a marina art project.",
      "Sponsor the search",
      "Replace the buoys",
    ],
    [
      "A floating gallery",
      "The artists invite the port commission aboard their unlikely sculpture.",
      "Open a harbor festival",
      "Create an artists’ berth",
    ],
  ],
  [
    [
      "Something in the Redwoods",
      "A staff member returns with a recording of a low whistle beneath the canopy. It repeats at exactly seven-minute intervals.",
      "Investigate the sound",
      "Keep the grove quiet",
    ],
    [
      "The singing culvert",
      "The whistle comes from wind through a broken pipe. Visitors have already started gathering.",
      "Invite acoustic researchers",
      "Build a listening trail",
    ],
  ],
  [
    [
      "The crooked ruler",
      "A technician notices that every steel ruler in the depot is a fraction too short. The oldest one carries a defunct mine’s stamp.",
      "Trace the original standard",
      "Replace the batch",
    ],
    [
      "A measure of trust",
      "Workshops have arrived with their own master gauges. Each is slightly different.",
      "Host a standards congress",
      "Equip a public calibration lab",
    ],
  ],
  [
    [
      "The empty marquee",
      "A staff member has been using an idle marquee to post neighborhood announcements. Residents now queue to submit notices.",
      "Reserve a public hour",
      "Rent the display",
    ],
    [
      "Messages at dusk",
      "The first public broadcast includes six marriage proposals and an overdue library notice.",
      "Invite other cities",
      "Charter a civic newsroom",
    ],
  ],
  [
    [
      "The unmarked trail",
      "A specialist recognizes an old footpath on a hand-drawn watershed map. The route would connect two isolated communities.",
      "Send a survey party",
      "Preserve the old map",
    ],
    [
      "Bridges of cedar",
      "Volunteers have marked the places where a few planks could save hours of walking.",
      "Share bridge designs",
      "Set up a trail trust",
    ],
  ],
  [
    [
      "The coolest roof",
      "A staff member’s rooftop test finds a white tile that stays cool through a summer afternoon.",
      "Expand the demonstration",
      "Sell the design",
    ],
    [
      "A city in white",
      "The experiment has spread to schools. Residents ask for pigments that preserve the cooling effect.",
      "Pool research with neighbors",
      "Endow a materials workshop",
    ],
  ],
];
const personal = careers.flatMap(([a, b], i) =>
  [
    scene(
      a,
      { ...choice(a[2], { stability: 3 }, -40, b[0]), mentor: 12 },
      choice(a[3], { income: 2 }, i === 5 || i === 3 ? -30 : 15),
      5,
    ),
    scene(
      b,
      { ...choice(b[2], { relations: 8 }, -25), mentor: 16 },
      { ...choice(b[3], { capitalOutput: 4 }, -60), mentor: 8 },
    ),
  ].map((e) => ({ ...e, faction: i, personal: true })),
);
type Trigger =
  | "shortage"
  | "trade"
  | "expansion"
  | "unrest"
  | "conflict"
  | "research"
  | "late"
  | "building"
  | "veteran"
  | "election"
  | "any";
const debates: [Trigger, Scene, Scene][] = [
  [
    "shortage",
    [
      "The ration ledger",
      "The last delivery arrived short. Grocers propose a common register while neighborhood kitchens ask for immediate supplies.",
      "Issue equal ration books",
      "Stock the kitchens",
    ],
    [
      "The extra household",
      "The register missed families living above workshops. They have arrived with handwritten leases.",
      "Recognize informal addresses",
      "Build a housing registry",
    ],
  ],
  [
    "trade",
    [
      "The border clock",
      "A freight agreement says midnight, but each side uses a different dispatch clock. Six trains are waiting.",
      "Agree on railway time",
      "Pay the delay claims",
    ],
    [
      "A minute to spare",
      "Synchronized clocks make a new passenger connection possible.",
      "Open the interchange",
      "Build a timetable office",
    ],
  ],
  [
    "expansion",
    [
      "The boomtown ballot",
      "A growing suburb wants its own council. The capital would lose a reliable source of fees.",
      "Recognize the new town",
      "Retain the tax district",
    ],
    [
      "The first town hall",
      "The new council has met in a bowling alley for three months.",
      "Share a civic center",
      "Finance a town library",
    ],
  ],
  [
    "unrest",
    [
      "The square fills",
      "Residents in a low-order county have set up a public microphone outside the courthouse.",
      "Hear the petitions",
      "Send a relief payment",
    ],
    [
      "Minutes of the assembly",
      "The petitioners request a binding vote on public spending.",
      "Introduce a citizens’ budget",
      "Hire an independent auditor",
    ],
  ],
  [
    "conflict",
    [
      "Postcards from the border",
      "Separated families ask both governments to recognize a common postal route during the dispute.",
      "Open a mail corridor",
      "Support local shelters",
    ],
    [
      "Return to sender",
      "A mailbag contains petitions for a permanent settlement.",
      "Invite civic mediators",
      "Open a family records office",
    ],
  ],
  [
    "research",
    [
      "The midnight telescope",
      "An observatory has found a pattern in a decade of archived photographs. The team needs access to the university grid.",
      "Give the team grid time",
      "Auction observing hours",
    ],
    [
      "A second sunrise",
      "The pattern turns out to be a catalog of glints from old satellites. Navigation researchers want the observations.",
      "Release the catalog",
      "Fund a tracking laboratory",
    ],
  ],
  [
    "late",
    [
      "A flag with nine stars",
      "A cross-border association has drafted a reunification proposal. Every capital receives the same plain envelope.",
      "Attend the convention",
      "Reaffirm independence",
    ],
    [
      "The empty chair",
      "The convention cannot agree on a permanent capital. A small delegation suggests moving it every year.",
      "Back a rotating council",
      "Insist on local vetoes",
    ],
  ],
  [
    "building",
    [
      "The unfinished mural",
      "A construction crew uncovers a painted wall beneath a depot. Work pauses while the county identifies the artist.",
      "Conserve it in place",
      "Photograph the wall",
    ],
    [
      "An artist returns",
      "The original painter offers to finish the last panel with local students.",
      "Open a regional workshop",
      "Commission a public gallery",
    ],
  ],
  [
    "veteran",
    [
      "The veterans’ band",
      "Experienced formations want time off to restore their old brass instruments.",
      "Sponsor the rehearsals",
      "Sell concert tickets",
    ],
    [
      "The longest parade",
      "The band has been invited to three rival towns on the same afternoon.",
      "Organize a traveling concert",
      "Found a music academy",
    ],
  ],
  [
    "election",
    [
      "Ballots in the attic",
      "A school principal asks why the provisional charter requires ballots to be stored in a classroom.",
      "Rewrite the archive rules",
      "Lease warehouse space",
    ],
    [
      "The glass counting room",
      "Delegates want the next count held in a room with windows on every side.",
      "Invite outside observers",
      "Create a permanent election office",
    ],
  ],
  [
    "any",
    [
      "The ferry to nowhere",
      "A stranded ferry has become a floating neighborhood. Its residents ask for a postal code.",
      "Recognize the settlement",
      "Charge a mooring fee",
    ],
    [
      "An address on the water",
      "The new community wants the right to elect a harbor delegate.",
      "Give the harbor a seat",
      "Fund a floating clinic",
    ],
  ],
  [
    "any",
    [
      "The missing holiday",
      "A printer left an extra day off on all the official calendars. Several factories have already agreed to honor it.",
      "Declare a festival",
      "Recall the calendars",
    ],
    [
      "The longest weekend",
      "Market stalls fill the streets well beyond closing time. Organizers want a recurring date.",
      "Share the festival circuit",
      "Establish a festival trust",
    ],
  ],
  [
    "any",
    [
      "The mountain of glass",
      "Returnable bottles have piled up outside the capital. A cooperative has a plan for the colored shards.",
      "Back the cooperative",
      "Sell glass by the ton",
    ],
    [
      "Windows for everyone",
      "The first panes ripple in sunlight. Architects want them for public buildings.",
      "Offer them to county schools",
      "Expand the glassworks",
    ],
  ],
  [
    "any",
    [
      "Static on channel nine",
      "An unlicensed radio station reads the weather in verse. Farmers say its forecasts beat the government bulletin.",
      "Give it a frequency",
      "Collect a broadcast fee",
    ],
    [
      "Forecast at midnight",
      "The poet reveals a network of listeners with homemade instruments.",
      "Share the readings",
      "Create a weather service",
    ],
  ],
  [
    "any",
    [
      "The old courthouse",
      "The provisional charter expires in a stack of contradictory footnotes. Judges ask the legislature for clarity.",
      "Call a constitutional convention",
      "Extend the interim charter",
    ],
    [
      "Two drafts",
      "The delegates return with rival visions for county representation.",
      "Guarantee county seats",
      "Strengthen the central court",
    ],
  ],
  [
    "any",
    [
      "The long table",
      "A community supper has grown so large that its tables now cross the county line.",
      "Provide a traveling kitchen",
      "License the caterers",
    ],
    [
      "One recipe per county",
      "The kitchen crew has collected a book of recipes and stories from every stop.",
      "Exchange books with neighbors",
      "Build a culinary school",
    ],
  ],
];
// Each pair has its own alternative to the delayed branch, and a distinct second-stage settlement.
type Settlement = [
  number,
  NonNullable<Choice["policy"]>,
  NonNullable<Choice["policy"]>,
  number,
];
const settlements: Settlement[] = [
  [-45, { approval: 6, stability: 2 }, { approval: 7, order: 4 }, 0],
  [-25, { relations: 5, income: 3 }, { relations: 12, capitalOutput: 2 }, 4],
  [40, { approval: -4, income: 3 }, { order: 5, approval: 5 }, 3],
  [-65, { order: 12 }, { stability: 9, approval: 5 }, 4],
  [-50, { order: 6, approval: 3 }, { relations: 15, stability: 4 }, 4],
  [80, { approval: -2 }, { relations: 11, income: 2 }, 4],
  [0, { stability: 8, relations: -5 }, { relations: 14, approval: 3 }, 3],
  [20, { order: -2, capitalOutput: 2 }, { approval: 9 }, 3],
  [55, { approval: 2 }, { relations: 8, approval: 6 }, 0],
  [-20, { stability: 4 }, { relations: 6, stability: 7 }, 4],
  [45, { approval: -3 }, { approval: 7, stability: 4 }, 1],
  [-30, { income: 4, order: -3 }, { income: 3, relations: 8 }, 0],
  [65, { stability: -2 }, { approval: 6, order: 6 }, 3],
  [30, { income: 2 }, { relations: 9, stability: 4 }, 4],
  [0, { approval: -3, stability: 3 }, { approval: 7, order: 4 }, 4],
  [35, { income: 1 }, { relations: 7, approval: 6 }, 0],
];
const shared = debates.flatMap(([trigger, a, b], k) => {
  const [price, alternative, settlement, capacity] = settlements[k];
  return [
    {
      ...scene(
        a,
        choice(a[2], { approval: 4 }, -30, b[0]),
        choice(a[3], alternative, price),
        trigger === "any" ? 2 : 5,
      ),
      trigger,
      commander: trigger === "veteran",
    },
    {
      ...scene(b, choice(b[2], settlement, -45), {
        ...choice(b[3], { stability: 4 }, -80),
        supply: capacity,
      }),
      commander: trigger === "veteran",
    },
  ];
});
export const chronicles: Story[] = [
  ...regional,
  ...personal,
  ...shared,
  {
    ...scene(
      [
        "The pension exchange",
        "A retired official brings a box of service records. The new treasury has no rules for recognizing service across borders.",
        "",
        "",
      ],
      choice("Recognize service abroad", { relations: 9, approval: 3 }, -70),
      choice("Limit credits to residents", { stability: 4 }, -25),
      3,
    ),
    trigger: "election",
  },
];
export function eligible(
  t: string | undefined,
  s: import("./engine").Game["states"][number],
  turn: number,
  unrest: boolean,
  war: boolean,
) {
  switch (t as Trigger) {
    case "shortage":
      return s.cycle === "Recession";
    case "trade":
      return !!s.trade.length;
    case "expansion":
      return s.streak >= 3;
    case "unrest":
      return unrest;
    case "conflict":
      return war;
    case "research":
      return s.completed.includes("labs");
    case "late":
      return turn >= 48;
    case "building":
      return s.projects.some((p) => p.kind === "build");
    case "veteran":
      return s.army.some((u) => u.xp >= 12);
    case "election":
      return !!s.politics.lastElection;
    default:
      return true;
  }
}
