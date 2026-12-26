import * as d3 from "d3";
import { useEffect, useRef, useState, useMemo } from "react";
import { Plus, Minus, Maximize, Map as MapIcon, Mountain } from "lucide-react";
import atlas from "./atlas.json";
import { factions as F } from "./data";
import type { Game } from "./engine";
import { Moon, Sun, SlidersHorizontal } from "lucide-react";
import { MovingMap, visiblePlaces, detail } from "./Motion";
import { places, placeById, seasonOf, capitalCities } from "./world";
import { present, usePresentation } from "./presentation";
import { open, visit, useGame } from "./store";
const sortedPlaces = [...places].sort((a, b) => a.name.localeCompare(b.name));

const xy = (x: number, y: number) => [(x + 118) * 80, (38 - y) * 100];
const project = d3.geoTransform({
  point(x, y) {
    const [a, b] = xy(x, y);
    this.stream.point(a, b);
  },
});
const path = d3.geoPath(project);
const shapes = atlas.provinces.map(({ id, shape }) => ({
  id,
  d: path(shape as GeoJSON.Geometry)!,
}));
const edges = atlas.edges.map(({ a, b, shape }) => ({
  a,
  b,
  d: path(shape as GeoJSON.Geometry),
}));
const centers = atlas.provinces.map(({ id, shape }) => ({
  id,
  point: path.centroid(shape as GeoJSON.Geometry),
}));
const background = atlas.states
  .map((s) => path(s as GeoJSON.Geometry))
  .join("");
const labels: [number, number, number][] = [
  [-123.15, 36.84, 21],
  [-120.36, 37.83, 48],
  [-119.12, 34.94, 9],
  [-115.9, 33.46, -7],
  [-122, 41.3, -6],
  [-116.23, 40.35, 0],
  [-116.5, 37.39, -10],
  [-121.35, 43.0, 0],
  [-113.85, 34.68, -15],
];
const loc = (x: number, y: number) => "translate(" + xy(x, y) + ")";

