import { staffArt } from "./fieldArt";
import {
  seedTowns,
  settleTowns,
  summerFire,
  incidentFor,
  type TownState,
} from "./world";
import { eligible, openingTitles } from "./chronicles";
import {
  profiles,
  goods,
  newWest,
  regionalName,
  stationed,
  rating,
  nameOf,
  treaty,
  pair,
  publish,
  supply,
  balance,
  shortage,
  commitGoal,
  achievements,
  exchange,
  type Dispatch,
  type Formation,
  type Treaty,
  type Officer,
} from "./west";
import atlas from "./atlas.json";
import {
  buildings,
  factions as F,
  names,
  region,
  regions,
  roles,
  surnames,
  traits,
} from "./data";
import { events } from "./events";
import { date, ageAt, birthday, campaignDay, defaultSeed } from "./calendar";
import {
  initialPolitics,
  leadershipEffect,
  fictionalPortrait,
  type Character,
  type Leader,
  type Politics,
} from "./politics";
import { focusTrees, type PolicyEffect } from "./focus";
export { date } from "./calendar";
export type Person = Officer & {
  home: string;
  job: string;
  xp: number;
  at: string;
};
type State = ReturnType<typeof newWest> & {
  cash: number;
  politics: Politics;
  completed: string[];
  focus: { id: string; ends: number } | null;
  policyIncome: number;
  retired: Person[];
  people: Person[];
  relations: number[];
  trade: number[];
  expires: number[];
  cool: number[];
  due: { turn: number; index: number }[];
  bonuses: { until: number; income: number; name: string }[];
};
export type Province = {
  id: string;
  name: string;
  links: string[];
  owner: number;
  r: number;
  pop: number;
  output: number;
  dev: number;
  order: number;
  levels: number[];
};
export type Game = {
  version: 3;
  towns?: Record<string, TownState>;
  news: Dispatch[];
  treaties: Record<string, Treaty>;
  nextUnit: number;
  nextPerson: number;
  seed: number;
  rng: number;
  turn: number;
  player: number;
  states: State[];
  land: Record<string, Province>;
  log: { turn: number; message: string; ids: number[]; portrait?: string }[];
  pending: number | null;
};
const clamp = (x: number, max = 100) => Math.min(max, Math.max(0, x));
const random = (g: Game) =>
  (g.rng = (Math.imul(1664525, g.rng) + 1013904223) >>> 0) / 4294967296;
const roll = (g: Game, n: number) => Math.floor(random(g) * n);
const pick = <T>(g: Game, x: T[]) => x[roll(g, x.length)];
export const held = (g: Game, i: number) =>
  Object.values(g.land).filter((p) => p.owner === i);
function log(
  g: Game,
  i: number,
  msg: string,
  j?: number,
  portrait = g.states[i].politics.leader.portrait,
) {
  g.log.unshift({
    turn: g.turn,
    message: F[i].name + " • " + msg,
    portrait,
    ids: j === undefined ? [i] : [i, j],
  });
  g.log.length = Math.min(800, g.log.length);
}
export function create(player = -1, seed = defaultSeed): Game {
  const g: Game = {
    version: 3,
    news: [],
    treaties: {},
    nextUnit: 1,
    nextPerson: 1,
    seed,
    rng: seed,
    turn: 0,
    player,
    land: {},
    states: [],
    log: [],
    pending: null,
  };
  g.states = F.map((_, i) => ({
    ...newWest(i),
    politics: initialPolitics(i),
    completed: [],
    focus: null,
    policyIncome: 0,
    retired: [],
    cash: 400,
    people: [],
    trade: [],
    expires: F.map(() => 0),
    relations: F.map(() => 45),
    cool: events.map(() => 0),
    due: [],
    bonuses: [],
  }));
  for (const { id, name, links } of atlas.provinces) {
    const r = region(id),
      cap = F[r].cap === id;
    g.land[id] = {
      id,
      name,
      links,
      owner: r,
      r,
      pop: cap ? 620 + roll(g, 600) : 30 + roll(g, 300),
      output: cap ? 23 : 4 + roll(g, 7),
      dev: cap ? 4 : 1 + roll(g, 3),
      order: 65 + roll(g, 25),
      levels: buildings.map(() => 0),
    };
  }
  F.forEach((f, i) => {
    const p = g.land[f.cap];
    g.states[i].people.push(newSpecialist(g, p, regions[i][4], "fictional"));
    for (let j = 0; j < i; j++)
      g.treaties[pair(i, j)] = {
        alliance: false,
        union: false,
        war: false,
        truce: 0,
        disputes: 0,
        conference: -6,
        since: 0,
      };
    for (let n = 0; n < 2; n++) muster(g, i, p);
    for (const j of neighbors(g, i)) {
      g.states[i].relations[j] = 42 + F[i].cooperation + F[j].cooperation;
    }
  });
  g.log = [
    {
      turn: 0,
      message:
        "Federal authority dissolved. Nine governments proclaim sovereignty.",
      ids: F.map((_, i) => i),
    },
  ];
  if (player !== -2)
    F.forEach((_, i) => {
      const intro = events.findIndex((e) => e.title === openingTitles[i]);
      if (i === player) g.pending = intro;
      else resolve(g, i, intro, F[i].cooperation >= 6 ? 0 : 1);
    });
  if (player !== -2) seedTowns(g);
  return g;
}
export const power = (c: Person) =>
  1 + Math.min(4, Math.floor(c.xp / 24)) + c.traits.length;
