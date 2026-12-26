import { unitArt, fieldArt } from "./fieldArt";
import { useState } from "react";
import {
  date,
  held,
  transfer,
  terms,
  propose,
  reinforce,
  negotiate,
  willingness,
  type Deal,
  type Game,
} from "./engine";
import {
  balance,
  goods,
  exchange,
  treaty,
  profiles,
  phase,
  outcomes,
  commitGoal,
  regionalName,
  nameOf,
  rating,
  stationed,
} from "./west";
import { factions as F, regions, facilities } from "./data";
import { change, open, inspect, useGame } from "./store";
import { Portrait } from "./Command";
import { Flag } from "./art";
type Report = { g: Game; i: number };
export function Spirits({ g, i }: Report) {
  const profile = profiles[i],
    s = g.states[i];
  return (
    <div className="paper spirits">
      <h3>National spirits</h3>
      {[
        "+1 " + goods[profile.export] + " production",
        "+2 " + goods[profile.need] + " demand",
        "+$" + profile.bonus + " / month",
      ].map((effect, k) => (
        <div className="row" key={k}>
          <b>{profile.spirits[k]}</b>
          <span>{effect}</span>
        </div>
      ))}
      {s.mandate && <p>Charter • {s.mandate}</p>}
    </div>
  );
}
export function Progress({ g, i }: Report) {
  const s = g.states[i];
  return (
    <>
      <div className="paper">
        <small>
          {date(g.turn)} · Month {g.turn}
        </small>
        <h2>{phase(g.turn)}</h2>
        {s.wins.length > 0 && <h2>Victory • {s.wins[0]}</h2>}
        <p>
          {g.turn < 12
            ? "Stabilize supplies and establish your first institutions."
            : g.turn < 24
              ? "Choose a charter and seek regional partners."
              : "Commit to a national goal. Each qualifying month from month 48 adds one point. A missed month costs two. Reach 12 to win and continue playing."}
        </p>
        <div className="row">
          <span>{s.cycle}</span>
          <b>{s.streak} mo expansion</b>
        </div>
        <div className="row">
          <span>{held(g, i).length} provinces</span>
          <b>{s.completed.length} focuses</b>
        </div>
        <div className="row">
          <span>Approval {s.politics.approval}%</span>
          <b>Stability {s.politics.stability}%</b>
        </div>
        <p>Milestones · {s.records.join(" • ") || "None yet"}</p>
      </div>
      <h3>Victory paths</h3>
      <p>
        Commit from month 24 for $300 and 8 technology. Switching resets
        progress.
      </p>
      {outcomes(g, i).map((o, k) => (
        <button
          className="line"
          key={k}
          disabled={
            g.player !== i ||
            g.turn < 24 ||
            s.goal === k ||
            !!s.wins.length ||
            s.cash < 300 ||
            s.stock[4] < 8
          }
          onClick={() => change((g) => commitGoal(g, i, k))}
        >
          <span>
            {o.title}
            <small>{o.condition}</small>
            <small>
              {s.goal === k ? s.progress + "/12 • " : ""}
              {o.met ? "Requirements met" : "In progress"}
            </small>
          </span>
        </button>
      ))}
      <Spirits g={g} i={i} />
      <h3>National record</h3>
      {g.news
        .filter((n) => n.faction === i && n.kind === "milestone")
        .slice()
        .reverse()
        .map((n, k) => (
          <p key={k}>
            {date(n.turn)} • {n.title}
          </p>
        ))}
    </>
  );
}
export function Queue({ g, i }: Report) {
  return (
    <>
      {g.states[i].projects.map((q) => {
        const p = g.land[q.at];
        return (
          <button
            key={q.at + q.kind}
            className="line"
            onClick={() => inspect(p.id)}
          >
            <span>
              {q.kind === "build" ? regionalName(p, q.item) : regions[p.r][3]}
              <small>
                {p.name} • ready {date(q.ends)}
              </small>
            </span>
            {q.ends - g.turn} mo
          </button>
        );
      })}
    </>
  );
}
export function Resources({ g, i }: Report) {
  const s = g.states[i],
    flow = balance(g, i);
  return (
    <>
      <h3>Supply bureau · {s.cycle}</h3>
      <div className="paper">
        <table className="balance">
          <thead>
            <tr>
              <th>Resource</th>
              <th>Made</th>
              <th>In</th>
              <th>Use</th>
              <th>Net</th>
              <th>Held</th>
            </tr>
          </thead>
          <tbody>
            {flow.map((x, k) => (
              <tr key={k} className={x.net < 0 ? "low" : ""}>
                <td>{goods[k]}</td>
                <td>{x.made}</td>
                <td>{x.imports}</td>
                <td>{x.need}</td>
                <td>
                  {x.net > 0 ? "+" : ""}
                  {x.net}
                </td>
                <td>{s.stock[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {flow.map((x, k) => {
          if (x.net >= 0) return null;
          const months = Math.floor(s.stock[k] / -x.net);
          return (
            <p className="low" key={k}>
              {goods[k]} shortage{" "}
              {months === 0 ? "next month" : "in " + (months + 1) + " months"}{" "}
              at current rates.
            </p>
          );
        })}
        <small>
          Stocks hold 36 each. Unmet demand cuts taxes by 38% and lowers order.
          Six months of expansion brings new residents.
        </small>
      </div>
      {g.player === i && (
        <>
          <h3>Spot market · lots of 10</h3>
          <small>
            Buying requires $45 and room for 10 units. Selling requires 10 in
            reserve.
          </small>
          {goods.map((name, k) => (
            <div className="market" key={k}>
              <span>{name}</span>
              <button
                disabled={s.cash < 45 || s.stock[k] > 26}
                onClick={() => change((g) => exchange(g, i, k, true))}
              >
                Buy $45
              </button>
              <button
                disabled={s.stock[k] < 10}
                onClick={() => change((g) => exchange(g, i, k, false))}
              >
                Sell $18
              </button>
            </div>
          ))}
          {flow.map(
            (x, k) =>
              x.net < 0 && (
                <p key={k}>
                  Build {facilities[k]} or trade with{" "}
                  {F.filter((_, j) => j !== i && profiles[j].export === k)
                    .map((f) => f.city)
                    .join(" or ") || "the spot market"}{" "}
                  for {goods[k].toLowerCase()}.
                </p>
              ),
          )}
        </>
      )}
      <Queue g={g} i={i} />
    </>
  );
}
export function Forces({ g, i }: Report) {
  const s = g.states[i];
  return (
    <>
      <h3>Standing formations · {s.army.length}</h3>
      <p>
        Recruit in a county for $65. Units enter service there after two months.
        Fatigue recovers each month with adequate supplies.
      </p>
      <Queue g={g} i={i} />
      {s.army.map((u) => {
        const c = u.officer,
          profile = profiles[u.r];
        return (
          <details key={u.id} className="paper unit">
            <summary>
              <b className="badge" style={{ background: F[u.r].color }}>
                {profile.insignia}
              </b>
              {nameOf(u)}
              <small>
                {g.land[u.at].name} · {rating(u)} power · ${profile.maintenance}
                /mo
              </small>
            </summary>
            <img className="unitArt" src={unitArt(u.r)} alt={regions[u.r][3]} />
            <div className="personHeader">
              <Portrait src={c.portrait} />
              <div>
                <b>{c.name}</b>
                <small>
                  {c.traits.join(" • ")} · {c.xp} XP
                </small>
                <small>
                  {regions[c.region][0]} · {c.ambition}
                </small>
                <small>Colleague · {c.friend}</small>
              </div>
            </div>
            <p>
              {profile.ability} · {u.xp} formation XP
            </p>
            <small>
              Station with {c.friend} for +2 morale each month. Gain a power
              tier every 16 formation XP, up to three tiers.
            </small>
            {i === g.player && (
              <>
                <h3>Reassign</h3>
                <select
                  className="wide"
                  aria-label={"Transfer " + nameOf(u)}
                  value={u.at}
                  disabled={s.cash < 25 || u.readiness < 35}
                  onChange={(e) =>
                    change((g) => transfer(g, i, u, g.land[e.target.value]))
                  }
                >
                  {held(g, i).map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={p.id !== u.at && stationed(g, p).length >= 6}
                    >
                      {p.name}
                    </option>
                  ))}
                </select>
                <small>
                  Transfer within your territory · $25 and 35 readiness
                </small>
              </>
            )}
            {(["strength", "readiness", "morale"] as const).map((key) => (
              <div className="row" key={key}>
                {key}
                <meter value={u[key]} max={100} />
                {u[key]}%
              </div>
            ))}
            <button className="line" onClick={() => inspect(u.at)}>
              Inspect {g.land[u.at].name}
            </button>
            {i === g.player && (
              <button
                className="line"
                disabled={s.cash < 40 || s.stock[3] < 3 || u.strength === 100}
                onClick={() => change((g) => reinforce(g, i, u))}
              >
                Reinforce +35 · $40 and 3 goods
              </button>
            )}
            {u.record.map((entry, k) => (
              <small key={k}>{entry}</small>
            ))}
          </details>
        );
      })}
      <h3>Border reports</h3>
      {g.news
        .filter(
          (n) =>
            n.kind === "military" &&
            (n.faction === i || n.other === i) &&
            n.other !== undefined,
        )
        .slice(-8)
        .reverse()
        .map((n, k) => (
          <div className="paper" key={k}>
            <b>
              {date(n.turn)} · {n.title}
            </b>
            <p>{n.body}</p>
          </div>
        ))}
      <h3>Recruit by county</h3>
      {held(g, i).map((p) => (
        <button className="line" key={p.id} onClick={() => inspect(p.id)}>
          {p.name}
          <small>{stationed(g, p).length}/6</small>
        </button>
      ))}
    </>
  );
}
const benefits: Record<Deal, string> = {
  Conference: "+14 trust, +4 reputation every 6 mo",
  Alliance: "Mutual border protection beyond trade",
  Union: "Both gain $8/mo and 2 partner exports/mo",
  Peace: "12-month truce and +25 trust",
};
export function ForeignOffice({ g, i }: Report) {
  const s = g.states[i];
  return (
    <>
      <p>
        Reputation {s.reputation}/100. Trade grants both partners $14 and three
        units of each other’s export monthly for 24 months. Envoys add 20 trust.
      </p>
      {F.map((f, j) => {
        if (i === j) return null;
        const t = treaty(g, i, j),
          trading = s.trade.includes(j),
          accept = willingness(g, i, j) >= 65;
        return (
          <div key={j} className="paper embassy">
            <div className="partner">
              <button onClick={() => open("Government", j)}>
                <Portrait
                  src={g.states[j].politics.leader.portrait}
                  className="diplomaticPortrait"
                />
                <span>
                  {f.name}
                  <small>
                    {goods[profiles[j].export]} · Trust {s.relations[j]}
                  </small>
                </span>
              </button>
              <button
                disabled={
                  i !== g.player || trading || t.war || (!accept && s.cash < 30)
                }
                onClick={() => change((g) => negotiate(g, i, j))}
              >
                {trading
                  ? s.expires[j] - g.turn + " mo"
                  : t.war
                    ? "Dispute"
                    : accept
                      ? "Trade"
                      : "Envoy $30"}
              </button>
            </div>
            <details>
              <summary>
                {t.war
                  ? "In conflict"
                  : t.truce > g.turn
                    ? "Truce until " + date(t.truce)
                    : t.union
                      ? "Political union"
                      : t.alliance
                        ? "Allied"
                        : s.relations[j] < 30
                          ? "Rivalry"
                          : "Negotiate"}{" "}
                · {t.disputes} disputes
              </summary>
              <small>
                Trade score {willingness(g, i, j)}/65 from trust, cooperation,
                leadership and diplomats.
              </small>
              {(["Conference", "Alliance", "Union", "Peace"] as Deal[]).map(
                (d) => {
                  const offer = terms(g, i, j, d);
                  return (
                    <button
                      key={d}
                      className="line"
                      disabled={i !== g.player || !!offer.reason}
                      onClick={() => change((g) => propose(g, i, j, d))}
                    >
                      <span>
                        {d} · ${offer.price + offer.counter}
                        <small>{benefits[d]}</small>
                        <small>
                          {offer.reason ||
                            (offer.counter
                              ? "Counteroffer includes $" +
                                offer.counter +
                                " compensation"
                              : "Accepted at stated terms")}
                        </small>
                      </span>
                    </button>
                  );
                },
              )}
              <small>
                Accord score {terms(g, i, j, "Alliance").score} includes
                compatibility +{terms(g, i, j, "Alliance").compatibility},
                reputation +{Math.floor(s.reputation / 5)} and disputes −
                {2 * t.disputes}. Alliance needs 85, union 105. Concessions cost
                $3 per missing point.
              </small>
            </details>
          </div>
        );
      })}
    </>
  );
}
export function Herald() {
  const { g } = useGame(),
    [issue, select] = useState<number | null>(null),
    [mine, filter] = useState(false);
  const turn = issue ?? g.turn;
  const articles = g.news
    .filter(
      (n) =>
        n.turn === turn &&
        (!mine || n.faction === g.player || n.other === g.player),
    )
    .reverse()
    .sort(
      (a, b) =>
        Number(
          b.kind === "election" || b.kind === "crisis" || b.kind === "military",
        ) -
        Number(
          a.kind === "election" || a.kind === "crisis" || a.kind === "military",
        ),
    );
  return (
    <div className="herald">
      <div className="below">
        <select
          aria-label="Newspaper issue"
          value={issue ?? "latest"}
          onChange={(e) =>
            select(e.target.value === "latest" ? null : +e.target.value)
          }
        >
          <option value="latest">Current issue</option>
          {Array.from({ length: g.turn + 1 }, (_, k) => (
            <option key={k} value={g.turn - k}>
              {date(g.turn - k)}
            </option>
          ))}
        </select>
        {g.player >= 0 && (
          <button onClick={() => filter(!mine)}>
            {mine ? "Show all" : "Domestic"}
          </button>
        )}
      </div>
      <section className="paper">
        <h1>The Western Herald</h1>
        <div className="dateline">
          {date(turn)} · Regional edition · No. {turn + 1}
        </div>
        {articles.length === 0 && <p>No reports filed for this edition.</p>}
        <div className="columns">
          {articles.map((n, k) => (
            <article key={k}>
              <small>
                <Flag i={n.faction} />
                {F[n.faction].name} • {n.kind}
              </small>
              {k === 0 && (
                <img
                  className="editionArt"
                  alt=""
                  src={fieldArt(
                    (
                      {
                        election: "election",
                        relations: "diplomacy",
                        construction: "industry",
                        economy: "expansion",
                      } as Record<string, string>
                    )[n.kind] ?? "press",
                  )}
                />
              )}
              <h2>{n.title}</h2>
              <p>{n.body}</p>
              {n.place && (
                <button onClick={() => inspect(n.place!)}>
                  View {g.land[n.place].name}
                </button>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
