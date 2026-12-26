import { useEffect } from "react";
import {
  ArrowRight,
  MapPin,
  Volume2,
  VolumeX,
  Trophy,
  Hammer,
} from "lucide-react";
import { Flag } from "./art";
import { factions } from "./data";
import { date } from "./calendar";
import { regionalName } from "./west";
import {
  industries,
  placeById,
  byCounty,
  townStats,
  seasonOf,
  activeIncidents,
} from "./world";
import { useGame, inspect, visit } from "./store";
import { Panorama } from "./Motion";
import {
  present,
  usePresentation,
  listen,
  cue,
  ambienceAt,
} from "./presentation";

export function Local() {
  const { g, town } = useGame();
  const place = placeById[town],
    province = g.land[place.county],
    owner = g.states[province.owner];
  const stats = townStats(g, place);
  const history = stats.history.slice();
  const last = history.at(-1);
  if (last?.[0] !== g.turn)
    history.push([g.turn, stats.people, stats.prosperity, stats.development]);
  const start = history[0],
    max = Math.max(...history.map((row) => row[1])),
    min = Math.min(...history.map((row) => row[1]));
  const path = history.map(([month, n]) => [
    ((month - start[0]) * 284) / Math.max(1, g.turn - start[0]) + 8,
    51 - ((n - min) * 41) / Math.max(1, max - min),
  ]);
  const change = stats.people - start[1];
  const projects = owner.projects.filter((q) => q.at === place.county);
  const records = g.news
    .filter((d) => d.place === place.county)
    .slice(-8)
    .reverse();
  const people = owner.people.filter((c) => c.at === place.county);
  const officers = owner.army.filter((c) => c.at === place.county);
  const incident = activeIncidents(g).get(place.county);
  return (
    <>
      <div className="cityHead">
        <Flag i={province.owner} />
        <div>
          <h2>{place.name}</h2>
          <small>
            {stats.district} · {seasonOf(g.turn)}
          </small>
        </div>
      </div>
      <Panorama p={place} g={g} />
      <div className="cityCaption">
        {industries[place.kind]} · {owner.cycle}
      </div>
      {incident && <b className="low">Active emergency · {incident}</b>}
      <div className="paper cityStats">
        <div className="row">
          <b>Population</b>
          <strong>{stats.people.toLocaleString("en-US")}</strong>
        </div>
        <div className="row">
          Prosperity <meter value={stats.prosperity} max={100} />
          {stats.prosperity}%
        </div>
        <div className="row">
          Infrastructure <meter value={stats.infrastructure} max={100} />
          {stats.infrastructure}%
        </div>
        <div className="row">
          Development <b>Level {stats.development}</b>
        </div>
        <small>
          Simulated figures · {place.lat.toFixed(3)}° N{" "}
          {Math.abs(place.lon).toFixed(3)}° W
        </small>
      </div>
      <button className="line" onClick={() => inspect(place.county, false)}>
        <MapPin />
        {province.name}
        {place.county === "32510" ? "" : " County"}
        <ArrowRight />
      </button>
      <h3>Population history</h3>
      <div className="graph">
        <svg viewBox="0 0 300 60" role="img" aria-label="Population trend">
          <polyline
            points={path.map((p) => p.join(",")).join(" ")}
            fill="none"
            stroke="#ffda78"
            strokeWidth={2}
          />
          <circle
            cx={path.at(-1)![0]}
            cy={path.at(-1)![1]}
            r={3}
            fill="#ffda78"
          />
        </svg>
        <small>
          {change >= 0 ? "+" : ""}
          {change.toLocaleString("en-US")} since {date(start[0])}
        </small>
      </div>
      {history.length > 1 && (
        <details className="localList">
          <summary>Development history</summary>
          {history
            .slice()
            .reverse()
            .map(([turn, pop, prosperity, level]) => (
              <p key={turn}>
                <b>{date(turn)}</b>
                <br />
                {pop.toLocaleString("en-US")} · Lv {level} · {prosperity}%
                prosperity
              </p>
            ))}
        </details>
      )}
      <h3>County institutions</h3>
      {province.levels.map((level, k) =>
        level ? (
          <p key={k}>
            {regionalName(province, k)} · Lv {level}
          </p>
        ) : null,
      )}
      {!province.levels.some(Boolean) && (
        <small>No completed institutions</small>
      )}
      {projects.map((q) => (
        <p key={q.kind}>
          {q.kind === "build" ? regionalName(province, q.item) : "Recruitment"}{" "}
          · ready {date(q.ends)}
        </p>
      ))}
      <h3>People posted nearby</h3>
      {people.map((c) => (
        <p key={c.id}>
          {c.name} · {c.job}
        </p>
      ))}
      {officers.map((u) => (
        <p key={u.id}>{u.officer.name} · Commander</p>
      ))}
      {!people.length && !officers.length && <small>No current postings</small>}
      <h3>Local record</h3>
      {records.map((r, i) => (
        <p key={i}>
          <small>{date(r.turn)}</small>
          {r.title}
        </p>
      ))}
      <small>
        First survey · {date(start[0])} · Lv {start[3]} · {start[2]}% prosperity
      </small>
      {byCounty[place.county]
        .filter((p) => p !== place)
        .map((p) => (
          <button key={p.id} className="line" onClick={() => visit(p)}>
            {p.name}
            <ArrowRight />
          </button>
        ))}
    </>
  );
}

