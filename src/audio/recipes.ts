import type { UiSound } from '../app/api';
import type { PowerId, ShotKind } from '../sim/types';
import type { SampleId } from './manifest';

/** One voice. Several make a recipe. */
export type Layer =
  | { readonly s: SampleId | readonly SampleId[]; readonly v: number; readonly rate?: number; readonly at?: number; readonly lp?: number; readonly hp?: number; /** Cut off after this many seconds. */ readonly cut?: number }
  | { readonly tone: readonly [from: number, to: number]; readonly wave: OscillatorType; readonly dur: number; readonly v: number; readonly at?: number; readonly lp?: number };
/** Recipes in a group share a voice limit, so a storm of casts cannot drown a warning. */
export const GROUPS = { cast: 9, hit: 3, kill: 5, pickup: 4, world: 7, hostile: 8, big: 12, ui: 5, pulse: 3 } as const;
export type Group = keyof typeof GROUPS;
export interface Recipe {
  readonly layers: readonly Layer[];
  readonly group: Group;
  /** Shortest time between two of these, in seconds. */
  readonly every: number;
  /** 0 to 4. When every voice is busy, lower gives way to higher. */
  readonly pri: number;
  /** Random pitch, in semitones either way. */
  readonly loose?: number;
  /** Stays clear when the world is muffled. */
  readonly clean?: true;
  /** Music drops to this level for this long. */
  readonly duck?: readonly [depth: number, hold: number];
}

const cast = (every: number, ...layers: Layer[]): Recipe => ({ layers, group: 'cast', every, pri: 1, loose: 1.2 });
const swish: readonly SampleId[] = ['throw1', 'throw2', 'throw3'];
const claw: readonly SampleId[] = ['swipe1', 'swipe2'];
const pop: readonly SampleId[] = ['pop1', 'pop2', 'pop3', 'pop4', 'pop5'];
const thud: readonly SampleId[] = ['hit1', 'hit2', 'hit3'];

/** Heard hundreds of times a night, so each is short, quiet and unlike its neighbours. */
export const CASTS: Readonly<Record<PowerId, Recipe>> = {
  slipstream: cast(0.09, { s: 'wind', v: 0.2, rate: 1.55, hp: 350 }),
  arcflash: cast(0.08, { s: 'zap', v: 0.15, rate: 1.1, cut: 0.24 }),
  heartbeat: cast(0.1, { s: 'heart', v: 0.15 }, { s: 'sonic', v: 0.1, rate: 0.8, lp: 900 }),
  stopsign: cast(0.09, { s: swish, v: 0.2 }, { s: 'clang', v: 0.035, rate: 1.5, cut: 0.2 }),
  creepers: cast(0.12, { s: 'vines', v: 0.22, cut: 0.45 }),
  cartoss: cast(0.12, { s: swish, v: 0.16, rate: 0.55 }),
  quiet: cast(0.1, { s: 'sonic', v: 0.17, rate: 0.9, lp: 1800 }),
  substitute: cast(0.15, { s: 'cover', v: 0.16, rate: 1.4 }, { s: 'snap', v: 0.1, at: 0.09 }),
  orbit: cast(0.14, { tone: [260, 520], wave: 'sine', dur: 0.26, v: 0.042 }, { s: 'gem', v: 0.05, rate: 0.5, at: 0.05 }),
  claws: cast(0.08, { s: claw, v: 0.17, cut: 0.2 }),
  heatvision: cast(0.18, { s: 'laser', v: 0.15, rate: 0.92 }),
  coldsnap: cast(0.12, { s: 'ice', v: 0.2, cut: 0.4 }),
  discs: cast(0.08, { s: 'throw3', v: 0.15, rate: 1.7 }, { s: 'tick', v: 0.09, rate: 1.4 }),
  clothesline: cast(0.12, { s: 'chain', v: 0.13 }),
  fallingstar: cast(0.1, { tone: [1500, 520], wave: 'sine', dur: 0.42, v: 0.03 }, { s: swish, v: 0.1, rate: 1.3 }),
  forcefield: cast(0.3, { s: 'sonic', v: 0.07, rate: 1.5, lp: 620 }),
  sidekick: cast(0.09, { tone: [880, 440], wave: 'square', dur: 0.06, v: 0.028, lp: 2600 }, { s: 'click', v: 0.12, rate: 1.7 }),
  longshadow: cast(0.16, { s: 'cover', v: 0.12, rate: 0.62, lp: 1100 }),
  haymaker: cast(0.12, { s: 'wind', v: 0.13, rate: 0.85, cut: 0.25 }, { s: 'hit3', v: 0.15, at: 0.04 }),
  junkyard: cast(0.2, { s: 'smash', v: 0.09, rate: 0.7, cut: 0.4 }, { s: 'magnet', v: 0.05, rate: 0.5 }),
  extra: cast(0.09, { s: 'paper', v: 0.24, cut: 0.3 }),
  umbrella: cast(0.1, { s: 'paper', v: 0.12, rate: 0.7, cut: 0.16 }, { s: swish, v: 0.14, rate: 0.85, at: 0.03 }),
};