export const local = (g: Game, p: Province) =>
  g.states[p.owner].people.filter((c) => c.at === p.id);
const strength = (g: Game, p: Province, job: string) =>
  local(g, p).reduce((n, c) => n + (c.job === job ? power(c) : 0), 0);
export const revenue = (g: Game, p: Province) =>
  Math.floor(
    (p.output +
      Math.floor(p.pop / 200) +
      p.dev +
      p.levels[0] * 6 +
      local(g, p).reduce(
        (n, c) =>
          n + power(c) * (["Scientist", "Merchant"].includes(c.job) ? 4 : 3),
        0,
      )) *
      (0.42 + p.order * 0.007),
  );
export function ledger(g: Game, i: number) {
  const s = g.states[i],
    ps = held(g, i);
  const tax = ps.reduce((n, p) => n + revenue(g, p), 0),
    trade = s.trade.length * 14,
    extra = s.bonuses.reduce((n, b) => n + b.income, 0),
    policy = s.policyIncome;
  const upkeep =
    ps.reduce((n, p) => n + 4 + p.levels.reduce((a, b) => a + b * 3, 0), 0) +
    s.army.reduce((n, u) => n + profiles[u.r].maintenance, 0) +
    s.people.length * 5;
  const risk = shortage(g, i) >= 0;
  const reserve = Math.floor(Math.max(0, s.cash - 300) * 0.12);
  const adjustment =
    profiles[i].bonus +
    (risk ? -Math.round(tax * 0.38) : s.cycle === "Expansion" ? 10 : 0);
  const net = tax + trade + extra + policy + adjustment - upkeep - reserve;
  return { tax, trade, extra, policy, upkeep, reserve, adjustment, net };
}
export function buildCost(g: Game, p: Province, k: number) {
  return Math.max(30, 100 + 65 * p.levels[k] - 5 * strength(g, p, "Engineer"));
}
export function build(g: Game, i: number, p: Province, k: number) {
  const cost = buildCost(g, p, k);
  if (
    p.owner !== i ||
    !buildings[k] ||
    p.levels[k] >= 3 ||
    g.states[i].cash < cost ||
    g.states[i].projects.some((q) => q.at === p.id && q.kind === "build")
  )
    return;
  const s = g.states[i];
  s.cash -= cost;
  const months = s.stock[3] >= 4 ? 2 : 4;
  if (months === 2) s.stock[3] -= 4;
  s.projects.push({
    at: p.id,
    kind: "build",
    item: k,
    ends: g.turn + months,
    cost,
  });
  log(g, i, "Broke ground on " + regionalName(p, k) + " in " + p.name);
  publish(
    g,
    i,
    "construction",
    regionalName(p, k) + " commissioned",
    p.name +
      " begins a " +
      months +
      "-month project at a cost of $" +
      cost +
      ".",
    { place: p.id },
  );
}
export function hire(g: Game, i: number, p: Province, job: string) {
  const s = g.states[i];
  if (
    p.owner !== i ||
    s.cash < 80 ||
    local(g, p).length >= 3 ||
    ![...roles, ...regions[p.r].slice(4)].includes(job)
  )
    return;
  s.cash -= 80;
  const c = newSpecialist(g, p, job, "generated");
  s.people.push(c);
  log(
    g,
    i,
    "Appointed " + c.name + " (" + job + ") in " + p.name,
    undefined,
    c.portrait,
  );
}
function newCharacter(g: Game, age: number): Character {
  const id = g.nextPerson++;
  return {
    id: "person-" + id,
    name: pick(g, names) + " " + pick(g, surnames),
    born: birthday(g.turn, age, roll(g, 12), 1 + roll(g, 28)),
    kind: "generated",
    portrait: fictionalPortrait(id - 1),
    bio: "",
    traits: [pick(g, traits)],
    history: [],
  };
}
function newSpecialist(
  g: Game,
  p: Province,
  job: string,
  kind: "fictional" | "generated",
): Person {
  return {
    ...newCharacter(g, 23 + roll(g, 34)),
    portrait: staffArt(job, g.nextPerson - 1),
    ...personality(g, p),
    kind,
    home: p.name,
    job,
    xp: 0,
    at: p.id,
    bio: `Trained as a ${job.toLowerCase()} in ${regions[p.r][0]} and entered public service in ${p.name}.`,
    history: [{ turn: g.turn, text: "Appointed in " + p.name }],
  };
}
export function assign(g: Game, i: number, c: Person, p: Province) {
  if (
    p.owner !== i ||
    local(g, p).length >= 3 ||
    !g.states[i].people.includes(c)
  )
    return;
  c.at = p.id;
  c.history.push({ turn: g.turn, text: "Transferred to " + p.name });
  log(g, i, c.name + " transferred to " + p.name);
}
function personality(g: Game, p: Province) {
  const staff = g.states[p.owner];
  return {
    region: p.r,
    ambition: pick(g, [
      "Earn a regional citation",
      "Train a successor",
      "Publish a field guide",
    ]),
    friend:
      staff.people[0]?.name ?? staff.army[0]?.officer.name ?? "Independent",
    xp: 0,
  };
}
function muster(g: Game, i: number, p: Province) {
  const id = g.nextUnit++,
    s = g.states[i];
  const officer = {
    ...newCharacter(g, 30 + roll(g, 27)),
    portrait: staffArt("Commander", g.nextPerson - 1),
    ...personality(g, p),
    bio: "Commissioned in " + p.name + " with the " + regions[p.r][3] + ".",
  };
  officer.history.push({ turn: g.turn, text: officer.bio });
  const u: Formation = {
    id,
    at: p.id,
    r: p.r,
    officer,
    morale: [2, 7].includes(p.r) ? 90 : 80,
    readiness: 80,
    strength: 100,
    xp: 0,
    record: [date(g.turn) + " · Formed in " + p.name],
  };
  if (!s.army.length) s.people[0].friend = officer.name;
  s.army.push(u);
  if (g.turn)
    publish(
      g,
      i,
      "military",
      nameOf(u) + " enters service",
      officer.name + " assumed command in " + p.name + ".",
      { place: p.id, person: officer.id },
    );
}
export function recruit(g: Game, i: number, p: Province) {
  const s = g.states[i];
  if (
    p.owner !== i ||
    s.cash < 65 ||
    stationed(g, p).length >= 6 ||
    s.projects.some((q) => q.at === p.id && q.kind === "recruit")
  )
    return;
  s.cash -= 65;
  s.projects.push({
    kind: "recruit",
    at: p.id,
    item: p.r,
    cost: 65,
    ends: g.turn + 2,
  });
  log(
    g,
    i,
    "Recruiting " + regions[p.r][3] + " in " + p.name + " • ready in 2 months",
  );
}
export function transfer(g: Game, i: number, u: Formation, p: Province) {
  const s = g.states[i];
  if (
    !s.army.includes(u) ||
    p.owner !== i ||
    p.id === u.at ||
    s.cash < 25 ||
    u.readiness < 35 ||
    stationed(g, p).length >= 6
  )
    return;
  s.cash -= 25;
  u.readiness -= 35;
  const old = g.land[u.at].name;
  u.at = p.id;
  u.record.push(date(g.turn) + " · Transferred from " + old + " to " + p.name);
  publish(
    g,
    i,
    "military",
    nameOf(u) + " moves to " + p.name,
    "Reassignment from " + old + " cost $25 and 35 readiness.",
    { place: p.id },
  );
  log(g, i, nameOf(u) + " reassigned to " + p.name);
}
export function reinforce(g: Game, i: number, u: Formation) {
  const s = g.states[i];
  if (
    !s.army.includes(u) ||
    s.cash < 40 ||
    s.stock[3] < 3 ||
    u.strength === 100
  )
    return;
  s.cash -= 40;
  s.stock[3] -= 3;
  u.strength = clamp(u.strength + 35);
  u.morale = clamp(u.morale + 10);
  u.record.push(date(g.turn) + " · Reinforced to " + u.strength + "%");
  log(g, i, nameOf(u) + " reinforced");
}
function progress(g: Game, i: number) {
  const s = g.states[i];
  for (const q of s.projects.filter((q) => q.ends <= g.turn)) {
    const p = g.land[q.at];
    if (q.kind === "build") {
      p.levels[q.item]++;
      p.dev++;
      const title = regionalName(p, q.item) + " opens in " + p.name;
      publish(
        g,
        i,
        "construction",
        title,
        "Development reached " +
          p.dev +
          ". " +
          regions[p.r][0] +
          " gained a level " +
          p.levels[q.item] +
          " institution.",
        { place: q.at },
      );
      log(g, i, title);
    } else if (stationed(g, p).length < 6) muster(g, i, p);
    else s.cash += q.cost;
  }
  s.projects = s.projects.filter((q) => q.ends > g.turn);
  for (const u of s.army) {
    const speed = [3, 6].includes(u.r) ? 12 : 8;
    if (s.people.some((c) => c.name === u.officer.friend && c.at === u.at))
      u.morale = clamp(u.morale + 2);
    u.readiness = clamp(u.readiness + (s.cycle === "Recession" ? -3 : speed));
    u.morale = clamp(
      u.morale + (s.cash < 0 ? -5 : s.cycle === "Recession" ? -2 : 2),
    );
    if (g.turn % 3 === 0) u.xp++;
    if (ageAt(u.officer.born, g.turn) >= 68) {
      const old = u.officer;
      old.history.push({ turn: g.turn, text: "Retired from command" });
      s.retired.push({
        ...old,
        at: u.at,
        home: regions[u.r][0],
        job: "Commander",
      });
      u.officer = {
        ...newCharacter(g, 35 + roll(g, 15)),
        ...personality(g, g.land[u.at]),
        bio: "Succeeded " + old.name + " in " + nameOf(u),
      };
      u.record.push(date(g.turn) + " · " + u.officer.bio);
      publish(
        g,
        i,
        "career",
        old.name + " retires",
        u.officer.name + " took command of " + nameOf(u) + ".",
        { person: u.officer.id },
      );
    }
    u.officer.xp++;
  }
  for (const c of [...s.people, ...s.army.map((u) => u.officer)]) {
    const colleague = s.people.find((other) => other.name === c.friend);
    const eligibleForGoal =
      c.ambition === "Train a successor"
        ? s.people.length > 1 && c.xp >= 18
        : c.ambition === "Publish a field guide"
          ? s.completed.includes("research") && c.xp >= 12
          : c.xp >= 24;
    if (eligibleForGoal && !c.history.some((h) => h.text === c.ambition)) {
      c.history.push({ turn: g.turn, text: c.ambition });
      c.traits.push("Distinguished");
      if (colleague) {
        colleague.xp += 6;
        colleague.history.push({
          turn: g.turn,
          text: "Collaborated with " + c.name + " • +6 XP",
        });
      }
      s.politics.approval = clamp(s.politics.approval + 3);
      publish(
        g,
        i,
        "career",
        c.name + " earns distinction",
        "Career goal achieved in " +
          regions[c.region][0] +
          " • " +
          c.ambition +
          ". Approval rose by up to three points.",
        { person: c.id },
      );
    }
  }
}
export function aid(g: Game, i: number, p: Province) {
  if (p.owner !== i || g.states[i].cash < 45 || p.order >= 100) return;
  g.states[i].cash -= 45;
  p.order = clamp(p.order + 18);
  log(g, i, "Relief funds sent to " + p.name);
}
function relation(g: Game, i: number, j: number, by: number) {
  g.states[j].relations[i] = g.states[i].relations[j] = clamp(
    g.states[i].relations[j] + by,
  );
}
export function willingness(g: Game, i: number, j: number) {
  return (
    g.states[i].relations[j] +
    F[j].cooperation * 4 +
    leadershipEffect(g.states[i].politics.leader).trade +
    g.states[i].people
      .filter((c) => c.job === "Diplomat")
      .reduce((a, c) => a + power(c) * 4, 0)
  );
}
export type Deal = "Conference" | "Alliance" | "Union" | "Peace";
export function terms(g: Game, i: number, j: number, deal: Deal) {
  const t = treaty(g, i, j),
    s = g.states[i];
  const compatibility = 10 - Math.abs(F[i].central - F[j].central);
  const score =
    s.relations[j] +
    compatibility +
    Math.floor(s.reputation / 5) -
    t.disputes * 2;
  const requirement =
    deal === "Union"
      ? 105
      : deal === "Alliance"
        ? 85
        : deal === "Peace"
          ? 40
          : 0;
  const price =
    deal === "Conference"
      ? 60
      : deal === "Union"
        ? 220
        : deal === "Alliance"
          ? 90
          : 0;
  const counter = Math.max(0, requirement - score) * 3;
  let reason = "";
  if (deal === "Peace" && !t.war) reason = "No active conflict";
  else if (deal !== "Peace" && t.war) reason = "Settle the conflict first";
  else if (deal === "Conference" && t.conference + 6 > g.turn)
    reason = "Next conference " + date(t.conference + 6);
  else if (deal === "Alliance" && (t.alliance || !s.trade.includes(j)))
    reason = t.alliance ? "Already allied" : "Requires active trade";
  else if (deal === "Union" && (!t.alliance || t.union || g.turn < 24))
    reason = t.union ? "Union signed" : "Requires alliance and month 24";
  else if (counter > 75 && deal !== "Peace")
    reason = "Rejected • raise trust at a conference";
  else if (s.cash < price + counter) reason = "Insufficient treasury";
  return { price, counter, reason, score, compatibility, requirement };
}
export function propose(g: Game, i: number, j: number, deal: Deal) {
  if (i === j) return;
  const offer = terms(g, i, j, deal);
  if (offer.reason) return;
  const t = treaty(g, i, j),
    s = g.states[i];
  s.cash -= offer.price + offer.counter;
  g.states[j].cash += offer.counter;
  if (deal === "Conference") {
    t.conference = g.turn;
    relation(g, i, j, 14);
    s.reputation = clamp(s.reputation + 4);
  }
  if (deal === "Peace") {
    t.war = false;
    t.truce = g.turn + 12;
    relation(g, i, j, 25);
  }
  if (deal === "Alliance") {
    t.alliance = true;
    relation(g, i, j, 10);
  }
  if (deal === "Union") {
    t.union = true;
    for (const a of [i, j]) {
      g.states[a].policyIncome += 8;
      g.states[a].capacity[profiles[a === i ? j : i].export] += 2;
    }
  }
  const headline = deal + " agreed with " + F[j].name;
  publish(
    g,
    i,
    "relations",
    headline,
    F[i].name +
      " paid $" +
      (offer.price + offer.counter) +
      (offer.counter
        ? " including $" + offer.counter + " in concessions."
        : "."),
    { other: j },
  );
  log(g, i, headline, j);
}
export function negotiate(g: Game, i: number, j: number) {
  const a = g.states[i],
    b = g.states[j];
  if (i === j || a.trade.includes(j) || treaty(g, i, j).war) return;
  if (willingness(g, i, j) < 65) {
    if (a.cash < 30) return;
    a.cash -= 30;
    relation(g, i, j, 20);
    log(g, i, "Envoys improve relations with " + F[j].name, j);
    return;
  }
  a.expires[j] = b.expires[i] = g.turn + 24;
  a.trade.push(j);
  b.trade.push(i);
  relation(g, i, j, 12);
  publish(
    g,
    i,
    "relations",
    "Trade pact with " + F[j].name,
    F[i].name +
      " and " +
      F[j].name +
      " exchange " +
      goods[profiles[i].export] +
      " and " +
      goods[profiles[j].export] +
      " for 24 months.",
    { other: j },
  );
  log(g, i, "Trade pact with " + F[j].name, j);
}
export const capital = (p: Province) => F[p.owner].cap === p.id;
export const defense = (g: Game, p: Province) =>
  2 +
  stationed(g, p).reduce((n, u) => n + rating(u), 0) +
  p.levels[2] * 2 +
  strength(g, p, "Commander") +
  Math.floor(p.order / 25);
