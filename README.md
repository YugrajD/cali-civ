# Fractured West 0.1

A single-player strategy sandbox in a fictional January 2000. Nine governments compete for influence after federal authority dissolves. WESTNET is their shared political atlas. The borders between counties are real. The governments, statistics, people, specialties and conflict rules are invented for entertainment.

![WESTNET campaign setup and political map](docs/westnet.png)

## Launch

Use Node 22.12+ and npm (tested on Node 24). From the repository root run

```sh
npm ci
npm run dev
```

Open the Vite address printed in the terminal. For a production build run `npm run build` and serve `dist/` at the web root, or use `npm run preview` for local verification. The game runs in the browser. No account, API key, map service or backend is required.

## First campaign

1. Choose a flag and press **Begin Campaign**. Use the numeric seed to vary the initial statistics and random stream. Identical seeds and decision sequences reproduce the same campaign on this version.
2. Choose **Manage** in Government or tap a county. Drag to pan, pinch or scroll to zoom, and tap the minus button on a window to collapse it. Gold stars are clickable capitals. Terrain mode hides the political tint.
3. Upgrade the regional industry, recruit a unit and hire a specialist. Check Economy for upkeep and Personnel for reassignment. Order affects tax receipts. Civic halls, units and relief help prevent unrest.
4. **End Turn** advances one month. Answer the first congressional bulletin. Sending a delegate unlocks a follow-up three months later. History shows domestic or international news, newest first.
5. Envoys improve relations. A trade agreement protects both partners' territory and pays each $14 monthly for two years. To contest an unprotected county, station units or a commander next door. Attack plus a roll of 0–6 must exceed defense plus 0–4. The owner changes on success, while the county keeps its industry, regional identity and recruitment options.
6. Use the disk button to save manually. Restore from the system menu or launch screen in the same browser and origin. Saving again replaces the single slot.

For a hands-off campaign select **Observer Mode**, then press Play or choose a speed up to 8×. Opening a report pauses simulation. Select other governments from the report dropdown. All nine governments respond to their own events.

## Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium   # omit if /usr/bin/chromium exists
npm run e2e
```

Vitest runs two matching 120-month observer simulations and checks finite values, ownership, trade symmetry, capital security, character assignments and province bounds every month. Other tests cover costs, decisions, pact expiry and replay across serialization. Playwright starts Vite on port 5174 and tests desktop (1440×900) and touch-enabled tablet landscape (1024×768) in Chromium. Screenshots are stored under test-results. This is viewport emulation. Physical iPad Safari still needs device testing.

## Design

- `src/engine.ts` owns serializable game state and monthly settlement, order, characters, construction, trade and abstract contests. It has no React or browser dependency. A 32-bit seeded generator drives decisions. The injectable Agent callback defaults to the local rule-based government. Future external agents can prepare decisions outside the simulation and submit validated actions through an adapter.
- `src/data.ts` contains faction profiles, leaders, provincial assignments, regional buildings, unit classes and specialist pools. `src/events.ts` defines 15 stories, weights, eligibility, cooldowns and choices. Income effects last 12 months. Follow-ups enter a delayed queue.
- `src/store.ts` connects the engine to Zustand, window state and localStorage. `src/main.tsx`, `src/art.tsx` and `src/west.css` implement the WESTNET interface, original insignia and bridge illustration. Lucide supplies interface icons.
- `src/Map.tsx` projects geometry through D3 into interactive SVG. Shared edges are redrawn according to current owners. County adjacency comes from the topology, independent of the visual projection.

## Geography and credits

The 85 provinces cover all 58 California counties, all 17 Nevada county equivalents including Carson City, Curry, Josephine, Jackson, Klamath and Lake in Oregon, and Mohave, La Paz, Maricopa, Yavapai and Yuma in Arizona. Surrounding land is contextual. The display uses a locally scaled equirectangular projection. Distances and city markers are approximate.

- [US Census Bureau cartographic boundaries](https://www.census.gov/geographies/mapping-files/time-series/geo/carto-boundary-file.html), 2017 edition, via [us-atlas 3.0.1](https://github.com/topojson/us-atlas) counties-10m. Michael Bostock's ISC notice is in public/us-atlas-LICENSE.txt. Run `node tools/counties.mjs` to regenerate src/atlas.json.
- Relief and ocean shading derive from shadedrelief.jpg and etopo1.jpg distributed in [Matplotlib basemap-data 2.0.0](https://pypi.org/project/basemap-data/2.0.0/). See public/relief-notice.txt and the bundled license files. For optional regeneration, extract both JPEGs from that wheel into /tmp and run `python tools/relief.py` with Pillow, NumPy and SciPy. The script crops, tones, textures and recombines the rasters. Both WebPs are already bundled.

## Limits and roadmap

This release is open-ended. Capitals stay sovereign, units are provincial counters, and diplomacy is limited to envoys and trade. Displaced specialists may temporarily exceed the capital's three regular posts. Map labels are anchored near starting homelands. Check province colors and dossiers for current ownership. History retains 800 entries. The economy is tuned for early development and can accumulate large late-game surpluses. Save compatibility across versions is not guaranteed.

Next priorities are tablet hardware testing, long-term economic balance, scenario objectives, dynamic label placement, more character interactions and multiple exportable save slots. Later work could add treaty types and an optional agent adapter while preserving local play.