export function Display() {
  const prefs = usePresentation();
  return (
    <>
      <h3>Map display</h3>
      <label className="row">
        Graphics
        <select
          aria-label="Graphics quality"
          value={prefs.quality}
          onChange={(e) =>
            present({ quality: e.target.value as typeof prefs.quality })
          }
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <label className="row">
        Night lighting
        <input
          type="checkbox"
          checked={prefs.night}
          onChange={() => present({ night: !prefs.night })}
        />
      </label>
      <label className="row">
        Animate map and windows
        <input
          type="checkbox"
          checked={prefs.motion}
          onChange={() => present({ motion: !prefs.motion })}
        />
      </label>
      <small>Follows the device’s reduced motion setting.</small>
      <h3>Audio mixer</h3>
      <button
        className="wide"
        onClick={() => {
          present({ muted: !prefs.muted });
          listen();
        }}
      >
        {prefs.muted ? <VolumeX /> : <Volume2 />}
        {prefs.muted ? "Enable sound" : "Mute sound"}
      </button>
      {(["effects", "ambience", "music"] as const).map((key) => (
        <label className="row channel" key={key}>
          {key}
          <input
            type="range"
            aria-label={key}
            min={0}
            max={100}
            value={Math.round(prefs[key] * 100)}
            onChange={(e) => {
              present({ [key]: +e.target.value / 100 });
              listen();
            }}
            onPointerUp={() => key === "effects" && cue("bulletin")}
          />
          {Math.round(prefs[key] * 100)}%
        </label>
      ))}
    </>
  );
}

export function Feedback() {
  const { g, view, panel, town } = useGame();
  const motion = usePresentation((p) => p.motion);
  const kind = panel === "Settlement" ? placeById[town].kind : "";
  const region = g.player >= 0 ? g.player : view;
  useEffect(() => {
    document.documentElement.classList.toggle("still", !motion);
  }, [motion]);
  useEffect(() => {
    ambienceAt(
      kind
        ? kind === "port"
          ? "coast"
          : kind === "mountain" || kind === "rural"
            ? "highland"
            : "urban"
        : [0, 3].includes(region)
          ? "coast"
          : [4, 5, 7].includes(region)
            ? "highland"
            : "urban",
    );
  }, [kind, region]);
  useEffect(() => {
    function click(e: MouseEvent) {
      if ((e.target as Element).closest("button,summary")) {
        listen();
        cue("click");
      }
    }
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  useEffect(() => {
    if (g.pending !== null) cue("bulletin");
  }, [g.pending]);
  const reports = [];
  for (let i = g.news.length - 1; i >= 0 && g.news[i].turn === g.turn; i--) {
    const d = g.news[i];
    if (g.player >= 0 && d.faction !== g.player) continue;
    if (
      d.kind === "milestone" ||
      (d.kind === "construction" && d.title.includes(" opens in "))
    )
      reports.push(d);
  }
  const report = reports[0];
  if (!report || g.pending !== null || !g.turn) return null;
  return (
    <div key={g.turn} className="notice" role="status">
      {report.kind === "milestone" ? <Trophy /> : <Hammer />}
      <span>
        {report.title}
        <small>
          {factions[report.faction].name} · {date(g.turn)}
          {reports.length > 1
            ? " · +" + (reports.length - 1) + " in Herald"
            : ""}
        </small>
      </span>
    </div>
  );
}