export function attackPower(g: Game, i: number, p: Province) {
  return p.links
    .map((id) => g.land[id])
    .filter((t) => t.owner === i)
    .reduce(
      (n, t) =>
        n +
        stationed(g, t).reduce((a, u) => a + rating(u), 0) +
        strength(g, t, "Commander"),
      0,
    );
}
export function protectedBorder(g: Game, i: number, j: number) {
  if (i === j) return true;
  const t = treaty(g, i, j);
  return t.alliance || t.truce > g.turn || g.states[i].trade.includes(j);
}
export function contest(g: Game, i: number, p: Province) {
  const s = g.states[i],
    j = p.owner,
    force = attackPower(g, i, p);
  if (capital(p) || !force || s.cash < 95 || protectedBorder(g, i, j)) return;
  const t = treaty(g, i, j);
  if (!t.war) t.since = g.turn;
  t.war = true;
  t.disputes++;
  s.reputation = clamp(s.reputation - 6);
  s.cash -= 95;
  relation(g, i, j, -35);
  const attack = force + roll(g, 7),
    guard = defense(g, p) + roll(g, 5),
    win = attack > guard;
  const defenders = stationed(g, p);
  for (const u of [
    ...s.army.filter((u) => p.links.includes(u.at)),
    ...defenders,
  ]) {
    const success = defenders.includes(u) !== win;
    u.xp += success ? 5 : 2;
    u.strength = Math.max(20, u.strength - (success ? 10 : 25));
    u.morale = clamp(u.morale + (success ? 5 : -15));
    u.readiness = clamp(u.readiness - 45);
    u.record.push(
      date(g.turn) +
        " · " +
        p.name +
        (success ? " victory" : " setback") +
        " (" +
        attack +
        " vs " +
        guard +
        ")",
    );
  }
  if (win) {
    for (const c of local(g, p)) {
      c.at =
        held(g, j).find((q) => q !== p && local(g, q).length < 3)?.id ??
        F[j].cap;
      c.history.push({ turn: g.turn, text: "Displaced from " + p.name });
    }
    const loser = g.states[j];
    for (const u of defenders) {
      u.at = F[j].cap;
      u.record.push("Regrouped in " + F[j].city);
    }
    for (const q of loser.projects.filter((q) => q.at === p.id))
      loser.cash += q.cost;
    loser.projects = loser.projects.filter((q) => q.at !== p.id);
    p.owner = i;
    p.order = 40;
  } else p.order = clamp(p.order - 4);
  const result =
    (win ? "Secured " : "Failed to secure ") +
    p.name +
    " against " +
    F[j].name +
    " • " +
    attack +
    " vs " +
    guard;
  log(g, i, result, j);
  publish(
    g,
    i,
    "military",
    result,
    F[i].name +
      " spent $95. " +
      F[p.owner].name +
      " holds the province. " +
      (win ? "Defenders regrouped at their capital." : "The defenders held.") +
      " Relations fell by up to 35.",
    { place: p.id, other: j },
  );
}
export function featuredUnit(g: Game, i: number) {
  return g.states[i].army.reduce((a, b) => (a.xp >= b.xp ? a : b));
}
function resolve(g: Game, i: number, index: number, k: number) {
  const s = g.states[i],
    e = events[index],
    o = e.options[k];
  s.lastStory = g.turn;
  if (o.supply !== undefined) s.capacity[o.supply] += 2;
  if (e.commander) {
    const u = featuredUnit(g, i);
    u.officer.xp += 5;
    u.morale = clamp(u.morale + (k === 0 ? 12 : 4));
    u.officer.history.push({ turn: g.turn, text: e.title + " • " + o.label });
    u.record.push(date(g.turn) + " · " + o.label);
  }
  if (o.mentor) {
    const c = s.people[0];
    c.xp += o.mentor;
    c.history.push({ turn: g.turn, text: e.title + " • " + o.label });
    publish(
      g,
      i,
      "career",
      c.name + " • " + e.title,
      o.label + " earned " + o.mentor + " XP.",
      { person: c.id },
    );
  }
  s.cash += o.cash;
  if (o.policy) applyPolicy(g, i, o.policy);
  if (o.newParty && !s.politics.parties.includes(o.newParty)) {
    const p = s.politics,
      slot = [0, 1, 2]
        .filter((j) => j !== p.leader.party)
        .sort((a, b) => p.seats[a] - p.seats[b])[0];
    p.parties[slot] = o.newParty;
    const defectors = Math.min(5, p.seats[p.leader.party]);
    p.seats[slot] += defectors;
    p.seats[p.leader.party] -= defectors;
    log(g, i, o.newParty + " formed a caucus in the legislature");
  }
  held(g, i).forEach((p) => (p.order = clamp(p.order + o.order)));
  if (o.income)
    s.bonuses.push({ name: e.title, income: o.income, until: g.turn + 12 });
  if (o.next)
    s.due.push({
      turn: g.turn + 3,
      index: events.findIndex((x) => x.title === o.next),
    });
  s.cool[index] = g.turn + e.cooldown;
  const affected =
    held(g, i).find((p) => e.regions.includes(p.r)) ?? g.land[F[i].cap];
  const incident = incidentFor(e.title);
  publish(
    g,
    i,
    "story",
    e.title,
    F[i].name +
      " chose “" +
      o.label +
      "”. " +
      (o.next ? "A follow-up is expected in three months." : e.body),
    {
      place: affected.id,
      ...(incident
        ? { incident: { kind: incident, months: k === 0 ? 2 : 3 } }
        : {}),
    },
  );
  log(
    g,
    i,
    e.title + " — " + o.label,
    undefined,
    e.personal
      ? s.people[0].portrait
      : e.commander
        ? featuredUnit(g, i).officer.portrait
        : undefined,
  );
}
export function respond(g: Game, k: number) {
  if (g.pending === null) return;
  resolve(g, g.player, g.pending, k);
  g.pending = null;
}
function encounter(g: Game, i: number) {
  const s = g.states[i],
    ps = held(g, i);
  let index = -1;
  const war = F.some((_, j) => j !== i && treaty(g, i, j).war);
  const unrest = ps.some((p) => p.order < 60);
  s.due.sort((a, b) => a.turn - b.turn);
  if (s.due[0]?.turn <= g.turn) index = s.due.shift()!.index;
  else if (g.turn === 1 && g.player === i)
    index = events.findIndex((e) => e.title === "The Sacramento Congress");
  else if (
    g.turn - s.lastStory >= 3 ||
    (g.turn - s.lastStory >= 2 && random(g) < 0.65)
  ) {
    const weights = events.map((e, k) =>
      (e.faction === undefined || e.faction === i) &&
      eligible(e.trigger, s, g.turn, unrest, war) &&
      s.cool[k] <= g.turn &&
      (!e.winter || [11, 0, 1].includes(campaignDay(g.turn).getUTCMonth())) &&
      (!e.regions.length || ps.some((p) => e.regions.includes(p.r)))
        ? e.weight
        : 0,
    );
    if (!weights.some(Boolean)) {
      const fallback = events
        .map((e, k) => ({ e, k }))
        .filter(({ e }) => e.trigger === "any" && e.weight)
        .sort((a, b) => s.cool[a.k] - s.cool[b.k])[0];
      weights[fallback.k] = 1;
    }
    let n = random(g) * weights.reduce((a, b) => a + b, 0);
    index = weights.findIndex((w) => (n -= w) < 0);
  }
  if (index < 0) return;
  if (i === g.player) {
    g.pending = index;
    return;
  }
  const values = events[index].options.map(
    (o) =>
      o.cash * (s.cash < 125 ? 3 : 1) +
      o.order * (F[i].cooperation + 2) +
      o.income * F[i].economy +
      (o.next ? F[i].risk * 12 : 0) +
      ((o.policy?.stability ?? 0) * (100 - s.politics.stability)) / 8,
  );
  resolve(g, i, index, values[0] >= values[1] ? 0 : 1);
}
export type Agent = (game: Game, id: number) => void;
export const govern: Agent = (g, i) => {
  const s = g.states[i],
    f = F[i],
    ps = held(g, i),
    net = ledger(g, i).net;
  if (!s.focus) {
    const options = focusTrees[i].filter((f) => canFocus(g, i, f.id));
    const score = (effect: PolicyEffect) =>
      (effect.income ?? 0) * f.economy +
      (effect.relations ?? 0) * f.cooperation +
      ((effect.stability ?? 0) * (100 - s.politics.stability)) / 5 +
      ((effect.approval ?? 0) * (100 - s.politics.approval)) / 4;
    if (options.length)
      startFocus(
        g,
        i,
        options.sort((a, b) => score(b.effect) - score(a.effect))[0].id,
      );
  }
  if (g.turn >= 24 && s.goal === -1)
    commitGoal(g, i, f.cooperation >= 7 ? 0 : f.economy >= 6 ? 1 : 2);
  const partnersAtTable = F.map((_, j) => j).filter(
    (j) => j !== i && j !== g.player,
  );
  for (const j of partnersAtTable) {
    const t = treaty(g, i, j);
    if (t.war && g.turn - t.since >= 6 && !terms(g, i, j, "Peace").reason) {
      propose(g, i, j, "Peace");
      return;
    }
  }
  const flow = balance(g, i);
  const weak = flow.findIndex((x, k) => x.net < 0 && s.stock[k] < 12);
  if (weak >= 0) {
    const source = partnersAtTable.find(
      (j) =>
        !treaty(g, i, j).war &&
        !s.trade.includes(j) &&
        profiles[j].export === weak,
    );
    if (source !== undefined && s.cash >= 30) {
      negotiate(g, i, source);
      return;
    }
    const p = ps.find(
      (p) =>
        p.levels[weak + 3] < 3 &&
        !s.projects.some((q) => q.at === p.id && q.kind === "build"),
    );
    if (p && s.cash >= buildCost(g, p, weak + 3)) {
      build(g, i, p, weak + 3);
      return;
    }
    if (s.stock[weak] < 4 && s.cash >= 45) exchange(g, i, weak, true);
  }
  if (s.cash > 220 && roll(g, 22) < f.cooperation) {
    const j = partnersAtTable
      .filter((j) => s.trade.includes(j) && !treaty(g, i, j).union)
      .sort((a, b) => s.relations[b] - s.relations[a])[0];
    if (j !== undefined) {
      const deal = treaty(g, i, j).alliance ? "Union" : "Alliance";
      if (!terms(g, i, j, deal).reason) {
        propose(g, i, j, deal);
        return;
      }
      if (!terms(g, i, j, "Conference").reason) {
        propose(g, i, j, "Conference");
        return;
      }
    }
  }
  const injured = s.army.find((u) => u.strength <= 65);
  if (injured && s.cash > 100 && s.stock[3] >= 3) {
    reinforce(g, i, injured);
    return;
  }
  const worst = ps.reduce((a, b) => (a.order < b.order ? a : b));
  if (worst.order < 54 && s.cash >= 45) {
    aid(g, i, worst);
    return;
  }
  const partners = F.map((_, j) => j).filter(
    (j) =>
      j !== i &&
      j !== g.player &&
      !treaty(g, i, j).war &&
      !s.trade.includes(j) &&
      s.relations[j] > 25,
  );
  if (
    s.trade.length < 1 + Math.ceil(f.cooperation / 2) &&
    partners.length &&
    roll(g, 26) < f.cooperation
  ) {
    negotiate(
      g,
      i,
      partners.sort((a, b) => willingness(g, i, b) - willingness(g, i, a))[0],
    );
    return;
  }
  if (s.cash < 100 + (10 - f.risk) * 10) return;
  const borders = Object.values(g.land).filter(
    (p) =>
      p.owner !== i &&
      !capital(p) &&
      !protectedBorder(g, i, p.owner) &&
      attackPower(g, i, p) > 0,
  );
  if (borders.length && roll(g, 45) < f.risk) {
    const score = (p: Province) =>
      attackPower(g, i, p) -
      defense(g, p) +
      (p.r === i ? 6 : 0) -
      s.relations[p.owner] / 20;
    contest(g, i, borders.sort((a, b) => score(b) - score(a))[0]);
    return;
  }
  const frontier = ps.filter(
    (p) =>
      stationed(g, p).length < 3 &&
      p.links.some((id) => g.land[id].owner !== i),
  );
  if (net > 13 && frontier.length && roll(g, 32) < f.risk) {
    recruit(g, i, pick(g, frontier));
    return;
  }
  const candidates = ps.filter((p) => local(g, p).length < 3);
  if (candidates.length && s.people.length < ps.length && random(g) < 0.21) {
    const p = pick(g, candidates);
    hire(g, i, p, pick(g, [...roles, ...regions[p.r].slice(4)]));
    return;
  }
  const kind =
    net < 25 || roll(g, 12) < f.economy ? 0 : worst.order < 70 ? 1 : 2;
  const priorities = ps.filter(
    (p) =>
      !s.projects.some((q) => q.at === p.id && q.kind === "build") &&
      p.levels[kind] < 3 &&
      buildCost(g, p, kind) <= s.cash,
  );
  const target = priorities.sort((a, b) => a.dev - b.dev)[0];
  if (target)
    build(
      g,
      i,
      priorities.find((p) => capital(p) && roll(g, 10) < f.central) ?? target,
      kind,
    );
};
export function advance(g: Game, agent: Agent = govern) {
  if (g.pending !== null) return;
  seedTowns(g);
  g.turn++;
  g.states.forEach((s, i) => {
    s.cash += ledger(g, i).net;
    supply(g, i);
    progress(g, i);
    s.bonuses = s.bonuses.filter((b) => b.until > g.turn);
    for (const c of s.people) {
      c.xp++;
      if (c.xp % 12 === 0 && random(g) < 0.32 && c.traits.length < 4) {
        const t = pick(
          g,
          traits.filter((x) => !c.traits.includes(x)),
        );
        c.traits.push(t);
        c.history.push({ turn: g.turn, text: "Gained the trait " + t });
        log(g, i, c.name + " gained " + t, undefined, c.portrait);
      }
    }
    s.people = s.people.map((c) => {
      if (ageAt(c.born, g.turn) < 68) return c;
      c.history.push({ turn: g.turn, text: "Retired from public service" });
      s.retired.push(c);
      const p = g.land[c.at];
      const replacement = newSpecialist(
        g,
        p,
        [...roles, ...regions[p.r].slice(4)].includes(c.job)
          ? c.job
          : regions[p.r][4],
        "generated",
      );
      log(
        g,
        i,
        c.name + " retired. " + replacement.name + " took over in " + p.name,
        undefined,
        replacement.portrait,
      );
      return replacement;
    });
    for (const p of held(g, i)) {
      const staff =
        strength(g, p, "Administrator") + strength(g, p, "Physician");
      p.order = clamp(
        p.order -
          roll(g, 3) +
          p.levels[1] +
          Math.min(stationed(g, p).length, 1) -
          Number(s.cycle === "Recession") +
          staff -
          (s.cash < 0 ? 3 : 0),
      );
      p.pop += strength(g, p, "Physician");
    }
  });
  // Settle all ledgers before expiring the same pact for both partners.
  g.states.forEach((s, i) => {
    s.trade = s.trade.filter((j) => {
      if (s.expires[j] > g.turn) return true;
      if (j > i) {
        log(g, i, "Trade pact expired with " + F[j].name, j);
        relation(g, i, j, -8);
      }
      return false;
    });
  });
  g.states.forEach((_, i) => {
    updatePolitics(g, i);
    achievements(g, i);
    encounter(g, i);
    if (i !== g.player) agent(g, i);
  });
  summerFire(g);
  settleTowns(g);
}

