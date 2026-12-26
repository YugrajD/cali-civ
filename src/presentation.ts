import { create } from "zustand";

export type Settings = {
  quality: "low" | "medium" | "high";
  motion: boolean;
  night: boolean;
  muted: boolean;
  effects: number;
  ambience: number;
  music: number;
};
const key = "westnet-presentation-04";
const defaults: Settings = {
  quality: "medium",
  motion: true,
  night: false,
  muted: true,
  effects: 0.55,
  ambience: 0.28,
  music: 0.2,
};
function restore(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
  } catch {
    return defaults;
  }
}
export const usePresentation = create<Settings>(restore);
export function present(patch: Partial<Settings>) {
  usePresentation.setState(patch);
  try {
    localStorage.setItem(key, JSON.stringify(usePresentation.getState()));
  } catch {
    /* The session can still use presentation controls. */
  }
}

type Cue = "click" | "turn" | "bulletin" | "build" | "award";
let context: AudioContext | undefined;
let ambient: AudioBufferSourceNode | undefined;
let ambientGain: GainNode | undefined;
let tint: BiquadFilterNode | undefined;
let musicBus: GainNode | undefined;
let effectBus: GainNode | undefined;
let musicTimer: ReturnType<typeof setInterval> | undefined;
let progression = 0;
let soundscape: "coast" | "urban" | "highland" = "coast";

export function listen() {
  if (usePresentation.getState().muted) return;
  const Context =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Context) return;
  try {
    context ??= new Context();
    if (!musicBus || !effectBus) {
      musicBus = context.createGain();
      effectBus = context.createGain();
      musicBus.connect(context.destination);
      effectBus.connect(context.destination);
    }
    void context
      .resume()
      .then(updateAudio)
      .catch(() => {});
  } catch {
    /* Sound is optional on unsupported clients. */
  }
}
function tone(
  hz: number,
  time: number,
  duration: number,
  gain: number,
  shape: OscillatorType = "sine",
  attack = 0.015,
) {
  if (!context || !gain || context.state !== "running") return;
  const wave = context.createOscillator();
  const volume = context.createGain();
  wave.type = shape;
  wave.frequency.value = hz;
  volume.gain.setValueAtTime(0.0001, time);
  volume.gain.exponentialRampToValueAtTime(gain, time + attack);
  volume.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  wave.connect(volume).connect(shape === "sine" ? musicBus! : effectBus!);
  wave.start(time);
  wave.stop(time + duration + 0.02);
}
export function cue(which: Cue) {
  const s = usePresentation.getState();
  if (!context || document.hidden || s.muted) return;
  const notes: Record<Cue, number[]> = {
    click: [528],
    turn: [165, 220, 293],
    bulletin: [587, 440],
    build: [330, 392, 523],
    award: [329, 440, 587, 659],
  };
  notes[which].forEach((note, i) =>
    tone(
      note,
      context!.currentTime + i * 0.087,
      which === "click" ? 0.054 : 0.33,
      0.075,
      "triangle",
    ),
  );
}
function playMusic() {
  const s = usePresentation.getState();
  if (!context || s.muted || document.hidden) return;
  // Four original voicings with common tones and a softly moving bass.
  const chords = [
    [43, 50, 54, 57, 64],
    [38, 48, 52, 55, 59],
    [40, 47, 55, 57, 62],
    [36, 50, 53, 57, 64],
  ];
  for (const [n, note] of chords[progression++ % chords.length].entries())
    tone(
      440 * 2 ** ((note - 69) / 12),
      context.currentTime + n * 0.18,
      6.1,
      0.11,
      "sine",
      0.58,
    );
}
export function ambienceAt(next: typeof soundscape) {
  soundscape = next;
  updateAudio();
}
function updateAudio() {
  if (!context || context.state !== "running") return;
  const s = usePresentation.getState();
  const audible = !s.muted && !document.hidden;
  musicBus?.gain.setTargetAtTime(
    audible ? s.music : 0,
    context.currentTime,
    0.02,
  );
  effectBus?.gain.setTargetAtTime(
    audible ? s.effects : 0,
    context.currentTime,
    0.01,
  );
  if (!ambient && audible) {
    const seconds = 4;
    const buffer = context.createBuffer(
      1,
      context.sampleRate * seconds,
      context.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < samples.length; i++) {
      brown = 0.97 * brown + (Math.random() - 0.5) * 0.078;
      samples[i] =
        brown * (0.5 - 0.5 * Math.cos((Math.PI * 2 * i) / samples.length));
    }
    ambient = context.createBufferSource();
    ambient.buffer = buffer;
    ambient.loop = true;
    ambientGain = context.createGain();
    tint = context.createBiquadFilter();
    tint.type = "lowpass";
    ambient.connect(tint).connect(ambientGain).connect(context.destination);
    ambient.start();
  }
  tint?.frequency.setTargetAtTime(
    { coast: 560, urban: 120, highland: 1020 }[soundscape],
    context.currentTime,
    0.4,
  );
  ambientGain?.gain.setTargetAtTime(
    audible ? s.ambience * 0.62 : 0,
    context.currentTime,
    0.12,
  );
  if (audible && s.music && !musicTimer) {
    playMusic();
    musicTimer = setInterval(playMusic, 6600);
  } else if ((!audible || !s.music) && musicTimer) {
    clearInterval(musicTimer);
    musicTimer = undefined;
  }
}
usePresentation.subscribe(updateAudio);
if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", updateAudio);
