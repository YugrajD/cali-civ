import { useState } from "react";
import { ChevronRight, Flag as FlagIcon } from "lucide-react";
import { ageAt, date } from "./calendar";
import { factions, regions } from "./data";
import { canFocus, neighbors, startFocus, type Game } from "./engine";
import { focusTrees, describeEffect } from "./focus";
import { historical, portraitSources, profileUrl } from "./history";
import { charters, leadershipEffect, type Leader } from "./politics";
import { change, open } from "./store";

export function Portrait({
  src,
  name = "",
  className = "",
}: {
  src: string;
  name?: string;
  className?: string;
}) {
  return (
    <img
      className={"portrait " + className}
      src={src}
      alt={name}
      width="225"
      height="275"
    />
  );
}
export function LeaderFile({ c, g, i }: { c: Leader; g: Game; i: number }) {
  const effect = leadershipEffect(c);
  const bonuses = [
    effect.approval && "Approval target +" + effect.approval,
    effect.stability && "Stability target +" + effect.stability,
    effect.trade && "Trade acceptance +" + effect.trade,
  ].filter(Boolean);
  const h = historical.find((p) => p.id === c.id),
    charter = charters[i];
  return (
    <div className="paper leaderFile">
      <div className="personHeader">
        <Portrait src={c.portrait} name={c.name} />
        <div>
          <small>
            {c.kind === "historical"
              ? "HISTORICAL FIGURE"
              : "FICTIONAL SUCCESSOR"}
          </small>
          <h2>{h?.name ?? c.name}</h2>
          <span>{charter.office} • fictional office</span>
          <small>
            Born {c.born} · age {ageAt(c.born, g.turn)}
          </small>
        </div>
      </div>
      <p>{c.bio}</p>
      {h ? (
        <>
          <p>
            <b>Real affiliation</b>
            <br />
            {h.party} Party
          </p>
          <p>
            <b>Public offices</b>
            <br />
            {h.offices}
          </p>
          <small>
            {portraitSources[h.id].credit} ·{" "}
            <a href={profileUrl(h.id)} target="_blank" rel="noreferrer">
              Biographical Directory
            </a>
          </small>
        </>
      ) : (
        <p>
          <b>Scenario affiliation</b>
          <br />
          {g.states[i].politics.parties[c.party]}
        </p>
      )}
      <h3>Scenario record</h3>
      <p>
        {c.traits.join(" · ")}
        <br />
        <small>{bonuses.join(" · ")}</small>
      </p>
      {c.history.map((entry, k) => (
        <small key={k}>
          {date(entry.turn)} · {entry.text}
        </small>
      ))}
    </div>
  );
}
const partyColors = ["#29518d", "#a65842", "#50775c"];
export function PoliticsReport({ g, i }: { g: Game; i: number }) {
  const c = charters[i],
    p = g.states[i].politics;
  return (
    <>
      <LeaderFile c={p.leader} g={g} i={i} />
      <h3>Government charter</h3>
      <div className="paper">
        <b>{c.form}</b>
        <small>{regions[i][0]}</small>
        <p>{c.objective}</p>
        <div className="ratings">
          {(["approval", "stability"] as const).map((k) => (
            <label key={k}>
              {k} <b>{p[k]}%</b>
              <meter value={p[k]} max={100} />
            </label>
          ))}
        </div>
      </div>
      <h3>Legislature</h3>
      <div className="paper">
        <div className="seatBar" aria-label="Legislative seat distribution">
          {p.seats.map((n, k) => (
            <span
              key={k}
              title={p.parties[k] + " · " + n + " seats"}
              style={{ width: n + "%", background: partyColors[k] }}
            />
          ))}
        </div>
        {p.parties.map((name, k) => (
          <div className="row" key={k}>
            <span>
              <i className="partyKey" style={{ background: partyColors[k] }} />
              {name}
            </span>
            <b>{p.seats[k]}</b>
          </div>
        ))}
        <small>
          {p.lastElection
            ? "Last election " + date(p.lastElection.turn)
            : "Provisional assembly"}{" "}
          · next {date(p.nextElection)}
        </small>
      </div>
      <h3>Neighbor relations</h3>
      {neighbors(g, i).map((j) => (
        <button className="line" key={j} onClick={() => open("Government", j)}>
          {factions[j].name}
          <b>{g.states[i].relations[j]}/100</b>
        </button>
      ))}
    </>
  );
}
export function FocusReport({ g, i }: { g: Game; i: number }) {
  const tree = focusTrees[i],
    s = g.states[i];
  const [selected, select] = useState(
    s.focus?.id ?? tree.find((n) => canFocus(g, i, n.id))?.id ?? "start",
  );
  const f = tree.find((n) => n.id === selected)!;
  const active = tree.find((n) => n.id === s.focus?.id);
  const total = s.completed.length;
  const status = (id: string) =>
    s.completed.includes(id)
      ? "Complete"
      : s.focus?.id === id
        ? "In progress"
        : canFocus(g, i, id)
          ? "Available"
          : "Locked";
  return (
    <>
      <div className="treeLayout">
        <section>
          <div className="paper focusSummary">
            <FlagIcon size={18} />
            <div>
              <b>{active?.title ?? "National objectives"}</b>
              <small>
                {s.focus
                  ? date(s.focus.ends) + " completion"
                  : total +
                    (total === 1 ? " focus completed" : " focuses completed")}
              </small>
            </div>
          </div>
          <div className="paper focusDetail" aria-live="polite">
            <b>{f.title}</b>
            <p>{f.detail}</p>
            {f.id === "pact" && (
              <p>
                Adopt a commercial federation. +2 monthly export production.
              </p>
            )}
            {f.id === "local" && (
              <p>
                Establish a council of communes. +2 monthly production of the
                national shortage resource.
              </p>
            )}
            {f.id === "signature" && <p>+2 monthly export production.</p>}
            {f.id === "labs" && <p>+2 technology monthly.</p>}
            {active && s.focus && (
              <progress
                max={active.months}
                value={active.months - s.focus.ends + g.turn}
              />
            )}

            <small>{describeEffect(f.effect)}</small>
            {!!f.requires.length && (
              <small>
                Requires{" "}
                {f.requires
                  .map((id) => tree.find((n) => n.id === id)!.title)
                  .join(" and ")}
              </small>
            )}
            {f.excludes && (
              <small>
                Exclusive with {tree.find((n) => n.id === f.excludes)!.title}
              </small>
            )}
            <button
              className="line"
              disabled={g.player !== i || !canFocus(g, i, f.id)}
              onClick={() => change((game) => startFocus(game, i, f.id))}
            >
              Begin focus
              <ChevronRight />
            </button>
          </div>
        </section>
        <div className="paper focusMap" aria-label="National focus tree">
          <svg viewBox="0 0 300 444" preserveAspectRatio="none" aria-hidden>
            {tree.flatMap((n) =>
              n.requires.map((id) => {
                const prior = tree.find((a) => a.id === id)!;
                const x = prior.column * 100 + 50,
                  y = prior.row * 74 + 65,
                  tx = n.column * 100 + 50,
                  ty = n.row * 74 + 7;
                return (
                  <path
                    key={id + n.id}
                    d={
                      n.row - prior.row > 1
                        ? `M${x} ${y} v6 H${x + 47} V${ty - 5} H${tx} V${ty}`
                        : `M${x} ${y} V${ty - 7} H${tx} V${ty}`
                    }
                    className={s.completed.includes(id) ? "fulfilled" : ""}
                  />
                );
              }),
            )}
          </svg>
          {tree.map((n) => (
            <button
              key={n.id}
              onClick={() => select(n.id)}
              aria-pressed={n.id === selected}
              className={
                "focusNode " +
                (s.completed.includes(n.id)
                  ? "complete"
                  : s.focus?.id === n.id
                    ? "running"
                    : "")
              }
              style={{ gridColumn: n.column + 1, gridRow: n.row + 1 }}
            >
              <strong>
                {s.completed.includes(n.id)
                  ? "✓ "
                  : n.excludes
                    ? "⚖ "
                    : n.id === "labs"
                      ? "⚙ "
                      : ""}
                {n.title}
              </strong>
              <small>
                {status(n.id)} · {n.months} mo
              </small>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
