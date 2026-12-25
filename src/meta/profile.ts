import type { FavourId } from '../sim/data/favours';
import type { EnemyId, GearId, HeroId, PowerId, StageId } from '../sim/types';
import { ENEMY_IDS, GEAR_IDS, HERO_IDS, POWER_IDS, STAGE_IDS } from '../sim/types';
import { FAVOUR_IDS } from '../sim/data/favours';
import { MILESTONE_IDS, type MilestoneId } from './milestones';
import { SHOP, SHOP_IDS, type ShopId } from './shop';

export const SAVE_KEY = 'nobody-special.save';
export const SAVE_VERSION = 1;

export const QUALITY = ['auto', 'low', 'medium', 'high'] as const;
export type Quality = (typeof QUALITY)[number];
export const ACTIONS = ['up', 'down', 'left', 'right', 'mask', 'pause'] as const;
export type Action = (typeof ACTIONS)[number];

export interface Settings {
  master: number; music: number; sfx: number;
  muteHidden: boolean;
  quality: Quality;
  /** Percent of native resolution, 50 to 100. */
  resolution: number;
  showFps: boolean;
  /** 0 to 1. */
  shake: number;
  reduceFlashes: boolean;
  damageNumbers: boolean;
  /** Bright rings around enemy shots and warnings. */
  highContrast: boolean;
  /** 0.85 to 1.3. */
  uiScale: number;
  vibration: boolean;
  /** Touch: mask button on the left. */
  leftHanded: boolean;
  keys: Record<Action, readonly string[]>;
  /** 1 to 0.6 of incoming damage. For anyone who wants an easier night. */
  assistDamage: number;
  /** Game speed, 0.7 to 1. */
  assistSpeed: number;
}

export interface RunRecord {
  hero: HeroId; stage: StageId; rank: number; won: boolean; daily: boolean;
  time: number; level: number; kills: number; wages: number; at: number;
  powers: { id: PowerId; level: number; evolved: boolean; dealt: number }[];
  gear: { id: GearId; level: number }[];
  favours: FavourId[];
}

export interface Profile {
  version: number;
  wages: number;
  shop: Partial<Record<ShopId, number>>;
  milestones: MilestoneId[];
  /** Milestones finished since the board was last opened. */
  fresh: MilestoneId[];
  /** Experience per hero. */
  mastery: Partial<Record<HeroId, number>>;
  /** Highest rank beaten per district, -1 for never. */
  beaten: Partial<Record<StageId, number>>;
  /** Heroes that have won at least once. */
  winners: HeroId[];
  /** Cats helped out of trees. */
  cats: number;
  seen: { enemies: Partial<Record<EnemyId, number>>; powers: PowerId[]; evolved: PowerId[]; gear: GearId[]; favours: FavourId[] };
  totals: { runs: number; wins: number; kills: number; time: number; wages: number; ambushes: number; ambushKills: number; blown: number; calls: number; evolutions: number; bosses: number; chests: number; props: number; coverTime: number; bestAmbush: number; longest: number };
  history: RunRecord[];
  /** Best kills in the daily run, by date (YYYY-MM-DD). */
  daily: Record<string, { kills: number; time: number; won: boolean }>;
  tutorial: { moved: boolean; masked: boolean; revealed: boolean };
  last: { hero: HeroId; stage: StageId; rank: number };
  settings: Settings;
}

export const defaultSettings = (): Settings => ({
  master: 0.8, music: 0.6, sfx: 0.8, muteHidden: true, quality: 'auto', resolution: 100, showFps: false, shake: 0.7, reduceFlashes: false,
  damageNumbers: true, highContrast: false, uiScale: 1, vibration: true, leftHanded: false,
  keys: { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], mask: ['Space', 'ShiftLeft'], pause: ['Escape', 'KeyP'] },
  assistDamage: 1, assistSpeed: 1,
});

export const newProfile = (): Profile => ({
  version: SAVE_VERSION, wages: 0, shop: {}, milestones: [], fresh: [], mastery: {}, beaten: {}, winners: [], cats: 0,
  seen: { enemies: {}, powers: [], evolved: [], gear: [], favours: [] },
  totals: { runs: 0, wins: 0, kills: 0, time: 0, wages: 0, ambushes: 0, ambushKills: 0, blown: 0, calls: 0, evolutions: 0, bosses: 0, chests: 0, props: 0, coverTime: 0, bestAmbush: 0, longest: 0 },
  history: [], daily: {}, tutorial: { moved: false, masked: false, revealed: false },
  last: { hero: 'courier', stage: 'lantern', rank: 0 }, settings: defaultSettings(),
});

// ---- parsing: a save comes from disk or from a pasted code, so nothing in it is trusted ----

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const obj = (v: unknown): Obj => (isObj(v) ? v : {});
const num = (v: unknown, d: number, lo = 0, hi = 1e12): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d);
const oneOf = <T extends string>(v: unknown, all: readonly T[], d: T): T => (all as readonly unknown[]).includes(v) ? (v as T) : d;
const listOf = <T extends string>(v: unknown, all: readonly T[]): T[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is T => (all as readonly unknown[]).includes(x)))] : []);
const countsOf = <T extends string>(v: unknown, all: readonly T[], hi = 1e9, lo = 0): Partial<Record<T, number>> => {
  const o = obj(v);
  const out: Partial<Record<T, number>> = {};
  for (const k of all) if (typeof o[k] === 'number') out[k] = num(o[k], lo, lo, hi);
  return out;
};

