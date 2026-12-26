import { useEffect, useRef } from "react";
import type { Game } from "./engine";
import {
  places,
  cityFor,
  activeIncidents,
  townStats,
  seasonOf,
  type Place,
} from "./world";
import {
  districtImage,
  fringe,
  effects,
  panorama,
  polygon,
  type Snapshot,
} from "./miniature";
import { usePresentation } from "./presentation";

type Point = [number, number];
type Pen = CanvasRenderingContext2D;
type View = {
  x: number;
  y: number;
  k: number;
  zoom: number;
  w: number;
  h: number;
  selected: string;
};
const project = (p: Place, v: View): Point => [
  v.x + (p.lon + 118) * 80 * v.k,
  v.y + (38 - p.lat) * 100 * v.k,
];
export const detail = (z: number) =>
  z < 1.55 ? "Strategic" : z < 4.5 ? "Regional" : "Local";
export function visiblePlaces(v: View) {
  const list = places
    .filter(
      (p) =>
        p.id === v.selected ||
        ((v.zoom >= 1.55 ||
          p.priority === 4 ||
          ["Sacramento", "Bakersfield", "Elko", "Eureka", "Yuma"].includes(
            p.name,
          )) &&
          p.priority >= (v.zoom < 1.55 ? 3 : v.zoom < 2.4 ? 2 : 1)),
    )
    .sort(
      (a, b) =>
        Number(b.id === v.selected) - Number(a.id === v.selected) ||
        b.priority - a.priority,
    );
  const drawn: {
    p: Place;
    x: number;
    y: number;
    size: number;
    label: boolean;
    left: boolean;
  }[] = [];
  const boxes: number[][] = [];
  for (const p of list) {
    const [x, y] = project(p, v);
    if (x < -60 || x > v.w + 60 || y < -45 || y > v.h + 85) continue;
    const selected = p.id === v.selected,
      cap = p.priority === 4;
    const size =
      (v.zoom < 1.55
        ? cap
          ? 26
          : 12
        : v.zoom < 4.5
          ? 18 + p.priority * 6
          : Math.min(146, v.zoom * 9 + p.priority * 7)) * (selected ? 1.35 : 1);
    if (
      !cap &&
      !selected &&
      drawn.some(
        (q) =>
          Math.hypot(q.x - x, q.y - y) < Math.max(16, (size + q.size) * 0.38),
      )
    )
      continue;
    let left = p.lon < -120 || x > v.w - 115 || p.name === "Los Angeles";
    const labelWidth = p.name.length * (cap ? 8.6 : 7.2) + 7;
    const placeLabel = (l: boolean) => {
      const start =
        x + (l ? -labelWidth - 1 : 1) + (l ? -1 : 1) * Math.max(9, size * 0.48);
      const end = start + labelWidth;
      if (
        boxes.some(
          ([a, b, c, d]) => start < c && end > a && y + 9 > b && y - 9 < d,
        )
      )
        return false;
      boxes.push([start, y - 9, end, y + 9]);
      return true;
    };
    let label = placeLabel(left);
    if (!label) {
      left = !left;
      label = placeLabel(left);
    }
    if (!label && !cap && v.zoom < 2.4) continue;
    if (
      !cap &&
      v.zoom < 4.5 &&
      boxes.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)
    )
      continue;
    boxes.push([x - size / 2, y - size * 0.56, x + size / 2, y + size * 0.27]);
    drawn.push({ p, x, y, size, label: label || cap || selected, left });
  }
  return drawn;
}
export function snapshot(
  g: Game,
  p: Place,
  night: boolean,
  incidents = activeIncidents(g),
): Snapshot {
  const county = g.land[p.county],
    state = g.states[county.owner],
    stats = townStats(g, p);
  return {
    ...stats,
    night,
    season: seasonOf(g.turn),
    incident: incidents.get(p.county),
    building:
      stats.hub &&
      state.projects.some((q) => q.kind === "build" && q.at === p.county),
    turbine: p.kind === "desert" || county.levels[5] > 0,
    industry: p.kind === "works" || county.levels[6] > 0,
  };
}

