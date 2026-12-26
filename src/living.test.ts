import { describe, expect, it } from "vitest";
import {
  advance,
  create,
  respond,
  build,
  ledger,
  negotiate,
  recruit,
  propose,
  contest,
  reinforce,
  terms,
  transfer,
  startFocus,
  canFocus,
} from "./engine";
import {
  balance,
  exchange,
  goods,
  profiles,
  stationed,
  treaty,
  commitGoal,
} from "./west";
import { events } from "./events";
import { focusTrees } from "./focus";
import { openingTitles } from "./chronicles";

it("offers every player a distinct opening with two reachable continuations", () => {
  expect(events).toHaveLength(100);
  expect(new Set(events.map((e) => e.title)).size).toBe(events.length);
  openingTitles.forEach((title, i) => {
    const g = create(i),
      intro = events[g.pending!];
    expect(intro.title).toBe(title);
    expect(new Set(intro.options.map((o) => o.next)).size).toBe(2);
    expect(
      intro.options.every((o) =>
        events.some((e) => e.faction === i && e.title === o.next),
      ),
    ).toBe(true);
    expect(focusTrees[i].length).toBe(11);
  });
});
it("delivers queued work once, settles shortages and allows an emergency purchase", () => {
  const g = create(0),
    s = g.states[0],
    p = g.land["06075"];
  respond(g, 1);
  const need = profiles[0].need;
  s.stock[need] = 0;
  build(g, 0, p, need + 3);
  build(g, 0, p, need + 3);
  recruit(g, 0, p);
  recruit(g, 0, p);
  expect(s.projects).toHaveLength(2);
  advance(g, () => {});
  expect(p.levels[need + 3]).toBe(0);
  expect(s.cycle).toBe("Recession");
  const low = ledger(g, 0).net;
  exchange(g, 0, need, true);
  expect(ledger(g, 0).net).toBeGreaterThan(low);
  respond(g, 1);
  advance(g, () => {});
  expect(stationed(g, p)).toHaveLength(3);
  expect(p.levels[need + 3]).toBe(1);
  expect(s.projects).toHaveLength(0);
  expect(
    g.news.some((n) => n.kind === "construction" && n.place === p.id),
  ).toBe(true);
});
it("keeps formation history through a dispute and enforces paid peace", () => {
  const g = create(0),
    s = g.states[0],
    u = s.army[0],
    target = g.land["06077"];
  respond(g, 0);
  s.cash = 900;
  transfer(g, 0, u, g.land["06001"]);
  contest(g, 0, target);
  expect(treaty(g, 0, 1).war).toBe(true);
  expect(u.xp).toBeGreaterThan(0);
  expect(u.record.length).toBe(3);
  const damaged = u.strength;
  reinforce(g, 0, u);
  expect(u.strength).toBeGreaterThan(damaged);
  propose(g, 0, 1, "Peace");
  expect(treaty(g, 1, 0).truce).toBe(12);
  const money = s.cash;
  contest(g, 0, target);
  expect(s.cash).toBe(money);
});
it("links supply, trust and political union to actual agreements", () => {
  const g = create(0),
    s = g.states[0];
  s.cash = 3000;
  respond(g, 0);
  const before = balance(g, 0)[0].imports;
  expect(terms(g, 0, 1, "Alliance").reason).toBeTruthy();
  negotiate(g, 0, 1);
  expect(balance(g, 0)[0].imports).toBe(before + 3);
  propose(g, 0, 1, "Conference");
  expect(terms(g, 0, 1, "Conference").reason).toBeTruthy();
  propose(g, 0, 1, "Alliance");
  expect(treaty(g, 0, 1).alliance).toBe(true);
  expect(terms(g, 0, 1, "Union").reason).toBeTruthy();
  g.turn = 24;
  propose(g, 0, 1, "Union");
  expect(treaty(g, 0, 1).union).toBe(true);
  expect(s.capacity[0]).toBe(2);
});
describe.each([17, 23, 2026])("campaign seed %i", (seed) => {
  it("replays 120 observer months with bounded resources and autonomous progression", () => {
    const g = create(-1, seed),
      replay = create(-1, seed);
    for (let n = 0; n < 120; n++) {
      advance(g);
      advance(replay);
      for (const [i, s] of g.states.entries()) {
        if (
          !s.army.every(
            (u) =>
              g.land[u.at].owner === i &&
              u.strength >= 0 &&
              u.strength <= 100 &&
              u.readiness >= 0 &&
              u.readiness <= 100,
          )
        )
          throw Error("formation invalid");
        if (
          !s.stock.every((x) => x >= 0 && x <= 36) ||
          s.stock.length !== goods.length ||
          !Number.isFinite(s.cash) ||
          s.cash > 15000
        )
          throw Error("balance outside simulation envelope");
      }
    }
    expect(
      g.states.every(
        (s) =>
          s.completed.length >= 8 &&
          s.wins.length <= 1 &&
          s.politics.lastElection,
      ),
    ).toBe(true);
    expect(g.states.some((s) => s.wins.length === 1)).toBe(true);
    expect(g.news.some((n) => n.kind === "career")).toBe(true);
    expect(g.news.some((n) => n.kind === "relations")).toBe(true);
    expect(
      g.news
        .filter((n) => n.kind === "season")
        .slice(0, 4)
        .map((n) => n.title),
    ).toEqual([
      "Spring edition",
      "Summer edition",
      "Autumn edition",
      "Winter edition",
    ]);
    expect(JSON.stringify(g)).toBe(JSON.stringify(replay));
  }, 20000);
  it("keeps player decisions within three months across a mid-campaign restore", () => {
    let g = create(seed % 9, seed),
      last = 0,
      decisions = 0;
    for (let turn = 0; turn < 120; turn++) {
      if (g.pending !== null) {
        decisions++;
        last = turn;
        respond(g, turn % 2);
      }
      expect(turn - last).toBeLessThan(3);
      const f = focusTrees[g.player].find((n) => canFocus(g, g.player, n.id));
      if (f) startFocus(g, g.player, f.id);
      if (turn === 30) commitGoal(g, g.player, 1);
      if (turn === 60) g = JSON.parse(JSON.stringify(g));
      advance(g);
    }
    expect(g.turn).toBe(120);
    expect(decisions).toBeGreaterThanOrEqual(40);
    expect(g.states[g.player].completed.length).toBe(10);
    expect(g.states[g.player].people[0].xp).toBeGreaterThanOrEqual(120);
  }, 15000);
});