const world = (every: number, pri: number, ...layers: Layer[]): Recipe => ({ layers, group: 'world', every, pri, loose: 1.5 });
const NO_LAND: Recipe | null = null;
export const LANDINGS: Readonly<Partial<Record<ShotKind, Recipe | null>>> = {
  car: world(0.12, 2, { s: 'carcrash', v: 0.34 }, { s: 'hit2', v: 0.26 }),
  star: world(0.09, 1, { s: 'meteor', v: 0.2, rate: 1.35, cut: 0.6 }, { s: 'hit2', v: 0.14, rate: 0.9 }),
  scrap: world(0.12, 1, { s: 'smash', v: 0.12, cut: 0.3 }),
  e_brick: { layers: [{ s: 'hit2', v: 0.5, rate: 0.75 }, { s: 'explosion', v: 0.2, rate: 1.25, cut: 0.5 }], group: 'hostile', every: 0.12, pri: 2 },
  seed: NO_LAND,
};

const big = (every: number, clean: boolean, duck: readonly [number, number] | null, ...layers: Layer[]): Recipe => ({ layers, group: 'big', every, pri: 4, ...(clean ? { clean: true as const } : {}), ...(duck ? { duck } : {}) });
const hostile = (every: number, pri: number, ...layers: Layer[]): Recipe => ({ layers, group: 'hostile', every, pri, loose: 0.6 });

