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
import { ageAt, birthday, campaignDay, defaultSeed } from "./calendar";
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
export type Person = Character & {
  home: string;
  job: string;
  xp: number;
  at: string;
};
type State = {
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
  units: number;
};
export type Game = {
  version: 2;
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
    version: 2,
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
      levels: [0, 0, 0],
      units: cap ? 2 : 0,
    };
  }
  F.forEach((f, i) => {
    const p = g.land[f.cap];
    g.states[i].people.push(newSpecialist(g, p, regions[i][4], "fictional"));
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
    extra = s.bonuses.reduce((n, b) => n + b.income, 0),
    policy = s.policyIncome;
  const upkeep =
    ps.reduce(
      (n, p) => n + p.units * 5 + p.levels.reduce((a, b) => a + b, 0),
      0,
    ) +
    s.people.length * 4;
  return {
    tax,
    trade,
    extra,
    policy,
    upkeep,
    net: tax + trade + extra + policy - upkeep,
  };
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
    leadershipEffect(g.states[i].politics.leader).trade +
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
      (!e.winter || [11, 0, 1].includes(campaignDay(g.turn).getUTCMonth())) &&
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
    updatePolitics(g, i);
    encounter(g, i);
    if (i !== g.player) agent(g, i);
  });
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
    log(g, i, "Completed national focus • " + f.title);
  }
  const order =
    owned.reduce((n, province) => n + province.order, 0) / owned.length;
  const leadership = leadershipEffect(p.leader);
  const targetApproval = clamp(
    Math.round(
      order * 0.8 + (ledger(g, i).net >= 0 ? 15 : -10) + leadership.approval,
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