// Schematic corridors use actual town anchors. Maritime points are offshore.
const routes = [
  [
    "rail",
    "Redding|Chico|Marysville|Sacramento|Davis|Martinez|Richmond|Oakland|San Jose",
  ],
  [
    "freight",
    "Stockton|Modesto|Merced|Fresno|Hanford|Bakersfield|Tehachapi|Mojave|Barstow|Needles",
  ],
  ["rail", "Los Angeles|Anaheim|Irvine|Oceanside|San Diego"],
  [
    "freight",
    "Reno|Fernley|Lovelock|Winnemucca|Battle Mountain|Elko|West Wendover",
  ],
  [
    "road",
    "Grants Pass|Medford|Ashland|Yreka|Mount Shasta|Redding|Red Bluff|Corning|Willows|Woodland|Sacramento|Stockton|Manteca|Modesto|Turlock|Merced|Fresno|Visalia|Tulare|Delano|Bakersfield|Santa Clarita|Los Angeles|Long Beach",
  ],
  [
    "road",
    "Sacramento|Auburn|Truckee|Reno|Carson City|South Lake Tahoe|Placerville|Sacramento",
  ],
  [
    "road",
    "Santa Rosa|Petaluma|San Rafael|San Francisco|San Mateo|Redwood City|San Jose|Gilroy|Salinas|King City|Paso Robles|San Luis Obispo|Santa Maria|Santa Barbara|Ventura|Oxnard|Los Angeles",
  ],
  [
    "road",
    "Los Angeles|Pomona|San Bernardino|Victorville|Barstow|Las Vegas|Mesquite",
  ],
  ["road", "San Diego|El Centro|Yuma|Buckeye|Phoenix|Tempe|Mesa"],
  ["road", "Riverside|Palm Springs|Indio|Blythe|Quartzsite|Buckeye"],
  ["road", "Las Vegas|Henderson|Kingman|Seligman|Prescott|Phoenix"],
  ["road", "Reno|Fallon|Hawthorne|Tonopah|Goldfield|Beatty|Las Vegas"],
  ["road", "Crescent City|Arcata|Eureka|Ukiah|Cloverdale|Santa Rosa"],
  [
    "road",
    "Salinas|Monterey|Santa Cruz|San Jose|Fremont|Oakland|Berkeley|Richmond|Vallejo|Napa",
  ],
].map(([type, names]) => ({
  type,
  stops: names
    .split("|")
    .map((n) =>
      places.find(
        (p) => p.name === n && (n !== "Phoenix" || p.county === "04013"),
      )!,
    ),
}));
const ocean = [
  [-125.1, 42.8],
  [-125, 40],
  [-124.2, 38.7],
  [-123, 37.5],
  [-122.65, 36.6],
  [-121.5, 34.2],
  [-119.5, 33.1],
  [-118, 32.45],
  [-117.5, 32.1],
];
function traffic(c: Pen, v: View, g: Game, night: boolean) {
  const network = routes.map(({ type, stops }) => ({
    type,
    points: stops.map((p) => project(p, v)),
    stops,
  }));
  network.push({
    type: "sea",
    points: ocean.map(([lon, lat]) => [
      v.x + (lon + 118) * 80 * v.k,
      v.y + (38 - lat) * 100 * v.k,
    ]),
    stops: [],
  });
  const segments = network.flatMap(({ type, points, stops }, index) => {
    const sea = type === "sea",
      rail = type === "rail" || type === "freight";
    if (!sea && v.zoom < 1.55 && index !== 4 && index !== 1) return [];
    return points.slice(1).flatMap(([x2, y2], i) => {
      const [x, y] = points[i],
        dx = x2 - x,
        dy = y2 - y;
      if (
        Math.max(x, x2) < -28 ||
        Math.max(y, y2) < -28 ||
        Math.min(x, x2) > v.w + 28 ||
        Math.min(y, y2) > v.h + 28
      )
        return [];
      const activity = townStats(
        g,
        sea ? places.find((p) => p.name === "Long Beach")! : stops[i],
      ).activity;
      return [{ x, y, dx, dy, sea, rail, type, activity, index, i }];
    });
  });
  return (t: number) => {
    for (const {
      x,
      y,
      dx,
      dy,
      sea,
      rail,
      activity,
      type,
      index,
      i,
    } of segments) {
      const len = Math.hypot(dx, dy);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(dy, dx));
      if (!sea) {
        c.fillStyle = rail ? "#2321258c" : "#49371f7a";
        c.fillRect(0, -1.6, len, 3.2);
        c.fillStyle = rail ? "#bbb9a4" : "#f5d598";
        c.fillRect(0, -0.65, len, 1.3);
        if (rail && v.zoom >= 2.4) {
          c.fillStyle = "#2d2a276b";
          for (let n = 0; n < len; n += 5) c.fillRect(n, -2, 1, 4);
        }
      } else {
        for (let j = 0; j < 16; j++) {
          c.fillStyle = "#b6efff5e";
          c.fillRect(
            (j * 23 + t * 3) % len,
            Math.sin(j * 41 + t * 0.4) * 14,
            7,
            1,
          );
        }
      }
      const count = sea
        ? 1
        : Math.min(
            6,
            Math.floor(
              (activity * len) / (rail ? 115 : 45) +
                ((i * 7 + index) % 5) * 0.25,
            ),
          );
      for (let j = 0; j < count; j++) {
        const f =
          ((t * (sea ? 5 : rail ? 10 : 15) * (0.65 + activity)) /
            Math.max(len, 30) +
            j / count +
            i * 0.31) %
          1;
        c.save();
        c.translate(f * len, 0);
        if (sea) {
          polygon(c, "#ceecff77", -6, -2, -25, -4, -9, 0, -25, 4, -6, 2);
          polygon(c, "#15263b", -9, -3, 6, -3, 10, 0, 6, 3, -9, 3);
          c.fillStyle = "#c45e35";
          c.fillRect(-3, -2, 8, 4);
          c.fillStyle = "#fff4da";
          c.fillRect(-7, -2, 4, 4);
        } else {
          const units = rail ? Math.min(5, Math.floor(len / 10)) : 1;
          for (let n = 0; n < units; n++) {
            c.fillStyle = "#1b2030";
            c.fillRect(-n * 8, -2, rail ? 7 : 5, 4);
            c.fillStyle = night
              ? "#48556c"
              : type === "freight"
                ? "#c3673e"
                : "#fbf3d3";
            c.fillRect(1 - n * 8, -1, rail ? 5 : 3, 2);
          }
        }
        if (night) {
          c.fillStyle = "#ffe583";
          c.fillRect(5, -1, 2, 2);
        }
        c.restore();
      }
      c.restore();
    }
  };
}
export function useMotion(draw: () => (time: number) => void, deps: unknown[]) {
  const motion = usePresentation((s) => s.motion),
    quality = usePresentation((s) => s.quality);
  useEffect(() => {
    const paint = draw(),
      reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      prev = 0;
    const tick = (now: number) => {
      if (now - prev >= 1000 / { low: 10, medium: 20, high: 30 }[quality]) {
        paint(now * 0.001);
        prev = now;
      }
      frame = requestAnimationFrame(tick);
    };
    function reset() {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      paint(motion && !reduced.matches ? performance.now() * 0.001 : 0);
      if (motion && !reduced.matches) frame = requestAnimationFrame(tick);
    }
    reset();
    document.addEventListener("visibilitychange", reset);
    reduced.addEventListener("change", reset);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", reset);
      reduced.removeEventListener("change", reset);
    };
  }, [...deps, motion, quality]);
}

