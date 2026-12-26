import * as d3 from "d3";
import { useEffect, useRef, useState } from "react";
import { Plus, Minus, Maximize, Map as MapIcon, Mountain } from "lucide-react";
import atlas from "./atlas.json";
import { factions as F } from "./data";
import type { Game } from "./engine";
import { star } from "./art";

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
const background = atlas.states
  .map((s) => path(s as GeoJSON.Geometry))
  .join("");
const labels: [number, number, number][] = [
  [-122.9, 36.86, 21],
  [-120.8, 37.92, 48],
  [-119.4, 34.76, 9],
  [-115.9, 33.46, -7],
  [-122, 41.3, -6],
  [-116.23, 40.35, 0],
  [-116.5, 37.39, -10],
  [-121.35, 43.0, 0],
  [-113.85, 34.68, -15],
];
const towns: [string, number, number][] = [
  ["Sacramento", -121.49, 38.58],
  ["Eureka", -124.16, 40.8],
  ["Bakersfield", -119.02, 35.37],
  ["Elko", -115.76, 40.83],
  ["Yuma", -114.62, 32.69],
  ["Monterey", -121.89, 36.6],
  ["Santa Barbara", -119.7, 34.42],
  ["Carson City", -119.77, 39.16],
  ["San Jose", -121.89, 37.34],
  ["Chico", -121.84, 39.73],
  ["Kingman", -114.05, 35.19],
  ["Ely", -114.89, 39.25],
  ["Stockton", -121.29, 37.96],
  ["Santa Rosa", -122.71, 38.44],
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
  focus: { id: string } | null;
  choice: number;
}) {
  const [zoom] = useState(() =>
    d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.85, 11]).clickDistance(6),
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
      const [x, y] = capital
        ? xy(capital.pos[0], capital.pos[1])
        : path.centroid(
            atlas.provinces.find((p) => p.id === focus.id)!
              .shape as GeoJSON.Geometry,
          );
      const factor = Math.max(1.45, 0.97 / scale);
      root()
        .interrupt()
        .transition()
        .duration(350)
        .call(
          zoom.transform,
          d3.zoomIdentity
            .translate(cx, cy)
            .scale(factor)
            .translate(-cx - x * scale, -cy - y * scale),
        );
    } else root().call(zoom.transform, d3.zoomIdentity);
  }, [focus]);
  useEffect(() => {
    zoom.translateExtent([
      [Math.min(0, cx - scale * 2300), 0],
      [Math.max(w, cx + scale * 1850), h],
    ]);
  }, [w, h]);
  function zoomBy(n: number) {
    root().transition().duration(220).call(zoom.scaleBy, n, [cx, cy]);
  }
  function pointer(e: React.PointerEvent) {
    const [x, y] = camera.invert(d3.pointer(e, ref.current));
    document.getElementById("coords")!.textContent =
      (38 - (y - cy) / scale / 100).toFixed(2) +
      "° N   " +
      (118 - (x - cx) / scale / 80).toFixed(2) +
      "° W";
  }
  const ownerPaths = F.map((_, i) =>
    shapes
      .filter((t) => game.land[t.id].owner === i)
      .map((t) => t.d)
      .join(""),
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
              camera.k < 1.44 &&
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
            {towns
              .slice(0, camera.k >= 1.44 ? towns.length : 4)
              .map(([name, x, y]) => (
                <g key={name} transform={loc(x, y) + " scale(" + font + ")"}>
                  <circle
                    r="3.6"
                    fill="#fff7d9"
                    stroke="#181715"
                    strokeWidth="1.8"
                  />
                  <text
                    className="town"
                    x={x < -120 ? -7 : 7}
                    textAnchor={x < -120 ? "end" : "start"}
                    y="4"
                  >
                    {name}
                  </text>
                </g>
              ))}
            {F.map(({ pos: [x, y], city }, i) => {
              const left =
                [0, 2, 3, 4, 7].includes(i) ||
                (i === 8 && w - inset < scale * 1430);
              return (
                <g key={city} transform={loc(x, y) + " scale(" + font + ")"}>
                  {setup && choice === i && (
                    <circle
                      r="14"
                      fill="#ffe88638"
                      stroke="#ffeb96"
                      strokeWidth="1.6"
                    />
                  )}
                  <circle
                    pointerEvents="all"
                    cursor="pointer"
                    r="12"
                    fill="transparent"
                    onClick={() => select(F[i].cap)}
                  />
                  <polygon
                    points={star}
                    stroke="#25190a"
                    strokeWidth="1.65"
                    fill="#ffda42"
                    strokeLinejoin="round"
                  />
                  <text
                    className="town cap"
                    x={left ? -12 : 12}
                    y="5"
                    textAnchor={left ? "end" : "start"}
                  >
                    {city}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      </svg>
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
            root().transition().call(zoom.transform, d3.zoomIdentity)
          }
        >
          <Maximize />
        </button>
      </div>
      <div
        className="scale"
        style={{ width: (100 / 111) * 100 * k * (k > 1.2 ? 0.5 : 1) }}
      >
        {k > 1.2 ? 50 : 100} km
      </div>
      {hover && (
        <div className="hint">
          {game.land[hover].name} • {F[game.land[hover].owner].name}
        </div>
      )}
    </>
  );
}