export const CUES = {
  hit: { layers: [{ s: thud, v: 0.07, rate: 1.5, cut: 0.09 }], group: 'hit', every: 0.075, pri: 0, loose: 2 },
  crit: { layers: [{ s: 'hit3', v: 0.17, rate: 1.25, cut: 0.14 }, { s: 'rim', v: 0.07 }], group: 'hit', every: 0.11, pri: 1, loose: 1.5 },
  bossHit: { layers: [{ s: 'hit2', v: 0.17, cut: 0.16 }], group: 'hit', every: 0.12, pri: 1, loose: 1.5 },
  kill: { layers: [{ s: pop, v: 0.36, lp: 5200, cut: 0.14 }], group: 'kill', every: 0, pri: 1 },
  killMany: { layers: [{ s: pop, v: 0.27, lp: 6000 }, { s: 'hit2', v: 0.2, cut: 0.2 }], group: 'kill', every: 0, pri: 2 },
  killElite: { layers: [{ s: 'pop1', v: 0.4, rate: 0.7 }, { s: 'hit2', v: 0.45, rate: 0.85 }, { s: 'tom', v: 0.3, rate: 0.7 }], group: 'world', every: 0.15, pri: 3 },
  gem: { layers: [{ s: 'gem', v: 0.36 }], group: 'pickup', every: 0, pri: 1 },
  gemBig: { layers: [{ s: 'gem', v: 0.38 }, { s: 'vibes', v: 0.1, cut: 0.35 }], group: 'pickup', every: 0, pri: 2 },
  coin: { layers: [{ s: 'coin', v: 0.3 }], group: 'pickup', every: 0.07, pri: 2, loose: 0.7 },
  cash: { layers: [{ s: 'paper', v: 0.24, rate: 1.3, cut: 0.2 }, { s: 'coin', v: 0.34, at: 0.08 }, { s: 'coin', v: 0.3, rate: 1.19, at: 0.17 }], group: 'pickup', every: 0.15, pri: 2 },
  food: { layers: [{ s: 'gulp', v: 0.5 }], group: 'pickup', every: 0.15, pri: 2, loose: 1 },
  coffee: { layers: [{ s: 'gulp', v: 0.4, rate: 1.2 }, { s: 'magnet', v: 0.2, rate: 1.4, at: 0.15 }], group: 'pickup', every: 0.2, pri: 3 },
  magnet: { layers: [{ s: 'magnet', v: 0.5 }], group: 'pickup', every: 0.3, pri: 3 },
  chest: big(0.4, true, [0.35, 1.3], { s: 'chest', v: 0.8 }),
  heal: { layers: [{ s: 'confirm', v: 0.12, rate: 0.75 }], group: 'pickup', every: 0.6, pri: 1 },
  hurt: big(0.15, true, [0.55, 0.16], { s: 'hurt', v: 0.75 }, { s: 'hit2', v: 0.42, rate: 0.8 }),
  shield: { layers: [{ s: 'sonic', v: 0.4, rate: 1.3, lp: 2600 }, { s: 'clang', v: 0.08, rate: 0.8 }], group: 'big', every: 0.3, pri: 3 },
  cover: big(0.1, true, null, { s: 'cover', v: 0.7 }, { s: 'snap', v: 0.35, at: 0.02 }),
  reveal: big(0.1, true, [0.3, 0.14], { s: 'reveal', v: 1 }, { s: 'explosion', v: 0.2, rate: 0.9, cut: 0.6 }),
  blown: big(0.1, true, [0.12, 0.7], { s: 'blown', v: 0.95 }, { s: 'warn', v: 0.24, rate: 1.4, cut: 0.25 }),
  spotted: { layers: [{ s: 'warn', v: 0.6, rate: 1.7, cut: 0.22 }, { s: 'tick', v: 0.5, rate: 1.3 }, { s: 'tick', v: 0.5, rate: 1.5, at: 0.09 }], group: 'big', every: 0.5, pri: 4, clean: true },
  coverReady: { layers: [{ s: 'snap', v: 0.7 }, { s: 'confirm', v: 0.85, at: 0.07 }], group: 'big', every: 0.5, pri: 3, clean: true },
  heart: { layers: [{ s: 'heart', v: 0.42 }], group: 'pulse', every: 0, pri: 3, clean: true },
  tick: { layers: [{ s: 'tick', v: 0.34 }], group: 'pulse', every: 0, pri: 3, clean: true },
  levelUp: big(0.5, true, [0.35, 0.9], { s: 'levelup', v: 0.72 }),
  evolve: big(0.5, true, [0.2, 1.7], { s: 'evolve', v: 0.95 }),
  bossIn: big(1, true, [0.12, 1.7], { s: 'bossin', v: 1 }, { s: 'tom', v: 0.6, rate: 0.6 }),
  bossDown: big(1, true, [0.15, 1.9], { s: 'bossdown', v: 0.85 }, { s: 'explosion', v: 0.4, rate: 0.8 }),
  bossMove: hostile(0.35, 4, { s: 'warn', v: 0.5 }),
  telegraph: hostile(0.24, 3, { s: 'warn', v: 0.36, rate: 1.35, cut: 0.3 }),
  swarm: { layers: [{ s: 'bossin', v: 0.3, rate: 1.5, cut: 0.9 }, { s: 'warn', v: 0.4, rate: 0.8 }], group: 'big', every: 2, pri: 3 },
  elite: { layers: [{ s: 'radio', v: 0.4 }, { s: 'bossin', v: 0.22, rate: 1.9, cut: 0.5, at: 0.1 }], group: 'big', every: 1, pri: 3 },
  callStart: { layers: [{ s: 'radio', v: 0.6 }], group: 'big', every: 0.5, pri: 3, clean: true },
  callWon: big(0.5, true, [0.45, 0.8], { s: 'won', v: 0.62 }),
  callLost: big(0.5, true, [0.45, 0.7], { s: 'lost', v: 0.6 }),
  meow: { layers: [{ s: 'meow', v: 0.42 }], group: 'big', every: 1, pri: 3, loose: 1 },
  blast: { layers: [{ s: 'explosion', v: 0.4 }, { s: 'hit2', v: 0.24, rate: 0.8 }], group: 'world', every: 0.12, pri: 2, loose: 2 },
  bossBlast: { layers: [{ s: 'explosion', v: 0.34, rate: 1.2, cut: 0.6 }], group: 'hostile', every: 0.12, pri: 2, loose: 2 },
  halt: { layers: [{ s: 'clang', v: 0.3, rate: 0.7 }, { s: 'sonic', v: 0.25 }], group: 'world', every: 0.3, pri: 2 },
  gravity: { layers: [{ s: 'sonic', v: 0.2, rate: 0.6, lp: 700 }], group: 'world', every: 0.15, pri: 1, loose: 2 },
  revive: big(0.5, true, [0.2, 1], { s: 'reveal', v: 0.9, rate: 0.9 }, { s: 'evolve', v: 0.35, rate: 1.3, cut: 1 }),
  propWood: world(0.09, 1, { s: 'smash', v: 0.24 }),
  propMetal: world(0.09, 1, { s: 'smash', v: 0.14, rate: 0.8 }, { s: 'clang', v: 0.14, rate: 0.8 }),
  propCar: world(0.12, 2, { s: 'carcrash', v: 0.34 }),
  letter: hostile(0.13, 1, { s: 'paper', v: 0.17, rate: 1.5, cut: 0.2 }),
  key: hostile(0.13, 1, { s: 'coin', v: 0.12, rate: 0.7, cut: 0.2 }),
  staple: hostile(0.13, 1, { s: 'click', v: 0.3, rate: 1.9 }),
  lamp: hostile(0.13, 1, { tone: [620, 380], wave: 'triangle', dur: 0.1, v: 0.09 }),
  lob: hostile(0.13, 1, { s: swish, v: 0.24, rate: 0.75 }),
  dawn: { layers: [{ s: 'dawn', v: 0.42, rate: 1.1225 }], group: 'big', every: 1, pri: 4, clean: true },
  defeat: { layers: [{ s: 'defeat', v: 0.6, rate: 0.7071 }], group: 'big', every: 1, pri: 4, clean: true },
} as const satisfies Readonly<Record<string, Recipe>>;
export type CueId = keyof typeof CUES;

