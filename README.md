# Fractured West 0.4 · A World in Motion

A single-player alternate-history strategy game beginning December 25, 2026. Nine fictional governments form after a fictional fracture of federal authority. WESTNET is their shared political atlas. Real county boundaries and documented pre-divergence biographies ground the scenario. Faction offices, parties, legislative seats, policy attributes and events belong to the simulation.

![WESTNET campaign setup and political map](docs/westnet.png)

## Launch

Use Node 22.12+ and npm (tested on Node 24). From the repository root run

```sh
npm ci
npm run dev
```

Open the Vite address printed in the terminal. For a production build run `npm run build` and serve `dist/` at the web root, or use `npm run preview` for local verification. The game runs in the browser. No account, API key, map service or backend is required.

## Explore the living map

Tap a settlement symbol or label, choose **Find city**, or open **Settlements** in a county. The settlement report follows its ownership, population, prosperity, local projects, institutions and posted personnel. The county button returns to management. Zoom to 1.55× for the regional transport network and 4.5× for local districts. The locator reaches all 200 places even when the map hides overlapping labels.

The moon toggles night lighting independently of campaign time. **Display & sound** controls motion, quality and the master mute, with independent levels for music, ambience and cues. Sound starts muted and needs a user gesture. Preferences persist on this browser separately from the campaign.

[Strategic map](docs/atlas/strategic.webp) · [Regional map](docs/atlas/regional.webp) · [City inspection](docs/atlas/city.webp) · [Night view](docs/atlas/night.webp) · [Illustrated bulletin](docs/atlas/illustrated.webp) · [Portrait tablet](docs/atlas/portrait.webp)

In an Observer campaign using seed 2026, Hanford grew from 136,800 to 182,400 simulated residents over 288 months. Its development rose from level 2 to 8 and its county changed hands. Compare [December 2026](docs/atlas/hanford-2026.webp) and [December 2050](docs/atlas/hanford-2050.webp).

## First campaign

1. Choose a flag and press **Begin Campaign**. Resolve your regional opening bulletin. Your first choice sets up a different follow-up three months later. Use the numeric seed to vary the initial statistics and random stream. Identical seeds and decision sequences reproduce the same campaign on this version.
2. Choose **Manage** in Government or tap a county. Drag to pan, pinch or scroll to zoom, and tap the minus button on a window to collapse it. Gold stars are clickable capitals. Terrain mode hides the political tint.
3. Check Economy for declining reserves. Secure a trading partner or queue a production building. Each county can build and recruit simultaneously. Formation cards in Military show their location, upkeep, commander and service record. Check Economy for upkeep and Personnel for reassignment. Order affects tax receipts. Civic halls, units and relief help prevent unrest.
4. **End Turn** advances one month. Answer the first congressional bulletin. Sending a delegate unlocks a follow-up three months later. History lists decisions. The Western Herald archives monthly issues, including local developments and the decisions of other governments.
5. Open **National Focus**, select a program and choose **Begin focus**. One program runs at a time. Completed prerequisites unlock later programs and some paths are exclusive. The Government report shows approval, stability, neighbors, legislature and the next election.
6. Envoys improve relations. A trade agreement protects both partners' territory and pays each $14 monthly for two years. To contest an unprotected county, station units or a commander next door. Attack plus a roll of 0–6 must exceed defense plus 0–4. The owner changes on success, while the county keeps its industry, regional identity and recruitment options.
7. Use the disk button to save manually. Restore from the system menu or launch screen in the same browser and origin. Versions 0.3 and 0.4 share a manual save slot. When loading a v0.3 campaign, WESTNET creates a first survey at the saved date and starts recording growth from that point. Saving again writes the extended campaign into the same slot. Versions 0.1 and 0.2 retain their separate slots.
8. Choose a long-term goal under **Campaign** from month 24. From month 48, earn one point per qualifying month and lose two per missed month, down to zero. Twelve points secures a victory. The game continues after the result.

For a hands-off campaign select **Observer Mode**, then press Play or choose a speed up to 8×. Opening a report pauses simulation. Select other governments from the report dropdown. All nine governments respond to their own events.

## Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium   # omit if /usr/bin/chromium exists
npm run e2e
```

Vitest replays 120-month observer and player campaigns across seeds 17, 23 and 2026 and checks finite values, ownership, trade symmetry, capital security, character assignments and province bounds every month. Other tests cover costs, branching decisions, pact expiry, focus prerequisites and exclusion, elections, retirement and replay across serialization. Playwright starts Vite on port 5174 and tests desktop (1440×900) and touch-enabled tablet landscape (1024×768) and portrait (768×1024) in Chromium. The settlement suite checks every coordinate against the county geometry, exercises emergencies, checks local artwork, and advances through December 2050. The browser suite samples canvas redraws and exercises the mixer and v0.3 migration. Screenshots are stored under test-results. A 1.2-second regional rendering sample on the cloud machine recorded 20 desktop and 17 landscape tablet canvas redraws at medium quality. These measurements cover headless Chromium with two test workers. Physical iPad Safari still needs device testing.

## Design

- `src/engine.ts` owns serializable game state and monthly settlement, order, characters, construction, trade and abstract contests. It has no React or browser dependency. A 32-bit seeded generator drives decisions. The injectable Agent callback defaults to the local rule-based government. Future external agents can prepare decisions outside the simulation and submit validated actions through an adapter.
- `src/data.ts` contains faction profiles, provincial assignments, regional buildings, unit classes and specialist pools. `src/events.ts` and `src/chronicles.ts` define 100 stories, weights, eligibility, cooldowns and choices. Temporary income effects last 12 months. Some modern event branches also change permanent policy income, diplomacy and approval. Follow-ups enter a delayed queue.
- `src/history.ts` holds historical biographies and portrait references. `src/politics.ts` holds fictional charter and character types, `src/focus.ts` defines 99 programs, and `src/calendar.ts` handles the date and birthdays in UTC.
- `src/store.ts` connects the engine to Zustand, window state and localStorage. `src/main.tsx`, `src/art.tsx` and `src/west.css` implement the WESTNET interface, original insignia and bridge illustration. Lucide supplies interface icons.
- `src/Map.tsx` projects geometry through D3 into interactive SVG. Shared edges are redrawn according to current owners. County adjacency comes from the topology, independent of the visual projection.

- `src/west.ts` models resource flows, formation ratings, agreements and victory conditions. The engine appends typed dispatches with the simulation month, subject, category and optional person, location and partner IDs to `Game.news`. The Herald in `src/Reports.tsx` reads this archive. The map uses monthly records to show short-lived emergencies and achievements.

- `src/world.ts` initializes survey populations from 72% of county residents, weighted by settlement type and size. Prosperity follows local order, industry, economic cycles, emergencies and trade. Towns share a ceiling of 96% of their county population, leaving room for rural residents. Each town keeps its first survey and up to 59 further annual records. Existing county accounting governs tax revenue and construction. In August, water shortages or low public order can trigger a two-month mountain fire. Quakes, drought and severe winters last two or three months according to the response.
- `src/Motion.tsx` uses the same D3 camera as SVG hit targets. It projects and culls symbols, suppresses overlapping labels, caches sprites and text and draws an independent Canvas layer. `src/miniature.ts` builds the isometric districts from stable per-place seeds. The animation clock never advances a campaign or consumes simulation randomness. Low, medium and high target 10, 20 and 30 redraws per second, subject to device speed. Low omits clouds and surrounding parcels. Reduced motion stops animated rendering. Hidden tabs suspend animation and automatic turns.
- `src/presentation.ts` synthesizes the original ambient score, filtered environmental noise and interface cues using Web Audio. The mixer follows tab visibility. No audio download is required.

## Balance and campaign rules

In twelve baseline v0.2 runs, one player went 24 months between decisions. Every observer faction finished with over $22,000. In v0.3, due follow-ups and elections have priority. The scheduler draws eligible stories by month three and can repeat the least recent general-interest story when all remaining candidates are cooling down.

In a separate pacing check, each of the nine factions ran as the player for 120 months with seed 2026. The script selected responses by turn and faction parity, skipped other player actions and restored a JSON save at month 60. Each faction saw 54–60 decisions, with a maximum gap of three months. These runs measure decision frequency. They leave the appeal of a 30–60 minute play session for human playtesting.

- Provinces supply a regional average, so larger factions still need trading partners. Industry adds local exports. A dedicated facility adds two units per month. Stocks cap at 36. An unmet need reduces taxes by 38% and hurts order and readiness. A 12% monthly charge on cash above $300 represents carrying costs. It encourages early investment and limits late surpluses.
- A $65 formation arrives in two months. Buildings take two months with four industrial goods or four months without them. Construction in a lost province is canceled and refunded. Completed institutions stay with the territory. Defeated formations regroup in the capital. Reassigning within controlled territory costs $25 and 35 readiness.
- Trade moves three units of each partner’s export per month. Conferences build trust, alliances extend border protection, and political unions share production and revenue. Negotiations resolve immediately. Counteroffers quote the compensation needed to overcome a score deficit. Peace suspends contests for a year.
- The commercial charter expands exports while the local charter covers a domestic dependency. Cultural and scientific branches provide reputation and supply bonuses. Governments can pursue an industrial, civic or diplomatic victory. A goal costs $300 and eight technology. Switching goals resets progress.

## Geography and credits

The 85 provinces cover all 58 California counties, all 17 Nevada county equivalents including Carson City, Curry, Josephine, Jackson, Klamath and Lake in Oregon, and Mohave, La Paz, Maricopa, Yavapai and Yuma in Arizona. Surrounding land is contextual. The display uses a locally scaled equirectangular projection. Distances and city markers are approximate.

- Settlement names and coordinates come from Kelvin S. do Prado’s [U.S. Cities Database](https://github.com/kelvins/US-Cities-Database), distributed under the [MIT license](public/cities-LICENSE.txt). To regenerate the bundled subset, download [us_cities.csv](https://raw.githubusercontent.com/kelvins/US-Cities-Database/main/csv/us_cities.csv) and run `python3 tools/places.py /path/to/us_cities.csv`. The script uses `tools/places.txt` and assigns points by polygon containment. Coordinates represent approximate localities. Population, architectural styles, industries, districts, transport corridors and economic figures are fictional. Flagstaff lies outside the playable counties in Coconino County.
- The original generated illustrations in `public/field-art/` include 16 editorial scenes, 12 fictional staff portraits and nine unit cards. The registry in `src/fieldArt.ts` matches key events by title and uses themed fallback illustrations for other stories. These images depict fictional campaign scenes. See the separate source record for historical figures below.
- [US Census Bureau cartographic boundaries](https://www.census.gov/geographies/mapping-files/time-series/geo/carto-boundary-file.html), 2017 edition, via [us-atlas 3.0.1](https://github.com/topojson/us-atlas) counties-10m. Michael Bostock's ISC notice is in public/us-atlas-LICENSE.txt. Run `node tools/counties.mjs` to regenerate src/atlas.json.
- Relief and ocean shading derive from shadedrelief.jpg and etopo1.jpg distributed in [Matplotlib basemap-data 2.0.0](https://pypi.org/project/basemap-data/2.0.0/). See public/relief-notice.txt and the bundled license files. For optional regeneration, extract both JPEGs from that wheel into /tmp and run `python tools/relief.py` with Pillow, NumPy and SciPy. The script crops, tones, textures and recombines the rasters. Both WebPs are already bundled.

## The 2026 scenario

Founding leaders are assigned by regional ties. Northern Coalition leadership, for example, comes from the North Coast territory while its fictional capital remains Redding. Founding executives serve under a twelve-month provisional charter. Elections then recur every 24 months. At the first election, the historical executive hands office to a fictional successor. Approval affects seat totals, while decisions and development shape both approval and stability. Specialists retire at 68 and successors fill their posts. Humans and AI use the same focus effects, calendar, political transitions and event engine.

See [historical sources and image credits](docs/sources.md) for the nine biographies, the portrait source for each figure and the distinction between documented offices and the scenario.

## Limits and roadmap

Capitals stay sovereign. Political unions share benefits while the members keep separate administrations. Alliances protect borders without automatic intervention. AI governments negotiate with each other and react to player proposals. Conferences are bilateral. Elections model seats and succession without individual constituencies.

The 100 events share a set of consequence types. Some follow-ups use common economic or political effects. Personal stories feature the senior specialist or most experienced formation. Relationships currently model colleagues, mentorship and shared postings. Fictional staff art is shared by role and six existing fictional successor portraits recur. Additional bespoke art for individual story branches and personal portraits remains future work. History retains 800 entries, while the Herald grows with the campaign and browser storage limits apply. Faction labels remain near starting homelands.

Road, train and shipping movements illustrate local activity along schematic routes. Institutions, projects, postings and incidents are county-wide. The map assigns the construction crane to the county hub. The city report shows a procedural skyline and shares county management controls. Large zoom factors soften the terrain raster. On-device frame rates, audio balance and Safari touch behavior need physical testing.

Further work includes device testing on Safari, longer human play sessions for pacing, richer character relationships, additional portraits, multiparty negotiations and exportable saves.
