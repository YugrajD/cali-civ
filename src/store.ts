import { seedTowns, type Place } from "./world";
import { cue } from "./presentation";
import { create as store } from "zustand";
import { create, advance, type Game } from "./engine";
import { factions as F } from "./data";
import { defaultSeed } from "./calendar";
export const key = "westnet-campaign-03";
export function hasLegacySave() {
  try {
    return (
      localStorage.getItem("westnet-campaign-01") !== null ||
      localStorage.getItem("westnet-campaign-02") !== null
    );
  } catch {
    return false;
  }
}
export type Panel =
  | "Campaign Setup"
  | "Province"
  | "Settlement"
  | "Display & sound"
  | "Government"
  | "National Focus"
  | "Economy"
  | "Military"
  | "Personnel"
  | "Diplomacy"
  | "History"
  | "Herald"
  | "Campaign"
  | "Field Manual"
  | "System"
  | "Load Game"
  | "Save Game"
  | "Main Menu";
type UI = {
  g: Game;
  panel: Panel;
  id: string;
  view: number;
  choice: number;
  seed: string;
  mini: boolean;
  speed: number;
  message: string;
  town: string;
  focus: { id: string; town?: string } | null;
};
const initial = {
  town: "",
  panel: "Campaign Setup" as Panel,
  id: "",
  view: 0,
  mini: false,
  speed: 0,
  message: "",
  focus: null,
  choice: 0,
  seed: String(defaultSeed),
};
export const useGame = store<UI>(() => ({ ...initial, g: create(-2) }));
export const set = useGame.setState;
export const state = useGame.getState;
export function open(panel: Panel, view = state().view, id = state().id) {
  set({ panel, view, id, mini: false, message: "", speed: 0 });
}
export function visit(p: Place) {
  set({
    panel: "Settlement",
    view: state().g.land[p.county].owner,
    id: p.county,
    town: p.id,
    mini: false,
    message: "",
    speed: 0,
    focus: { id: p.county, town: p.id },
  });
}
export function inspect(id: string, center = true) {
  open("Province", state().g.land[id].owner, id);
  if (center) set({ focus: { id } });
}
export function change(action: (g: Game) => void) {
  const { g } = state();
  const previous = g.log[0],
    dispatches = g.news.length;
  action(g);
  const message =
    g.log[0] !== previous
      ? g.log[0].message
      : g.news.length > dispatches
        ? g.news[g.news.length - 1].title
        : "";
  set({ g: { ...g }, message });
}
export function next() {
  const { g, id } = state();
  cue("turn");
  const before = g.news.length;
  advance(g);
  const reports = g.news
    .slice(before)
    .filter((d) => g.player < 0 || d.faction === g.player);
  const award = reports.find((d) => d.kind === "milestone");
  const completion = reports.find(
    (d) => d.kind === "construction" && d.title.includes(" opens in "),
  );
  if (award || completion) cue(award ? "award" : "build");
  set({
    g: { ...g },
    view:
      id && ["Province", "Settlement"].includes(state().panel)
        ? g.land[id].owner
        : state().view,
    message:
      (award ?? completion)?.title ??
      (g.log.find((l) => l.ids.includes(g.player)) ?? g.log[0]).message,
  });
}
export function start(choice: number) {
  if (choice === -2) {
    set({ ...initial, g: create(-2) });
    return;
  }
  set({
    ...initial,
    choice,
    g: create(choice, Number(state().seed || defaultSeed)),
    panel: choice < 0 ? "History" : "Government",
    view: Math.max(0, choice),
    message:
      choice < 0
        ? "Observer connected. Press play to simulate."
        : "Government established in " + F[choice].city,
  });
}
export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state().g));
    set({ message: "Campaign saved to this browser." });
  } catch {
    set({
      message: "Storage unavailable. Check browser permissions or free space.",
    });
  }
}
export function read(): Game | null {
  try {
    const g: Game = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      g?.version === 3 &&
      g.states.length === 9 &&
      Number.isInteger(g.turn) &&
      g.land["06075"] &&
      g.player >= -1 &&
      g.player <= 8
    )
      return g;
  } catch {}
  return null;
}
export function load(g: Game) {
  seedTowns(g);
  set({
    ...initial,
    g,
    view: Math.max(0, g.player),
    panel: g.player === -1 ? "History" : "Government",
    message: "Campaign restored.",
  });
}