export function MovingMap({
  g,
  v,
  markers,
}: {
  g: Game;
  v: View;
  markers: ReturnType<typeof visiblePlaces>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const labelLayer = useRef<HTMLCanvasElement | null>(null);
  const night = usePresentation((s) => s.night),
    quality = usePresentation((s) => s.quality);
  const cache = useRef(new Map<string, HTMLCanvasElement>());
  useMotion(() => {
    const canvas = ref.current!,
      c = canvas.getContext("2d")!;
    const density = Math.min(
      devicePixelRatio,
      quality === "high" ? 2 : quality === "medium" ? 1.5 : 1,
    );
    const width = Math.round(v.w * density),
      height = Math.round(v.h * density);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    c.setTransform(density, 0, 0, density, 0, 0);
    const incidents = activeIncidents(g),
      move = traffic(c, v, g, night);
    const towns = markers.map((m) => {
      const s = snapshot(g, m.p, night, incidents);
      const key = [m.p.id, g.turn, s.building, s.incident, night].join("/");
      if (cache.current.size > 80) cache.current.clear();
      if (!cache.current.has(key))
        cache.current.set(key, districtImage(m.p, s));
      const areaKey = key + "-area";
      const showArea =
        v.zoom >= 4.5 &&
        quality !== "low" &&
        m.p.kind !== "port" &&
        m.p.kind !== "works" &&
        m.p.kind !== "campus" &&
        !["San Francisco", "San Diego", "Los Angeles"].includes(m.p.name);
      if (showArea && !cache.current.has(areaKey))
        cache.current.set(areaKey, fringe(m.p, s));
      return {
        ...m,
        s,
        tile: cache.current.get(key)!,
        area: showArea ? cache.current.get(areaKey) : undefined,
      };
    });
    const alerts = [...incidents].map(([county, kind]) => ({
      point: project(cityFor(county), v),
      kind,
    }));
    const awards = new Set<number>();
    // Cache outlined text until the camera or campaign changes.
    const labels = (labelLayer.current ??= document.createElement("canvas"));
    if (labels.width !== width || labels.height !== height) {
      labels.width = width;
      labels.height = height;
    }
    const pen = labels.getContext("2d")!;
    pen.setTransform(density, 0, 0, density, 0, 0);
    pen.clearRect(0, 0, v.w, v.h);
    pen.lineJoin = "round";
    pen.textBaseline = "middle";
    for (const { x, y, p, label, left, size } of towns) {
      if (!label) continue;
      pen.textAlign = left ? "right" : "left";
      pen.font =
        "bold " +
        (p.priority === 4 ? 15 : v.zoom < 1.55 ? 11 : 13) +
        "px Arial";
      const anchor = x + (left ? -1 : 1) * Math.max(9, size * 0.48);
      pen.lineWidth = 3;
      pen.strokeStyle = "#07121f";
      pen.strokeText(p.name, anchor, y);
      pen.fillStyle = p.id === v.selected ? "#ffe67b" : "#fff";
      pen.fillText(p.name, anchor, y);
    }
    for (let i = g.news.length - 1; i >= 0 && g.news[i].turn === g.turn; i--)
      if (g.news[i].kind === "milestone") awards.add(g.news[i].faction);
    return (t) => {
      c.clearRect(0, 0, v.w, v.h);
      if (night) {
        c.fillStyle = "#03153178";
        c.fillRect(0, 0, v.w, v.h);
      }
      c.globalAlpha = night ? 0.5 : 0.72;
      for (const { x, y, size, area } of towns)
        if (area)
          c.drawImage(
            area,
            x - size * 1.3,
            y - size * 0.9,
            size * 2.6,
            size * 1.8,
          );
      c.globalAlpha = 1;
      move(t);
      if (quality !== "low") {
        for (let i = 0; i < (quality === "high" ? 12 : 6); i++) {
          const x = ((i * 359 + t * 4) % (v.w + 300)) - 150,
            y = (i * 223 + 68) % v.h;
          c.save();
          c.translate(x, y);
          c.scale(1, 0.32);
          for (let j = 0; j < 5; j++) {
            const gradient = c.createRadialGradient(
              j * 24,
              Math.sin(j * 7) * 13,
              0,
              j * 24,
              Math.sin(j * 7) * 13,
              52,
            );
            gradient.addColorStop(0, night ? "#b7cbea14" : "#fffef229");
            gradient.addColorStop(1, "#fff0");
            c.fillStyle = gradient;
            c.fillRect(j * 24 - 65, -75, 130, 150);
          }
          c.restore();
        }
      }
      for (const { x, y, p, s, size, tile } of towns) {
        c.save();
        c.translate(x, y);
        if (
          night ||
          v.selected === p.id ||
          (awards.has(g.land[p.county].owner) && p.priority === 4)
        ) {
          const r = size * 0.64,
            glow = c.createRadialGradient(0, 0, 0, 0, 0, r);
          glow.addColorStop(0, "#ffe356bd");
          glow.addColorStop(1, "#ffc63300");
          c.fillStyle = glow;
          c.fillRect(-r, -r, 2 * r, 2 * r);
        }
        c.scale(size / 180, size / 180);
        c.drawImage(tile, -90, -82, 180, 120);
        effects(c, s, t);
        c.restore();
        if (s.incident || s.building) {
          c.fillStyle = s.incident ? "#b93720" : "#ffca4b";
          c.fillRect(x + size * 0.28, y - size * 0.44, 6, 6);
        }
        const capital = p.priority === 4;
        if (capital) {
          const owner = g.land[p.county].owner;
          const r = 8 + (awards.has(owner) ? 2 + Math.sin(t * 3) : 0);
          c.save();
          c.translate(x, y + 2);
          c.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI) / 5;
            const d = i % 2 ? r * 0.46 : r;
            c.lineTo(Math.sin(a) * d, -Math.cos(a) * d);
          }
          c.closePath();
          c.lineWidth = 1.7;
          c.strokeStyle = "#1d1506";
          c.stroke();
          c.fillStyle = "#ffda49";
          c.fill();
          c.restore();
        } else if (size < 24) {
          c.beginPath();
          c.arc(x, y, 3, 0, 6.29);
          c.fillStyle = "#fff1ba";
          c.fill();
          c.strokeStyle = "#272822";
          c.lineWidth = 1.4;
          c.stroke();
        }
        if (v.selected === p.id) {
          c.beginPath();
          c.ellipse(x, y, size * 0.53, size * 0.23, 0, 0, 2 * Math.PI);
          c.strokeStyle = "#ffe978";
          c.lineWidth = 2;
          c.stroke();
        }
      }
      c.drawImage(labels, 0, 0, v.w, v.h);
      // County alerts remain visible when individual settlement symbols are culled.
      for (const {
        point: [x, y],
        kind,
      } of alerts) {
        const tint =
          kind === "snow"
            ? "#a1ebff"
            : kind === "drought"
              ? "#ffda67"
              : "#ff744d";
        c.beginPath();
        c.arc(x, y, 12 + 3 * Math.sin(t * 3), 0, Math.PI * 2);
        c.strokeStyle = tint;
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = "#171d29";
        c.fillRect(x - 6, y - 27, 12, 14);
        c.font = "bold 13px Arial";
        c.textAlign = "center";
        c.fillStyle = tint;
        c.fillText("!", x, y - 15);
      }
    };
  }, [g, v.x, v.y, v.k, v.w, v.h, v.selected, night]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="motionMap"
      data-detail={detail(v.zoom)}
      data-sky={night ? "night" : "day"}
      data-season={seasonOf(g.turn)}
    />
  );
}
export function Panorama({ g, p }: { g: Game; p: Place }) {
  const ref = useRef<HTMLCanvasElement>(null),
    night = usePresentation((s) => s.night);
  useMotion(() => {
    const c = ref.current!.getContext("2d")!,
      s = snapshot(g, p, night),
      tile = districtImage(p, s);
    c.setTransform(2, 0, 0, 2, 0, 0);
    return (t) => panorama(c, p, s, t, tile);
  }, [g, p, night]);
  return (
    <canvas
      className="panorama"
      ref={ref}
      width={720}
      height={420}
      aria-label={p.name + " miniature"}
    />
  );
}
