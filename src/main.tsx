import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  FolderOpen,
  Globe2,
  Minus,
  Plus,
  ChevronsRight,
  Eye,
  Landmark,
  Coins,
  Shield,
  Users,
  Handshake,
  ScrollText,
  Save,
  Menu,
  ChevronRight,
  Info,
  Play,
  Pause,
  ArrowLeft,
  Radio,
  Monitor,
  MapPin,
  CalendarDays,
  TriangleAlert,
  Flag as BannerIcon,
} from "lucide-react";
import { Atlas } from "./Map";
import { Eagle, Flag, Banner } from "./art";
import { factions as F, regions, roles, buildings } from "./data";
import { events } from "./events";
import {
  date,
  ledger,
  local,
  buildCost,
  hire,
  recruit,
  aid,
  build,
  assign,
  held,
  negotiate,
  respond,
  capital,
  defense,
  attackPower,
  contest,
  revenue,
  power,
  willingness,
  type Game,
  type Province,
} from "./engine";
import {
  useGame,
  set,
  open,
  inspect,
  start,
  change,
  save,
  read,
  hasLegacySave,
  load,
  next,
  type Panel,
} from "./store";
import { Portrait, LeaderFile, PoliticsReport, FocusReport } from "./Command";
import { ageAt, defaultSeed } from "./calendar";
import { describeEffect } from "./focus";
import "./west.css";

