import { describe, it, expect } from "vitest";
import { geoContains } from "d3";
import { existsSync } from "node:fs";
import atlas from "./atlas.json";
import { create, advance, respond, build } from "./engine";
import { events } from "./events";
import { eventArt, staffArt, unitArt } from "./fieldArt";
import { factions } from "./data";
import {
  activeIncidents,
  byCounty,
  capitalCities,
  places,
  townStats,
  seedTowns,
  seasonOf,
  summerFire,
} from "./world";
import { skyline } from "./miniature";

describe("settlement atlas", () => {
  it("places 200 distinct points inside their assigned geometry and covers every county", () => {
    expect(new Set(places.map((p) => p.id)).size).toBe(200);
    expect(Object.keys(byCounty)).toHaveLength(85);
    for (const p of places) {
      const shape = atlas.provinces.find((c) => c.id === p.county)!
        .shape as GeoJSON.Geometry;
      expect(geoContains(shape, [p.lon, p.lat]), p.name).toBe(true);
    }
    expect(capitalCities.map((p) => p.name)).toEqual(
      factions.map((f) => f.city),
    );
  });
  it("registers local art for all events, occupations and regional units", () => {
    const images = events.map(eventArt);
    expect(new Set(images).size).toBeGreaterThanOrEqual(14);
    for (const role of [
      "Commander",
      "Merchant",
      "Engineer",
      "Administrator",
      "Scientist",
      "Sailor",
    ]) {
      images.push(staffArt(role, 1), staffArt(role, 2));
    }
    for (let n = 0; n < 9; n++) images.push(unitArt(n));
    for (const asset of images)
      expect(existsSync("public" + asset), asset).toBe(true);
  });
  it("restores v0.3 towns without consuming random numbers or synthesizing prior history", () => {
    const g = create(-1);
    delete g.towns;
    g.turn = 36;
    const rng = g.rng;
    seedTowns(g);
    const p = places[0];
    expect(g.rng).toBe(rng);
    expect(townStats(g, p).history[0][0]).toBe(36);
    const old = g.towns;
    seedTowns(g);
    expect(old).toBe(g.towns);
  });
  it("maps seasons, damaging events and expiration to campaign months", () => {
    expect([0, 3, 6, 9, 12].map(seasonOf)).toEqual([
      "Winter",
      "Spring",
      "Summer",
      "Autumn",
      "Winter",
    ]);
    const g = create(5);
    g.pending = events.findIndex((e) => e.title === "The Long Winter");
    respond(g, 0);
    expect([...activeIncidents(g).values()]).toContain("snow");
    g.turn += 2;
    expect(activeIncidents(g).size).toBe(0);
  });
  it("tracks a summer emergency and retires it after two months", () => {
    const g = create(-1, 17);
    g.turn = 8;
    for (const s of g.states) s.stock[1] = 0;
    summerFire(g);
    const hit = g.news.at(-1)!;
    expect(activeIncidents(g).get(hit.place!)).toBe("fire");
    g.turn += 2;
    expect(activeIncidents(g).has(hit.place!)).toBe(false);
  });
  it("links activity and skyline density to supply, population and construction", () => {
    const g = create(0),
      p = capitalCities[0],
      s = g.states[0];
    respond(g, 0);
    s.cycle = "Expansion";
    const initial = townStats(g, p);
    s.cycle = "Recession";
    expect(townStats(g, p).activity).toBeLessThan(initial.activity);
    expect(skyline({ ...initial, people: 100 })).toBeLessThan(skyline(initial));
    build(g, 0, g.land[p.county], 3);
    for (let i = 0; i < 12; i++) {
      advance(g, () => {});
      respond(g, 0);
    }
    const now = townStats(g, p);
    expect(now.infrastructure).toBeGreaterThan(initial.infrastructure);
    expect(now.history.length).toBe(2);
    expect(now.people).not.toEqual(initial.people);
  });
  it("keeps local populations within their province through 2050", () => {
    const g = create(-1);
    for (let t = 0; t < 288; t++) advance(g);
    for (const [id, list] of Object.entries(byCounty)) {
      const count = list.reduce((n, p) => n + townStats(g, p).people, 0);
      expect(count).toBeLessThanOrEqual(g.land[id].pop * 1000);
    }
    expect(
      places.some(
        (p) =>
          townStats(g, p).history.at(-1)![3] > townStats(g, p).history[0][3],
      ),
    ).toBe(true);
  }, 15000);
});