export function Atlas({
  game,
  select,
  id,
  focus,
  choice,
}: {
  game: Game;
  select: (id: string) => void;
  id: string;
  focus: { id: string; town?: string } | null;
  choice: number;
}) {
  const night = usePresentation((s) => s.night);
  const motion = usePresentation((s) => s.motion);
  const selected = useGame((s) => (s.panel === "Settlement" ? s.town : ""));
  const duration =
    motion && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 340 : 0;
  const [zoom] = useState(() =>
    d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.85, 18]).clickDistance(6),
  );
  const ref = useRef<SVGSVGElement>(null);
  const [size, resize] = useState([innerWidth, innerHeight - 78]);
  const [camera, move] = useState(d3.zoomIdentity);
  const [terrain, mode] = useState(false);
  const [hover, setHover] = useState("");
  const [w, h] = size;
  const setup = game.player === -2;
  const inset = w < 740 ? 0 : Math.min(370, w * 0.31);
  const scale = Math.min(h / 1250, (w - inset) / 1290);
  const cx = (w + inset) * 0.5 + scale * 12,
    cy = h * 0.485;
  const k = camera.k * scale;
  const v = {
    x: camera.applyX(cx),
    y: camera.applyY(cy),
    w,
    h,
    k,
    zoom: camera.k,
    selected: setup && choice >= 0 ? capitalCities[choice].id : selected,
  };
  const markers = useMemo(
    () => visiblePlaces(v),
    [camera, w, h, selected, choice, setup],
  );
  const options = useMemo(
    () =>
      sortedPlaces.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name} · {game.land[p.county].name}
        </option>
      )),
    [game.land],
  );
  const font = Math.min(1.14, Math.max(0.82, k * 1.67)) / k;
  const root = () => d3.select(ref.current!);
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() =>
      resize([el.clientWidth, el.clientHeight]),
    );
    observer.observe(el);
    root()
      .call(zoom.on("zoom", (e) => move(e.transform)))
      .on("dblclick.zoom", null);
    return () => {
      observer.disconnect();
      root().on(".zoom", null);
    };
  }, []);
  useEffect(() => {
    if (focus) {
      const capital = F.find((f) => f.cap === focus.id);
      const town = focus.town && placeById[focus.town];
      const [x, y] = town
        ? xy(town.lon, town.lat)
        : capital
          ? xy(capital.pos[0], capital.pos[1])
          : path.centroid(
              atlas.provinces.find((p) => p.id === focus.id)!
                .shape as GeoJSON.Geometry,
            );
      const factor = town
        ? Math.min(16, Math.max(7, 5 / scale))
        : Math.max(1.45, 0.97 / scale);
      root()
        .interrupt()
        .transition()
        .duration(duration)
        .call(
          zoom.transform,
          d3.zoomIdentity
            .translate(cx, cy)
            .scale(factor)
            .translate(-cx - x * scale, -cy - y * scale),
        );
    } else root().call(zoom.transform, d3.zoomIdentity);
  }, [focus, w, h]);
  useEffect(() => {
    zoom.translateExtent([
      [Math.min(0, cx - scale * 2300), 0],
      [Math.max(w, cx + scale * 1850), h],
    ]);
  }, [w, h]);
  function zoomBy(n: number) {
    root().transition().duration(duration).call(zoom.scaleBy, n, [cx, cy]);
  }
  function pointer(e: React.PointerEvent) {
    const [x, y] = camera.invert(d3.pointer(e, ref.current));
    document.getElementById("coords")!.textContent =
      (38 - (y - cy) / scale / 100).toFixed(2) +
      "° N   " +
      (118 - (x - cx) / scale / 80).toFixed(2) +
      "° W";
  }
  const ownerPaths = useMemo(
    () =>
      F.map((_, i) =>
        shapes
          .filter((t) => game.land[t.id].owner === i)
          .map((t) => t.d)
          .join(""),
      ),
    [game],
  );
  return (
    <>
      <svg
        className="atlas"
        ref={ref}
        onPointerMove={pointer}
        aria-label="Western counties"
      >
        <defs>
          <clipPath id="land">
            {shapes.map((t) => (
              <path key={t.id} d={t.d} />
            ))}
          </clipPath>
        </defs>
        <g
          transform={
            camera.toString() +
            " translate(" +
            cx +
            "," +
            cy +
            ") scale(" +
            scale +
            ")"
          }
        >
          <image
            x="-2400"
            y="-1400"
            width="4320"
            height="3000"
            preserveAspectRatio="none"
            href="/earth.webp"
          />
          <path
            d={background}
            fill="none"
            stroke="#20242b"
            strokeWidth={1 / k}
            opacity=".66"
          />
          <g
            fill="#242832"
            opacity=".77"
            fontFamily="Georgia"
            textAnchor="middle"
            letterSpacing="7"
            fontSize="26"
          >
            {(
              [
                ["OREGON", -121, 44.3],
                ["IDAHO", -114, 43],
                ["UTAH", -111.8, 39.45],
                ["ARIZONA", -110.64, 35.98],
                ["MEXICO", -112.8, 30.85],
                ["BAJA", -115.4, 30.4],
              ] as [string, number, number][]
            ).map(([name, x, y]) => (
              <text key={name} transform={loc(x, y)}>
                {name}
              </text>
            ))}
            <text
              fill="#b5d9ed"
              opacity=".74"
              fontStyle="italic"
              transform={loc(-123.75, 34.35) + " rotate(24)"}
            >
              Pacific Ocean
            </text>
          </g>
          <g
            stroke="#d7edff"
            opacity=".16"
            strokeWidth={0.9 / k}
            strokeDasharray={4 / k + " " + 4 / k}
          >
            {d3.range(-140, -90, 5).map((x) => (
              <path key={x} d={"M" + xy(x, 55) + "V1800"} />
            ))}
            {d3.range(20, 55, 5).map((y) => (
              <path key={y} d={"M-2400 " + xy(0, y)[1] + "H1920"} />
            ))}
          </g>
          {ownerPaths.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#141512"
              strokeLinejoin="round"
              strokeWidth={4.2 / k}
            />
          ))}
          <image
            clipPath="url(#land)"
            x="-2400"
            y="-1400"
            width="4320"
            height="3000"
            preserveAspectRatio="none"
            href="/light.webp"
          />
          <g style={{ mixBlendMode: "multiply" }}>
            {ownerPaths.map((d, i) => (
              <path key={i} d={d} fill={terrain ? "#edeadd" : F[i].color} />
            ))}
          </g>
          {shapes.map(({ id: s, d }) => (
            <path
              className="county"
              key={s}
              data-id={s}
              d={d}
              fill={
                id === s
                  ? "#fff5ae55"
                  : hover === s
                    ? "#ffffff44"
                    : "transparent"
              }
              stroke="#15140e"
              strokeOpacity=".63"
              strokeWidth={0.74 / k}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setHover(s);
              }}
              onPointerLeave={() => setHover("")}
              onClick={(e) => {
                if (!e.defaultPrevented) select(s);
              }}
            />
          ))}
          <g pointerEvents="none">
            <path
              d={edges
                .filter(({ a, b }) => game.land[a].owner !== game.land[b].owner)
                .map((e) => e.d)
                .join("")}
              stroke="#100f11"
              fill="none"
              strokeWidth={2.1 / k}
              strokeLinejoin="round"
            />
            {id && (
              <path
                d={shapes.find((t) => t.id === id)?.d}
                stroke="#ffe764"
                fill="none"
                strokeWidth={2.7 / k}
              />
            )}
            {!terrain &&
              camera.k < 1.55 &&
              labels.map(([x, y, r], i) => {
                const [one, two] = F[i].name.split(" ");
                return (
                  <text
                    key={i}
                    className="nation"
                    transform={loc(x, y) + " rotate(" + r + ")"}
                    fontSize={i === 2 || i === 3 || i === 1 ? 18 : 22}
                    textAnchor="middle"
                  >
                    <tspan x="0">{one.toUpperCase()}</tspan>
                    <tspan x="0" dy="1.08em">
                      {two.toUpperCase()}
                    </tspan>
                  </text>
                );
              })}
            {!setup &&
              centers.map(({ id, point }) => {
                const owner = game.land[id].owner,
                  s = game.states[owner],
                  count = s.army.filter((u) => u.at === id).length;
                if (
                  !count ||
                  (camera.k < 1.4 && owner !== game.player && game.player >= 0)
                )
                  return null;
                const capital = F[owner].cap === id;
                const target = capital
                  ? xy(capitalCities[owner].lon, capitalCities[owner].lat)
                  : point;
                return (
                  <g
                    key={id}
                    className="garrison"
                    transform={
                      "translate(" +
                      target +
                      ") scale(" +
                      font +
                      ") translate(0," +
                      (capital ? Math.max(22, Math.min(42, camera.k * 4)) : 0) +
                      ")"
                    }
                    pointerEvents="all"
                    cursor="pointer"
                    onClick={() => select(id)}
                  >
                    <rect
                      x="-12"
                      y="-8"
                      width="24"
                      height="16"
                      stroke="#101b29"
                      fill={F[owner].color}
                    />
                    <path
                      d="M-10 -5L0 5M-10 5L0 -5"
                      stroke="#151d29"
                      strokeWidth="2"
                    />
                    <text
                      fill="#0b1522"
                      x="2"
                      y="4"
                      fontSize="11"
                      fontWeight="bold"
                    >
                      {count}
                    </text>
                  </g>
                );
              })}
          </g>
        </g>
        {markers.map(({ p, x, y, size, label, left }) => {
          const activate = () => (setup ? select(p.county) : visit(p));
          const width = label ? p.name.length * 7.8 : 0;
          return (
            <g
              key={p.id}
              role="button"
              aria-label={"Inspect " + p.name + " settlement"}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") activate();
              }}
              cursor="pointer"
              transform={"translate(" + x + "," + y + ")"}
              onClick={(e) => {
                if (!e.defaultPrevented) activate();
              }}
            >
              <title>
                {p.name} · {game.land[p.county].name}
              </title>
              <rect
                fill="transparent"
                x={-Math.max(10, size * 0.45) - (left ? width : 0)}
                y={-Math.max(10, size * 0.5)}
                width={Math.max(20, size * 0.9) + width}
                height={Math.max(20, size * 0.65)}
              />
            </g>
          );
        })}
      </svg>
      <MovingMap g={game} v={v} markers={markers} />
      <div className="modes metal">
        <button
          className={!terrain ? "active" : ""}
          onClick={() => mode(false)}
        >
          <MapIcon /> Political
        </button>
        <button className={terrain ? "active" : ""} onClick={() => mode(true)}>
          <Mountain /> Terrain
        </button>
        <button
          className="compact"
          title={night ? "Day view" : "Night view"}
          aria-label={night ? "Day view" : "Night view"}
          onClick={() => present({ night: !night })}
        >
          {night ? <Sun /> : <Moon />}
        </button>
        <button
          className="compact"
          title="Display & sound"
          aria-label="Display & sound"
          onClick={() => open("Display & sound")}
        >
          <SlidersHorizontal />
        </button>
        {!setup && (
          <div className="locator">
            <span>
              {detail(camera.k)} · {seasonOf(game.turn)}
            </span>
            <select
              aria-label="Locate settlement"
              value={selected}
              onChange={(e) => visit(placeById[e.target.value])}
            >
              <option disabled value="">
                Find city…
              </option>
              {options}
            </select>
          </div>
        )}
      </div>
      <div className="zoom metal">
        <button title="Zoom in" onClick={() => zoomBy(1.45)}>
          <Plus />
        </button>
        <button title="Zoom out" onClick={() => zoomBy(1 / 1.45)}>
          <Minus />
        </button>
        <button
          title="Reset map"
          onClick={() =>
            root()
              .transition()
              .duration(duration)
              .call(zoom.transform, d3.zoomIdentity)
          }
        >
          <Maximize />
        </button>
      </div>
      <div
        className="scale"
        style={{
          width:
            (100 / 111) * k * (k > 4 ? 10 : k > 2 ? 25 : k > 1.2 ? 50 : 100),
        }}
      >
        {k > 4 ? 10 : k > 2 ? 25 : k > 1.2 ? 50 : 100} km
      </div>
      {hover && (
        <div className="hint">
          {game.land[hover].name} • {F[game.land[hover].owner].name}
        </div>
      )}
    </>
  );
}
