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
export type Person = {
  name: string;
  age: number;
  home: string;
  job: string;
  xp: number;
  traits: string[];
  at: string;
};
type State = {
  cash: number;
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
  units: number;
};
export type Game = {
  seed: number;
  rng: number;
  turn: number;
  player: number;
  states: State[];
  land: Record<string, Province>;
  log: { turn: number; message: string; ids: number[] }[];
  pending: number | null;
};
const clamp = (x: number, max = 100) => Math.min(max, Math.max(0, x));
const random = (g: Game) =>
  (g.rng = (Math.imul(1664525, g.rng) + 1013904223) >>> 0) / 4294967296;
const roll = (g: Game, n: number) => Math.floor(random(g) * n);
const pick = <T>(g: Game, x: T[]) => x[roll(g, x.length)];
export const date = (turn: number) =>
  new Date(2000 + Math.floor(turn / 12), turn % 12, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
export const held = (g: Game, i: number) =>
  Object.values(g.land).filter((p) => p.owner === i);
function log(g: Game, i: number, msg: string, j?: number) {
  g.log.unshift({
    turn: g.turn,
    message: F[i].name + " • " + msg,
    ids: j === undefined ? [i] : [i, j],
  });
  g.log.length = Math.min(800, g.log.length);
}
export function create(player = -1, seed = 1999): Game {
  const g: Game = {
    seed,
    rng: seed,
    turn: 0,
    player,
    land: {},
    states: [],
    log: [],
    pending: null,
  };
  g.states = F.map(() => ({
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
      levels: [0, 0, 0],
      units: cap ? 2 : 0,
    };
  }
  F.forEach((f, i) => {
    hire(g, i, g.land[f.cap], regions[i][4]);
    g.states[i].cash = 400;
  });
  g.log = [
    {
      turn: 0,
      message:
        "Federal authority dissolved. Nine governments proclaim sovereignty.",
      ids: F.map((_, i) => i),
    },
  ];
  return g;
}
export const power = (c: Person) => 1 + Math.floor(c.xp / 24) + c.traits.length;
export const local = (g: Game, p: Province) =>
  g.states[p.owner].people.filter((c) => c.at === p.id);
const strength = (g: Game, p: Province, job: string) =>
  local(g, p).reduce((n, c) => n + (c.job === job ? power(c) : 0), 0);
export const revenue = (g: Game, p: Province) =>
  Math.floor(
    (p.output +
      Math.floor(p.pop / 200) +
      p.dev +
      p.levels[0] * 9 +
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
    extra = s.bonuses.reduce((n, b) => n + b.income, 0);
  const upkeep =
    ps.reduce(
      (n, p) => n + p.units * 5 + p.levels.reduce((a, b) => a + b, 0),
      0,
    ) +
    s.people.length * 4;
  return { tax, trade, extra, upkeep, net: tax + trade + extra - upkeep };
}
export function buildCost(g: Game, p: Province, k: number) {
  return Math.max(30, 100 + 65 * p.levels[k] - 5 * strength(g, p, "Engineer"));
}
export function build(g: Game, i: number, p: Province, k: number) {
  const cost = buildCost(g, p, k);
  if (p.owner !== i || p.levels[k] >= 3 || g.states[i].cash < cost) return;
  g.states[i].cash -= cost;
  p.levels[k]++;
  p.dev++;
  log(
    g,
    i,
    (k ? buildings[k] : regions[p.r][2]) +
      " level " +
      p.levels[k] +
      " in " +
      p.name,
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
  const name = pick(g, names) + " " + pick(g, surnames);
  s.people.push({
    name,
    age: 23 + roll(g, 34),
    home: p.name,
    job,
    xp: 0,
    traits: [pick(g, traits)],
    at: p.id,
  });
  log(g, i, "Appointed " + name + " (" + job + ") in " + p.name);
}
export function assign(g: Game, i: number, c: Person, p: Province) {
  if (
    p.owner !== i ||
    local(g, p).length >= 3 ||
    !g.states[i].people.includes(c)
  )
    return;
  c.at = p.id;
  log(g, i, c.name + " transferred to " + p.name);
}
export function recruit(g: Game, i: number, p: Province) {
  if (p.owner !== i || g.states[i].cash < 65 || p.units >= 6) return;
  g.states[i].cash -= 65;
  p.units++;
  log(g, i, regions[p.r][3] + " recruited in " + p.name);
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
    g.states[i].people
      .filter((c) => c.job === "Diplomat")
      .reduce((a, c) => a + power(c) * 4, 0)
  );
}
export function negotiate(g: Game, i: number, j: number) {
  const a = g.states[i],
    b = g.states[j];
  if (i === j || a.trade.includes(j)) return;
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
  log(g, i, "Trade pact with " + F[j].name, j);
}
export const capital = (p: Province) => F[p.owner].cap === p.id;
export const defense = (g: Game, p: Province) =>
  2 +
  p.units * 2 +
  p.levels[2] * 2 +
  strength(g, p, "Commander") +
  Math.floor(p.order / 25);
export function attackPower(g: Game, i: number, p: Province) {
  return p.links
    .map((id) => g.land[id])
    .filter((t) => t.owner === i)
    .reduce((n, t) => n + t.units * 2 + strength(g, t, "Commander"), 0);
}
export function contest(g: Game, i: number, p: Province) {
  const s = g.states[i],
    j = p.owner,
    force = attackPower(g, i, p);
  if (i === j || capital(p) || !force || s.cash < 95 || s.trade.includes(j))
    return;
  s.cash -= 95;
  relation(g, i, j, -35);
  const win = force + roll(g, 7) > defense(g, p) + roll(g, 5);
  if (win) {
    // Displaced staff go to a free office, or shelter at the protected capital.
    for (const c of local(g, p))
      c.at =
        held(g, j).find((q) => q !== p && local(g, q).length < 3)?.id ??
        F[j].cap;
    p.owner = i;
    p.units = 0;
    p.order = 40;
  } else p.order = clamp(p.order - 4);
  log(
    g,
    i,
    (win ? "Secured " : "Failed to secure ") + p.name + " against " + F[j].name,
    j,
  );
}
function resolve(g: Game, i: number, index: number, k: number) {
  const s = g.states[i],
    e = events[index],
    o = e.options[k];
  s.cash += o.cash;
  held(g, i).forEach((p) => (p.order = clamp(p.order + o.order)));
  if (o.income)
    s.bonuses.push({ name: e.title, income: o.income, until: g.turn + 12 });
  if (o.next)
    s.due.push({
      turn: g.turn + 3,
      index: events.findIndex((x) => x.title === o.next),
    });
  s.cool[index] = g.turn + e.cooldown;
  log(g, i, e.title + " — " + o.label);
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
  if (s.due[0]?.turn <= g.turn) index = s.due.shift()!.index;
  else if (g.turn === 1 && g.player === i)
    index = events.findIndex((e) => e.title === "The Sacramento Congress");
  else if (random(g) < 0.23) {
    const weights = events.map((e, k) =>
      s.cool[k] <= g.turn &&
      (!e.winter || [11, 0, 1].includes(g.turn % 12)) &&
      (!e.regions.length || ps.some((p) => e.regions.includes(p.r)))
        ? e.weight
        : 0,
    );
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
      (o.next ? F[i].risk * 12 : 0),
  );
  resolve(g, i, index, values[0] >= values[1] ? 0 : 1);
}
export type Agent = (game: Game, id: number) => void;
export const govern: Agent = (g, i) => {
  const s = g.states[i],
    f = F[i],
    ps = held(g, i),
    net = ledger(g, i).net;
  const worst = ps.reduce((a, b) => (a.order < b.order ? a : b));
  if (worst.order < 54 && s.cash >= 45) {
    aid(g, i, worst);
    return;
  }
  const partners = F.map((_, j) => j).filter(
    (j) =>
      j !== i && j !== g.player && !s.trade.includes(j) && s.relations[j] > 25,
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
      !s.trade.includes(p.owner) &&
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
    (p) => p.units < 3 && p.links.some((id) => g.land[id].owner !== i),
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
    (p) => p.levels[kind] < 3 && buildCost(g, p, kind) <= s.cash,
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
  g.turn++;
  g.states.forEach((s, i) => {
    s.cash += ledger(g, i).net;
    s.bonuses = s.bonuses.filter((b) => b.until > g.turn);
    for (const c of s.people) {
      c.xp++;
      if (!(g.turn % 12)) c.age++;
      if (c.xp % 12 === 0 && random(g) < 0.32 && c.traits.length < 4) {
        const t = pick(
          g,
          traits.filter((x) => !c.traits.includes(x)),
        );
        c.traits.push(t);
        log(g, i, c.name + " gained " + t);
      }
    }
    for (const p of held(g, i)) {
      const staff =
        strength(g, p, "Administrator") + strength(g, p, "Physician");
      p.order = clamp(
        p.order -
          roll(g, 3) +
          p.levels[1] +
          Math.min(p.units, 1) +
          staff -
          (s.cash < 0 ? 3 : 0),
      );
      p.pop += strength(g, p, "Physician");
      if (s.cash < 0 && p.units) p.units--;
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
    encounter(g, i);
    if (i !== g.player) agent(g, i);
  });
}