export function neighbors(g: Game, i: number) {
  return Array.from(
    new Set(
      held(g, i)
        .flatMap((p) => p.links.map((id) => g.land[id].owner))
        .filter((j) => j !== i),
    ),
  ).sort((a, b) => a - b);
}
function applyPolicy(g: Game, i: number, e: PolicyEffect) {
  const s = g.states[i];
  s.cash += e.cash ?? 0;
  s.policyIncome += e.income ?? 0;
  s.politics.approval = clamp(s.politics.approval + (e.approval ?? 0));
  s.politics.stability = clamp(s.politics.stability + (e.stability ?? 0));
  g.land[F[i].cap].output += e.capitalOutput ?? 0;
  if (e.order)
    held(g, i).forEach((p) => (p.order = clamp(p.order + (e.order ?? 0))));
  if (e.relations)
    neighbors(g, i).forEach((j) => relation(g, i, j, e.relations ?? 0));
}
export function canFocus(g: Game, i: number, id: string) {
  const s = g.states[i],
    focus = focusTrees[i].find((f) => f.id === id);
  return Boolean(
    focus &&
    g.player !== -2 &&
    !s.focus &&
    !s.completed.includes(id) &&
    focus.requires.every((r) => s.completed.includes(r)) &&
    (!focus.excludes || !s.completed.includes(focus.excludes)),
  );
}
export function startFocus(g: Game, i: number, id: string) {
  if (!canFocus(g, i, id)) return;
  const f = focusTrees[i].find((f) => f.id === id)!;
  g.states[i].focus = { id, ends: g.turn + f.months };
  log(g, i, "Began national focus • " + f.title);
}
function updatePolitics(g: Game, i: number) {
  const s = g.states[i],
    p = s.politics,
    owned = held(g, i);
  if (s.focus && s.focus.ends <= g.turn) {
    const f = focusTrees[i].find((f) => f.id === s.focus!.id)!;
    s.completed.push(f.id);
    s.focus = null;
    applyPolicy(g, i, f.effect);
    if (f.id === "pact" || f.id === "local") {
      s.mandate =
        f.id === "pact" ? "Commercial federation" : "Council of communes";
      s.capacity[f.id === "pact" ? profiles[i].export : profiles[i].need] += 2;
    }
    if (f.id === "culture") s.reputation = clamp(s.reputation + 8);
    if (f.id === "science") s.capacity[profiles[i].need] += 2;
    if (f.id === "labs") s.capacity[4] += 2;
    if (f.id === "signature") s.capacity[profiles[i].export] += 2;
    publish(
      g,
      i,
      "policy",
      f.title + " completed",
      F[i].name + " adopted its " + f.months + "-month program. " + f.detail,
    );
    log(g, i, "Completed national focus • " + f.title);
  }
  const order =
    owned.reduce((n, province) => n + province.order, 0) / owned.length;
  const leadership = leadershipEffect(p.leader);
  const targetApproval = clamp(
    Math.round(
      order * 0.8 +
        (s.cycle === "Recession" ? -12 : s.cash >= 0 ? 15 : -10) +
        leadership.approval,
    ),
  );
  const targetStability = clamp(
    Math.round(order * 0.7 + p.approval * 0.3 + leadership.stability),
  );
  p.approval += Math.sign(targetApproval - p.approval);
  p.stability += Math.sign(targetStability - p.stability);
  if (g.turn < p.nextElection) return;
  const incumbent = p.leader;
  const incumbentSeats = Math.round(clamp(p.approval - 14 + roll(g, 15), 65));
  const remainder = 100 - incumbentSeats;
  const second = Math.round(remainder * (0.52 + random(g) * 0.24));
  p.seats = [0, 0, 0];
  p.seats[incumbent.party] = incumbentSeats;
  p.seats[(incumbent.party + 1) % 3] = second;
  p.seats[(incumbent.party + 2) % 3] = remainder - second;
  const winner = p.seats.indexOf(Math.max(...p.seats));
  const retirement =
    incumbent.kind === "historical" || ageAt(incumbent.born, g.turn) >= 68;
  if (retirement || winner !== incumbent.party) {
    incumbent.history.push({
      turn: g.turn,
      text: retirement
        ? "Retired from the executive office"
        : "Left office after the legislative election",
    });
    p.former.push(incumbent);
    log(
      g,
      i,
      incumbent.name +
        (retirement
          ? " retired from the executive office."
          : " left the executive office."),
      undefined,
      incumbent.portrait,
    );
    const successor: Leader = {
      ...newCharacter(g, 35 + roll(g, 24)),
      party: winner,
      bio: `A fictional delegate from ${F[i].city} selected to lead the ${p.parties[winner]} caucus.`,
    };
    p.leader = successor;
  }
  p.leader.history.push({
    turn: g.turn,
    text: "Took office after certification of the legislative election",
  });
  p.lastElection = { turn: g.turn, winner: p.leader.id, seats: [...p.seats] };
  p.nextElection = g.turn + 24;
  publish(
    g,
    i,
    "election",
    p.leader.name + " takes office in " + F[i].city,
    p.parties[winner] +
      " won " +
      p.seats[winner] +
      " of 100 seats. " +
      (p.leader === incumbent
        ? "The incumbent retained office."
        : "The new executive succeeds " + incumbent.name + "."),
    { person: p.leader.id },
  );
  log(
    g,
    i,
    "Election certified • " +
      p.leader.name +
      " leads " +
      p.parties[winner] +
      " (" +
      p.seats[winner] +
      " seats)",
    undefined,
    p.leader.portrait,
  );
  s.due.unshift({
    turn: g.turn,
    index: events.findIndex((e) => e.title === "The First Mandate"),
  });
}
