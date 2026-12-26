import { expect, it } from "vitest";
import {
  create,
  advance,
  build,
  hire,
  recruit,
  ledger,
  respond,
  negotiate,
  contest,
  canFocus,
  startFocus,
} from "./engine";
import { factions } from "./data";
import { events } from "./events";
it("runs 120 deterministic observer turns with valid provinces, characters and books", () => {
  const g = create(-1, 23),
    replay = create(-1, 23);
  for (let n = 1; n <= 120; n++) {
    advance(g);
    advance(replay);
    if (
      JSON.stringify(g, (_, v) => {
        if (typeof v === "number" && !Number.isFinite(v))
          throw Error("invalid number");
        return v;
      }) !== JSON.stringify(replay)
    )
      throw Error("seed mismatch");
    for (const p of Object.values(g.land))
      if (
        !g.states[p.owner] ||
        p.order < 0 ||
        p.order > 100 ||
        p.levels.some((x) => x < 0 || x > 3) ||
        p.levels.length !== 8
      )
        throw Error(p.name);
    g.states.forEach((s, i) => {
      expect(g.land[factions[i].cap].owner).toBe(i);
      expect(
        s.people.every((c) => g.land[c.at].owner === i) &&
          s.trade.every((j) => g.states[j].trade.includes(i)),
      ).toBe(true);
    });
  }
  expect(g.turn).toBe(120);
  expect(g.log.length).toBeGreaterThan(100);
  expect(Object.values(g.land).some((p) => p.owner !== p.r)).toBe(true);
});
it("prices management, trade and branches the congress", () => {
  const g = create(0),
    p = g.land["06075"];
  respond(g, 0);
  build(g, 0, p, 0);
  hire(g, 0, p, "Merchant");
  recruit(g, 0, p);
  negotiate(g, 0, 1);
  expect(g.states[0].cash).toBe(120);
  expect(ledger(g, 0).trade).toBe(14);
  advance(g);
  advance(g);
  expect(g.turn).toBe(1);
  respond(g, 0);
  for (let n = 0; n < 3; n++) {
    respond(g, 1);
    advance(g);
  }
  expect(events[g.pending!].title).toBe("The Western Question");
});
it("applies both choices of every story and schedules valid follow-ups", () => {
  events.forEach((event, index) => {
    expect(event.options.length).toBeGreaterThanOrEqual(2);
    event.options.forEach((o, k) => {
      const g = create(0),
        s = g.states[0],
        p = g.land["06075"],
        order = p.order;
      g.pending = index;
      respond(g, k);
      expect(g.pending).toBeNull();
      expect(s.cash).toBe(400 + o.cash);
      expect(p.order).toBe(Math.min(100, order + o.order));
      expect(ledger(g, 0).extra).toBe(o.income);
      if (o.next) expect(events[s.due[0].index].title).toBe(o.next);
      expect(s.cool[index]).toBe(event.cooldown);
    });
  });
});
it("settles both sides of a pact and expires it after 24 months", () => {
  const g = create(0);
  respond(g, 0);
  negotiate(g, 0, 1);
  for (let t = 0; t < 24; t++) {
    expect(ledger(g, 0).trade).toBe(14);
    expect(ledger(g, 1).trade).toBe(14);
    advance(g, () => {});
    respond(g, 1);
  }
  expect(ledger(g, 0).trade).toBe(0);
  expect(ledger(g, 1).trade).toBe(0);
});
it("replays from a saved decision and keeps the next 12 months identical", () => {
  const g = create(4, 17);
  respond(g, 0);
  advance(g);
  const restored = JSON.parse(JSON.stringify(g));
  for (let n = 0; n < 12; n++) {
    for (const sim of [g, restored]) {
      respond(sim, n % 2);
      advance(sim);
    }
    expect(restored).toEqual(g);
  }
});
it("retains regional identity and improvements after a border contest", () => {
  const g = create(0);
  const p = g.land["06077"];
  expect(p.owner).toBe(1);
  build(g, 1, p, 0);
  hire(g, 1, p, "Machinist");
  const displaced = g.states[1].people[1];
  for (const u of g.states[0].army) u.at = "06001";
  for (let n = 0; n < 2; n++) {
    respond(g, 0);
    advance(g, () => {});
  }
  p.order = 0;
  contest(g, 0, p);
  expect(p.owner).toBe(0);
  expect(p.r).toBe(1);
  expect(p.levels[0]).toBe(1);
  expect(g.land[displaced.at].owner).toBe(1);
  hire(g, 0, p, "Machinist");
  expect(g.states[0].people[1].at).toBe(p.id);
});

it("completes focus prerequisites and enforces exclusive branches", () => {
  const g = create(0),
    s = g.states[0];
  expect(canFocus(g, 0, "industry")).toBe(false);
  respond(g, 0);
  startFocus(g, 0, "start");
  const tick = (n: number) => {
    for (let k = 0; k < n; k++) {
      respond(g, 1);
      advance(g, () => {});
    }
  };
  tick(2);
  expect(s.completed).toEqual(["start"]);
  const output = g.land["06075"].output;
  startFocus(g, 0, "industry");
  tick(3);
  expect(g.land["06075"].output).toBeGreaterThanOrEqual(output + 5);
  startFocus(g, 0, "pact");
  tick(4);
  expect(s.completed).toContain("pact");
  expect(canFocus(g, 0, "local")).toBe(false);
  expect(ledger(g, 0).policy).toBeGreaterThanOrEqual(12);
});

it("elects successors, archives outgoing leaders and replaces retired staff", () => {
  const g = create(-1),
    s = g.states[0],
    old = s.politics.leader,
    staff = s.people[0];
  staff.born = "1959-01-25";
  for (let n = 0; n < 12; n++) advance(g);
  expect(s.politics.leader.id).not.toBe(old.id);
  expect(s.politics.former).toContain(old);
  expect(s.politics.seats.reduce((a, b) => a + b)).toBe(100);
  expect(s.politics.lastElection?.winner).toBe(s.politics.leader.id);
  expect(s.retired).toContain(staff);
  expect(s.people.some((p) => p.id !== staff.id && p.at === staff.at)).toBe(
    true,
  );
  expect(g.states.every((a) => a.completed.length > 0)).toBe(true);
  expect(JSON.parse(JSON.stringify(g))).toEqual(g);
});