export function parseProfile(raw: unknown): Profile {
  const d = newProfile();
  if (!isObj(raw)) return d;
  const set = obj(raw.settings);
  const keys = obj(set.keys);
  const seen = obj(raw.seen);
  const tot = obj(raw.totals);
  const last = obj(raw.last);
  const tut = obj(raw.tutorial);
  const daily: Profile['daily'] = {};
  for (const [k, v] of Object.entries(obj(raw.daily)).slice(-60)) if (/^\d{4}-\d\d-\d\d$/.test(k)) daily[k] = { kills: num(obj(v).kills, 0), time: num(obj(v).time, 0), won: bool(obj(v).won, false) };
  const shop = countsOf(raw.shop, SHOP_IDS, 99);
  for (const id of SHOP_IDS) if (shop[id] !== undefined) shop[id] = Math.min(SHOP[id].max, Math.floor(shop[id]));
  const s = d.settings;
  return {
    version: SAVE_VERSION,
    wages: Math.floor(num(raw.wages, 0)),
    shop,
    milestones: listOf(raw.milestones, MILESTONE_IDS),
    fresh: listOf(raw.fresh, MILESTONE_IDS),
    mastery: countsOf(raw.mastery, HERO_IDS),
    beaten: countsOf(raw.beaten, STAGE_IDS, 10, -1),
    winners: listOf(raw.winners, HERO_IDS),
    cats: num(raw.cats, 0),
    seen: { enemies: countsOf(seen.enemies, ENEMY_IDS), powers: listOf(seen.powers, POWER_IDS), evolved: listOf(seen.evolved, POWER_IDS), gear: listOf(seen.gear, GEAR_IDS), favours: listOf(seen.favours, FAVOUR_IDS) },
    totals: Object.fromEntries(Object.keys(d.totals).map((k) => [k, num(tot[k], 0)])) as Profile['totals'],
    history: (Array.isArray(raw.history) ? raw.history : []).filter(isObj).slice(0, 30).map((r) => ({
      hero: oneOf(r.hero, HERO_IDS, 'courier'), stage: oneOf(r.stage, STAGE_IDS, 'lantern'), rank: num(r.rank, 0, 0, 10), won: bool(r.won, false), daily: bool(r.daily, false),
      time: num(r.time, 0), level: num(r.level, 1), kills: num(r.kills, 0), wages: num(r.wages, 0), at: num(r.at, 0, 0, 1e14),
      powers: (Array.isArray(r.powers) ? r.powers : []).filter(isObj).slice(0, 7).map((p) => ({ id: oneOf(p.id, POWER_IDS, 'discs'), level: num(p.level, 1, 1, 7), evolved: bool(p.evolved, false), dealt: num(p.dealt, 0) })),
      gear: (Array.isArray(r.gear) ? r.gear : []).filter(isObj).slice(0, 6).map((g) => ({ id: oneOf(g.id, GEAR_IDS, 'gym'), level: num(g.level, 1, 1, 9) })),
      favours: listOf(r.favours, FAVOUR_IDS),
    })),
    daily,
    tutorial: { moved: bool(tut.moved, false), masked: bool(tut.masked, false), revealed: bool(tut.revealed, false) },
    last: { hero: oneOf(last.hero, HERO_IDS, 'courier'), stage: oneOf(last.stage, STAGE_IDS, 'lantern'), rank: num(last.rank, 0, 0, 10) },
    settings: {
      master: num(set.master, s.master, 0, 1), music: num(set.music, s.music, 0, 1), sfx: num(set.sfx, s.sfx, 0, 1), muteHidden: bool(set.muteHidden, true),
      quality: oneOf(set.quality, QUALITY, 'auto'), resolution: num(set.resolution, 100, 50, 100), showFps: bool(set.showFps, false),
      shake: num(set.shake, s.shake, 0, 1), reduceFlashes: bool(set.reduceFlashes, false), damageNumbers: bool(set.damageNumbers, true),
      highContrast: bool(set.highContrast, false), uiScale: num(set.uiScale, 1, 0.85, 1.3), vibration: bool(set.vibration, true), leftHanded: bool(set.leftHanded, false),
      keys: Object.fromEntries(ACTIONS.map((a) => {
        const k = keys[a];
        const ok = Array.isArray(k) ? k.filter((x): x is string => typeof x === 'string' && x.length < 24).slice(0, 2) : [];
        return [a, ok.length ? ok : s.keys[a]];
      })) as Settings['keys'],
      assistDamage: num(set.assistDamage, 1, 0.4, 1), assistSpeed: num(set.assistSpeed, 1, 0.6, 1),
    },
  };
}

/** Storage can be missing or full (private windows, embedded pages). The game must still run. */
export function loadProfile(): Profile {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (!text) return newProfile();
    try {
      return parseProfile(JSON.parse(text));
    } catch {
      // Damaged. Start fresh, but keep the old text in case it can be repaired.
      localStorage.setItem(`${SAVE_KEY}-damaged`, text);
      return newProfile();
    }
  } catch {
    return newProfile();
  }
}
export function saveProfile(p: Profile): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
/** Save as text, for moving between devices. */
export const exportCode = (p: Profile): string => btoa(unescape(encodeURIComponent(JSON.stringify(p))));
export function importCode(code: string): Profile | null {
  try {
    const raw: unknown = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    return isObj(raw) && typeof raw.version === 'number' ? parseProfile(raw) : null;
  } catch {
    return null;
  }
}

// ---- mastery ----
export const MASTERY_MAX = 10;
/** Experience needed to reach a mastery level. */
export const masteryAt = (level: number): number => (level <= 0 ? 0 : Math.round(300 * level + 140 * level * level));
export function masteryLevel(xp: number): number {
  let l = 0;
  while (l < MASTERY_MAX && xp >= masteryAt(l + 1)) l++;
  return l;
}