const ui = (every: number, ...layers: Layer[]): Recipe => ({ layers, group: 'ui', every, pri: 4, clean: true });
export const UI_SOUNDS: Readonly<Record<UiSound, Recipe>> = {
  move: ui(0.035, { s: 'tick', v: 0.2, rate: 0.9 }),
  click: ui(0.04, { s: 'click', v: 0.6 }),
  confirm: ui(0.06, { s: 'click', v: 0.4, rate: 1.2 }, { s: 'confirm', v: 0.5 }),
  back: ui(0.06, { s: 'click', v: 0.5, rate: 0.75 }, { s: 'confirm', v: 0.22, rate: 0.6674 }),
  buy: ui(0.1, { s: 'stamp', v: 0.55 }, { s: 'coin', v: 0.5, at: 0.06 }, { s: 'coin', v: 0.4, rate: 1.26, at: 0.14 }),
  deny: ui(0.12, { tone: [156, 147], wave: 'triangle', dur: 0.09, v: 0.17 }, { tone: [131, 123], wave: 'triangle', dur: 0.14, v: 0.17, at: 0.11 }),
  card: ui(0.05, { s: 'paper', v: 0.36, rate: 1.6, cut: 0.16 }),
  reroll: ui(0.1, { s: 'paper', v: 0.4, rate: 1.3, cut: 0.2 }, { s: 'paper', v: 0.36, rate: 1.7, at: 0.09, cut: 0.2 }, { s: 'snap', v: 0.25, at: 0.2 }),
  stamp: ui(0.08, { s: 'stamp', v: 0.95 }, { s: 'paper', v: 0.2, rate: 1.4, at: 0.02, cut: 0.15 }),
  open: ui(0.1, { s: 'cover', v: 0.24, rate: 1.5 }, { s: 'paper', v: 0.24, rate: 1.1, at: 0.05, cut: 0.25 }),
};
