import { feature, neighbors, mesh } from "topojson-client";
import { writeFileSync } from "node:fs";
import atlas from "us-atlas/counties-10m.json" with { type: "json" };
const selected = atlas.objects.counties.geometries
  .filter(
    (g) =>
      /^(06|32)/.test(g.id) ||
      [
        "41015",
        "41033",
        "41029",
        "41035",
        "41037",
        "04015",
        "04012",
        "04013",
        "04027",
        "04025",
      ].includes(g.id),
  )
  .sort((a, b) => a.id.localeCompare(b.id));
const links = neighbors(selected);
const edges = links.flatMap((l, i) =>
  l
    .filter((j) => j > i)
    .map((j) => ({
      a: selected[i].id,
      b: selected[j].id,
      shape: mesh(
        atlas,
        { type: "GeometryCollection", geometries: [selected[i], selected[j]] },
        (a, b) => a !== b,
      ),
    })),
);
const provinces = selected.map((g, i) => ({
  id: g.id,
  name: g.properties.name,
  links: links[i].map((j) => selected[j].id),
  shape: feature(atlas, g).geometry,
}));
const states = atlas.objects.states.geometries
  .filter((g) =>
    ["49", "04", "41", "16", "35", "08", "56", "53"].includes(g.id),
  )
  .map((g) => feature(atlas, g).geometry);
writeFileSync(
  "src/atlas.json",
  JSON.stringify({ provinces, states, edges }, (_, v) =>
    typeof v === "number" ? +v.toFixed(4) : v,
  ),
);