const nav = [
  ["Government", Landmark],
  ["Economy", Coins],
  ["National Focus", BannerIcon],
  ["Military", Shield],
  ["Personnel", Users],
  ["Diplomacy", Handshake],
  ["History", ScrollText],
] as const;
const icons = {
  ...Object.fromEntries(nav),
  "Campaign Setup": Globe2,
  Province: MapPin,
  "Field Manual": BookOpen,
  "Load Game": FolderOpen,
  "Save Game": Save,
  "Main Menu": Menu,
  System: Monitor,
};
const signed = (n: number) => (n > 0 ? "+" : "") + n;
function Setup() {
  const { choice, seed, g } = useGame();
  return (
    <>
      <Banner />
      <div className="setupBody">
        <div className="setupTitle">
          <h3>Select faction</h3>
          <label>
            Seed{" "}
            <input
              aria-label="Seed"
              inputMode="numeric"
              value={seed}
              placeholder={String(defaultSeed)}
              maxLength={6}
              onChange={(e) =>
                set({ seed: e.target.value.replace(/[^0-9]/g, "") })
              }
            />
          </label>
        </div>
        <div className="scenarioDate">
          The Fracture of 2026 <span>{date(0)}</span>
        </div>
        <div className="inset list">
          {F.map((f, i) => (
            <button
              key={i}
              aria-pressed={choice === i}
              onClick={() => set({ choice: i })}
              onDoubleClick={() => open("Government", i)}
            >
              <Flag i={i} />
              <span className="factionName">
                <b>{f.name}</b>
                <small>{g.states[i].politics.leader.name}</small>
              </span>
              <Portrait
                src={g.states[i].politics.leader.portrait}
                className="pickerPortrait"
              />
            </button>
          ))}
        </div>
        <div className="below">
          <button
            className={choice === -1 ? "active" : ""}
            onClick={() => set({ choice: -1 })}
          >
            <Eye />
            Observer Mode
          </button>
          <button
            disabled={choice < 0}
            onClick={() => open("Government", choice)}
          >
            <Info />
            Faction Info
          </button>
        </div>
        <button className="primary wide" onClick={() => start(choice)}>
          {choice < 0 ? "Start Observation" : "Begin Campaign"}
          <ChevronsRight />
        </button>
      </div>
    </>
  );
}
function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="row">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  );
}
function Actions({ p, g }: { p: Province; g: Game }) {
  const [job, choose] = useState(roles[0]);
  const i = p.owner,
    s = g.states[i],
    r = regions[p.r],
    jobs = Array.from(new Set([...roles, ...r.slice(4)]));
  const role = jobs.includes(job) ? job : jobs[0];
  return (
    <>
      <h3>Construction</h3>
      {buildings.map((b, k) => (
        <button
          className="line"
          key={b}
          disabled={p.levels[k] >= 3 || s.cash < buildCost(g, p, k)}
          onClick={() => change(() => build(g, i, p, k))}
        >
          <span>
            {k ? b : r[2]} · Lv {p.levels[k]}
            <small>
              {["+9 base output", "+1 order / mo", "+2 defense"][k]}
            </small>
          </span>
          <b>{p.levels[k] >= 3 ? "MAX" : "$" + buildCost(g, p, k)}</b>
        </button>
      ))}
      <h3>Recruitment & relief</h3>
      <button
        className="line"
        disabled={s.cash < 65 || p.units >= 6}
        onClick={() => change(() => recruit(g, i, p))}
      >
        Recruit {r[3]} ({p.units}/6)<b>$65</b>
      </button>
      <div className="below">
        <select
          aria-label="Profession"
          value={role}
          onChange={(e) => choose(e.target.value)}
        >
          {jobs.map((j) => (
            <option key={j}>{j}</option>
          ))}
        </select>
        <button
          disabled={s.cash < 80 || local(g, p).length >= 3}
          onClick={() => change(() => hire(g, i, p, role))}
        >
          Hire · $80
        </button>
      </div>
      <button
        className="line"
        disabled={s.cash < 45 || p.order >= 100}
        onClick={() => change(() => aid(g, i, p))}
      >
        Public relief (+18 order)<b>$45</b>
      </button>
      <button className="line" onClick={() => open("Personnel", i)}>
        Specialists ({local(g, p).length}/3) <ChevronRight />
      </button>
    </>
  );
}
function County() {
  const { g, id } = useGame(),
    p = g.land[id],
    i = g.player,
    r = regions[p.r],
    own = p.owner === i;
  const force = i >= 0 ? attackPower(g, i, p) : 0;
  return (
    <>
      <button className="line" onClick={() => open("Government", p.owner)}>
        <Flag i={p.owner} />
        {F[p.owner].name}
        <ChevronRight />
      </button>
      <h2>
        {p.name}
        {id === "32510" ? "" : " County"}
      </h2>
      <div className="paper">
        <Row label={r[0]}>{r[1]}</Row>
        <Row label="Population">{p.pop.toLocaleString("en-US")},000</Row>
        <Row label={"Output $" + p.output + " · Dev " + p.dev}>
          Tax ${revenue(g, p)}/mo
        </Row>
        <Row label={"Public order " + p.order + "%"}>
          Defense {defense(g, p)}
        </Row>
      </div>
      {own ? (
        <Actions p={p} g={g} />
      ) : (
        <>
          <h3>Regional assets</h3>
          <p>
            {r[2]} · Lv {p.levels[0]}
            <br />
            {r[3]} × {p.units}
            <br />
            {r.slice(4).join(" / ")}
          </p>
          {i >= 0 ? (
            <>
              <button className="line" onClick={() => open("Diplomacy", i)}>
                Diplomacy <Handshake />
              </button>
              {capital(p) ? (
                <p>Capital protected by charter.</p>
              ) : g.states[i].trade.includes(p.owner) ? (
                <p>Trade pact protects this territory.</p>
              ) : (
                <>
                  <p>
                    Border strength {force}. Requires adjacent units or a
                    commander. Contests risk failure and damage relations.
                  </p>
                  <button
                    className="wide"
                    disabled={!force || g.states[i].cash < 95}
                    onClick={() => change(() => contest(g, i, p))}
                  >
                    Contest control · $95
                  </button>
                </>
              )}
            </>
          ) : null}
        </>
      )}
    </>
  );
}
function Dossiers({ g, i }: { g: Game; i: number }) {
  const [who, pick] = useState("");
  const s = g.states[i],
    people = [...s.people, ...s.retired];
  const leaders = [s.politics.leader, ...s.politics.former];
  const leader = leaders.find((candidate) => candidate.id === who);
  const c = people.find((candidate) => candidate.id === who) ?? people[0];
  const retired = s.retired.includes(c);
  const bonus = power(c);
  const effect: Record<string, string> = {
    Engineer: "Construction −$" + bonus * 5,
    Administrator: "Order +" + bonus + " / mo",
    Physician: "Order +" + bonus + " and population +" + bonus + "k / mo",
    Commander: "Strength +" + bonus,
    Diplomat: "Trade acceptance +" + bonus * 4,
  };
  return (
    <>
      <select
        className="wide"
        aria-label="Character"
        value={leader?.id ?? c.id}
        onChange={(e) => pick(e.target.value)}
      >
        <optgroup label="Executive records">
          {leaders.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ·{" "}
              {p === s.politics.leader ? "In office" : "Former leader"}
            </option>
          ))}
        </optgroup>
        <optgroup label="Specialist roster">
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {s.retired.includes(p) ? "Retired" : p.job}
            </option>
          ))}
        </optgroup>
      </select>
      {leader ? (
        <LeaderFile c={leader} g={g} i={i} />
      ) : (
        <>
          <div className="paper dossier">
            <div className="personHeader">
              <Portrait src={c.portrait} name={c.name} />
              <div>
                <small>
                  {retired ? "RETIRED" : c.kind.toUpperCase()} · {c.id}
                </small>
                <h2>{c.name}</h2>
                <Row label={c.job}>Age {ageAt(c.born, g.turn)}</Row>
                <small>Born {c.born}</small>
              </div>
            </div>
            <p>{c.bio}</p>
            <Row label="Birthplace">{c.home}</Row>
            <Row label="Experience">{c.xp} XP</Row>
            <p>{c.traits.join(" • ")}</p>
            Base output +
            {bonus * (["Merchant", "Scientist"].includes(c.job) ? 4 : 3)}
            <br />
            {effect[c.job]}
            <h3>Career record</h3>
            {c.history.map((h, k) => (
              <small key={k}>
                {date(h.turn)} · {h.text}
              </small>
            ))}
          </div>
          {!retired && (
            <>
              <h3>Assignment</h3>
              <select
                className="wide"
                aria-label="Assigned province"
                disabled={g.player !== i}
                value={c.at}
                onChange={(e) =>
                  change(() => assign(g, i, c, g.land[e.target.value]))
                }
              >
                {held(g, i).map((p) => (
                  <option
                    value={p.id}
                    disabled={p.id !== c.at && local(g, p).length >= 3}
                    key={p.id}
                  >
                    {p.name} ({local(g, p).length}/3)
                  </option>
                ))}
              </select>
              <button className="line" onClick={() => inspect(c.at)}>
                Inspect {g.land[c.at].name}
                <ChevronRight />
              </button>
            </>
          )}
        </>
      )}
    </>
  );
}
function Reports() {
  const { g, view: i, panel, seed } = useGame(),
    f = F[i],
    s = g.states[i],
    ps = held(g, i),
    account = ledger(g, i);
  return (
    <>
      {g.player === -2 ? (
        <button className="line" onClick={() => open("Campaign Setup")}>
          <ArrowLeft />
          Campaign Setup
        </button>
      ) : null}
      <div className="identity">
        <Flag i={i} />
        <select
          aria-label="Government"
          value={i}
          onChange={(e) => {
            if (g.player === -2) set({ choice: +e.target.value });
            open(panel, +e.target.value);
          }}
        >
          {F.map((f, j) => (
            <option key={j} value={j}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
      {panel === "Government" && (
        <>
          <div className="paper">
            <Row label="Capital">{f.city}</Row>
            <Row label="Treasury">
              ${s.cash} ({signed(account.net)}/mo)
            </Row>
            <Row label="Provinces">{ps.length}</Row>
            <Row label="Campaign seed">
              {g.player === -2 ? Number(seed || defaultSeed) : g.seed}
            </Row>
            <p>{f.focus}</p>
          </div>
          <div className="below">
            {g.player === -2 ? (
              <button onClick={() => start(i)}>Play as {f.city}</button>
            ) : (
              <button onClick={() => inspect(f.cap)}>
                {i === g.player ? "Manage" : "Inspect"} {f.city}
              </button>
            )}
            <button onClick={() => open("National Focus", i)}>
              Focus tree
            </button>
          </div>
          <PoliticsReport g={g} i={i} />
          <h3>AI policy profile · fictional</h3>
          {Object.entries({
            Investment: f.economy,
            Cooperation: f.cooperation,
            Risk: f.risk,
            Centralization: f.central,
          }).map(([a, b]) => (
            <Row key={a} label={a}>
              <meter min="0" max="10" value={b} /> {b}
            </Row>
          ))}
          {g.player !== -2 && (
            <>
              <h3>Provinces</h3>
              {ps.map((p) => (
                <button
                  key={p.id}
                  className="line"
                  onClick={() => inspect(p.id)}
                >
                  {p.name}
                  <small>{p.order}% order</small>
                </button>
              ))}
            </>
          )}
        </>
      )}
      {panel === "Economy" && (
        <>
          <div className="paper">
            <Row label="Treasury">${s.cash}</Row>
            <Row label="Provincial taxes">{signed(account.tax)}</Row>
            <Row label="Trade">{signed(account.trade)}</Row>
            <Row label="Permanent policy income">{signed(account.policy)}</Row>
            <Row label="Event effects">{signed(account.extra)}</Row>
            <Row label="Upkeep">−{account.upkeep}</Row>
            <hr />
            <Row label="Monthly balance">{signed(account.net)}</Row>
          </div>
          {s.bonuses.map((b, j) => (
            <p key={j}>
              {b.name} • {signed(b.income)} for {b.until - g.turn} mo
            </p>
          ))}
          <h3>Tax receipts</h3>
          {ps.map((p) => (
            <button key={p.id} className="line" onClick={() => inspect(p.id)}>
              {p.name}
              <b>${revenue(g, p)}</b>
            </button>
          ))}
        </>
      )}
      {panel === "Military" && (
        <>
          <p>
            Regional units add 2 strength and support order. Contest adjacent
            foreign provinces from the map. Upkeep $5 per unit.
          </p>
          {ps.map((p) => (
            <button className="line" key={p.id} onClick={() => inspect(p.id)}>
              <span>
                {regions[p.r][3]}
                <small>
                  {p.name} · Defense {defense(g, p)}
                </small>
              </span>
              × {p.units}
            </button>
          ))}
        </>
      )}
      {panel === "National Focus" && <FocusReport key={i} g={g} i={i} />}
      {panel === "Personnel" && <Dossiers key={i} g={g} i={i} />}
      {panel === "Diplomacy" && (
        <>
          <p>
            Trade adds $14/month to both treasuries and protects borders for 24
            months. Send envoys to improve relations by 20.
          </p>
          {F.map((other, j) => {
            const pact = s.trade.includes(j),
              ok = willingness(g, i, j) >= 65;
            return j === i ? null : (
              <div className="partner" key={j}>
                <button onClick={() => open("Government", j)}>
                  <Portrait
                    src={g.states[j].politics.leader.portrait}
                    className="diplomaticPortrait"
                  />
                  <span>
                    {other.name}
                    <small>
                      {g.states[j].politics.leader.name} · {s.relations[j]}/100
                    </small>
                  </span>
                </button>
                <button
                  disabled={i !== g.player || pact || (!ok && s.cash < 30)}
                  onClick={() => change(() => negotiate(g, i, j))}
                >
                  {pact
                    ? s.expires[j] - g.turn + " mo"
                    : ok
                      ? "Trade"
                      : "Envoy $30"}
                </button>
              </div>
            );
          })}
        </>
      )}
    </>
  );
}
function History() {
  const { g } = useGame();
  const [mine, filter] = useState(g.player >= 0);
  return (
    <>
      {g.player >= 0 && (
        <button className="wide" onClick={() => filter(!mine)}>
          {mine ? "Showing domestic • Show all" : "Showing all • Show domestic"}
        </button>
      )}
      <div className="paper history">
        {g.log
          .filter((l) => !mine || l.ids.includes(g.player))
          .map((l, n) => (
            <div className="logEntry" key={n}>
              {l.portrait && <Portrait src={l.portrait} />}
              <p>
                <b>{date(l.turn)}</b>
                <br />
                {l.message}
              </p>
            </div>
          ))}
      </div>
    </>
  );
}
function Contents() {
  const { panel, g, message } = useGame();
  const slot = panel === "Load Game" || panel === "Save Game" ? read() : null;
  switch (panel) {
    case "Campaign Setup":
      return <Setup />;
    case "Province":
      return <County />;
    case "History":
      return <History />;
    case "Main Menu":
      return (
        <>
          <p>Return to faction selection? Unsaved progress will be lost.</p>
          <button className="wide" onClick={() => start(-2)}>
            New campaign
          </button>
        </>
      );
    case "System":
      return (
        <>
          {(
            ["Save Game", "Load Game", "Field Manual", "Main Menu"] as Panel[]
          ).map((p) => (
            <button className="line" key={p} onClick={() => open(p)}>
              {p}
              <ChevronRight />
            </button>
          ))}
        </>
      );
    case "Save Game":
    case "Load Game":
      return (
        <>
          <h3>Local archive</h3>
          <div className="paper">
            {slot ? (
              <>
                {F[slot.player]?.name ?? "Observer"} • {date(slot.turn)}
              </>
            ) : (
              "No saved campaign on this browser."
            )}
          </div>
          {hasLegacySave() && (
            <p>
              The v0.1 save is preserved in its original slot. The Fracture of
              2026 requires a new campaign.
            </p>
          )}
          {panel === "Load Game" ? (
            <>
              <p>{g.player !== -2 && "Restoring replaces current progress."}</p>
              <button
                className="wide"
                disabled={!slot}
                onClick={() => slot && load(slot)}
              >
                Restore campaign
              </button>
            </>
          ) : (
            <>
              <p>{message}</p>
              <button className="wide" onClick={save}>
                {slot ? "Overwrite save" : "Save campaign"}
              </button>
            </>
          )}
        </>
      );
    case "Field Manual":
      return (
        <div className="paper">
          <h2>Field Manual</h2>
          <p>
            December 25, 2026. Federal authority has fractured in this scenario.
            Guide one of nine successor states or observe their rise in this
            fictional sandbox.
          </p>
          <h3>Command</h3>
          <p>
            Drag to pan, pinch or scroll to zoom. Gold stars mark capitals.
            Choose a county or select it under Government. Minimize a window
            with the minus button.
          </p>
          <h3>The monthly cycle</h3>
          <p>
            Invest treasury funds in industry for revenue, civic halls for
            order, or garrisons for defense. Each level adds development and
            costs $1/month. Low order reduces taxes. Debt causes unrest and unit
            losses.
          </p>
          <p>
            Hire specialists ($4/month) to boost production. Assign them in
            Personnel. Experience and new traits strengthen their effects.
          </p>
          <p>
            Use Diplomacy to secure trade, or recruit units in bordering
            provinces and contest a neighbor. Attack plus 0–6 must beat defense
            plus 0–4. Capitals cannot change hands.
          </p>
          <p>
            End Turn collects the balance and advances all governments. Respond
            to bulletins before continuing. Save manually from the toolbar.
          </p>
        </div>
      );
    default:
      return <Reports />;
  }
}
function Window() {
  const { panel, mini, g } = useGame();
  const Icon = icons[panel as keyof typeof icons] ?? Globe2;
  const back = g.player === -2 && panel !== "Campaign Setup";
  return (
    <aside className={"window metal " + (mini ? "mini" : "")}>
      <div className="title">
        <Icon />
        {panel}
        <button
          aria-label={mini ? "Expand" : "Minimize"}
          onClick={() => set({ mini: !mini })}
        >
          {mini ? <Plus /> : <Minus />}
        </button>
      </div>
      {!mini && (
        <div
          className={panel === "Campaign Setup" ? "scroll" : "scroll content"}
          key={panel}
        >
          {back && panel !== "Government" && (
            <button className="line" onClick={() => open("Campaign Setup")}>
              <ArrowLeft />
              Campaign Setup
            </button>
          )}
          <Contents />
        </div>
      )}
    </aside>
  );
}
function Bulletin() {
  const { g } = useGame(),
    e = events[g.pending!],
    political = g.states[g.player].politics;
  return (
    <div className="shade">
      <section className="metal dialog" role="dialog" aria-modal="true">
        <div className="title">
          <Radio /> WESTNET • Priority Bulletin
        </div>
        <div className="content">
          <h3>{date(g.turn)} / Executive decision</h3>
          <div className="paper">
            <div className="personHeader">
              <Portrait
                src={political.leader.portrait}
                name={political.leader.name}
              />
              <div>
                <small>ALTERNATE TIMELINE · {political.leader.name}</small>
                <h2>{e.title}</h2>
              </div>
            </div>
            <p>{e.body}</p>
            {e.title === "The First Mandate" && (
              <p>
                <b>Election results</b>
                <br />
                {political.parties
                  .map((name, i) => name + " " + political.seats[i])
                  .join(" · ")}
              </p>
            )}
          </div>
          {e.options.map((o, k) => (
            <button
              key={k}
              className="line"
              onClick={() => change(() => respond(g, k))}
            >
              <span>
                {o.label}
                <small>
                  {signed(o.cash)} treasury · {signed(o.order)} order
                  {Boolean(o.income) &&
                    " · " + signed(o.income) + "/mo for 12 mo"}
                  {o.next && " · Follow-up"}
                  {o.policy && (
                    <small>
                      Policy effects · {describeEffect(o.policy)}
                    </small>
                  )}
                  {o.newParty && <small>Forms the {o.newParty} caucus</small>}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
          <small>
            Order affects every owned province. Costs may incur debt.
          </small>
        </div>
      </section>
    </div>
  );
}
function App() {
  const { g, view, id, panel, choice, message, focus, speed } = useGame();
  const setup = g.player === -2,
    observer = g.player === -1;

  useEffect(() => {
    if (observer && speed) {
      const n = setInterval(next, 1800 / speed);
      return () => clearInterval(n);
    }
  }, [observer, speed]);
  const me = g.player >= 0 ? g.player : view;
  function select(s: string) {
    if (setup) {
      set({ choice: g.land[s].owner });
      open("Government", g.land[s].owner);
    } else inspect(s, false);
  }
  return (
    <>
      <header inert={g.pending !== null}>
        <div className="brand">
          <Eagle />
          WESTNET
        </div>
        {setup ? (
          <>
            <span className="sub">Geopolitical Command System</span>
            <div className="online">
              <i />
              System Online
            </div>
            <button onClick={() => open("Field Manual")}>
              <BookOpen />
              Field Manual
            </button>
            <button onClick={() => open("Load Game")}>
              <FolderOpen />
              Load Game
            </button>
          </>
        ) : (
          <>
            <nav>
              {nav.map(([p, I]) => (
                <button
                  key={p}
                  title={p}
                  className={panel === p ? "current" : ""}
                  onClick={() => open(p, me)}
                >
                  <I />
                  <span>{p}</span>
                </button>
              ))}
            </nav>
            <button title="Save Game" onClick={() => open("Save Game")}>
              <Save />
            </button>
            <button title="Menu" onClick={() => open("System")}>
              <Menu />
            </button>
          </>
        )}
      </header>
      <main inert={g.pending !== null}>
        <Atlas
          key={g.player}
          game={g}
          select={select}
          id={panel === "Province" ? id : ""}
          choice={choice}
          focus={focus}
        />
        <Window />
        {!setup && (
          <div className="turn metal">
            <div className="turnInfo">
              <b>
                {observer ? <CalendarDays /> : <Flag i={me} />}
                {date(g.turn)}
              </b>
              {observer ? (
                <small>Observer Mode</small>
              ) : (
                <small>
                  ${g.states[me].cash} ({signed(ledger(g, me).net)}/mo)
                </small>
              )}
            </div>
            {observer ? (
              <>
                <button
                  className="primary"
                  onClick={() => set({ speed: speed ? 0 : 1 })}
                >
                  {speed ? <Pause /> : <Play />}
                  {speed ? "Pause" : "Play"}
                </button>
                <select
                  aria-label="Speed"
                  value={speed}
                  onChange={(e) => set({ speed: +e.target.value })}
                >
                  {[0, 1, 2, 4, 8].map((n) => (
                    <option value={n} key={n}>
                      {n ? n + "×" : "Off"}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <button className="primary" onClick={next}>
                End Turn
                <ChevronsRight />
              </button>
            )}
          </div>
        )}
      </main>
      <footer>
        <span>
          <Monitor />
          WESTNET v0.2
        </span>
        <span className="status">
          {setup ? (
            <>
              <BannerIcon />
              {choice < 0 ? "Observer Mode" : F[choice].name} selected
            </>
          ) : (
            <>
              {g.states[me].cash < 0 ? <TriangleAlert /> : <Radio />}
              {message || F[view].name + " • " + panel}
            </>
          )}
        </span>
        <span id="coords">38.00° N 118.00° W</span>
      </footer>
      {g.pending !== null && <Bulletin />}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
