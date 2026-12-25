import type { RunConfig, World } from '../sim/world';
import { hashSeed } from '../sim/rng';
import { HERO_IDS, STAGE_IDS, type HeroId, type StageId, type StatMods } from '../sim/types';
import { MILESTONE_IDS, MILESTONES, START_GEAR, START_HEROES, START_POWERS, unlocked, type MilestoneId } from './milestones';
import { masteryLevel, type Profile } from './profile';
import { shopMods } from './shop';

/** Everything a run changes about your save. */
export interface RunReward {
  readonly wages: number;
  readonly masteryGained: number;
  readonly masteryFrom: number;
  readonly masteryTo: number;
  readonly milestones: readonly MilestoneId[];
  /** First win at this rank here. */
  readonly rankCleared: boolean;
}

const add = <T>(list: T[], v: T): void => { if (!list.includes(v)) list.push(v); };

/**
 * Folds a finished run into the profile. `cats` and `wonOnce` come from the run loop because a win can be
 * followed by an endless stretch that ends in a loss.
 */
export function recordRun(p: Profile, w: World, wonOnce: boolean, cats: number, now: number): RunReward {
  const t = w.tally;
  const cfg = w.cfg;
  const wages = Math.round(t.wages);
  p.wages += wages;
  const tot = p.totals;
  tot.runs++; if (wonOnce) tot.wins++;
  tot.kills += t.kills; tot.time += w.time; tot.wages += wages; tot.ambushes += t.ambushes; tot.ambushKills += t.ambushKills;
  tot.blown += t.blown; tot.calls += t.callsWon; tot.evolutions += t.evolutions; tot.bosses += t.bossKills; tot.chests += t.chests;
  tot.props += t.propsBroken; tot.coverTime += t.coverTime;
  tot.bestAmbush = Math.max(tot.bestAmbush, t.bestAmbush);
  tot.longest = Math.max(tot.longest, w.time);
  p.cats += cats;
  for (const o of w.powers) { add(p.seen.powers, o.id); if (o.evolved) add(p.seen.evolved, o.id); }
  for (const g of w.gear) add(p.seen.gear, g.id);
  for (const f of w.favours) add(p.seen.favours, f);
  for (const [k, n] of Object.entries(t.byEnemy)) p.seen.enemies[k as keyof typeof t.byEnemy] = (p.seen.enemies[k as keyof typeof t.byEnemy] ?? 0) + (n ?? 0);
  let rankCleared = false;
  if (wonOnce && !cfg.daily) {
    rankCleared = cfg.rank > (p.beaten[cfg.stage] ?? -1);
    p.beaten[cfg.stage] = Math.max(p.beaten[cfg.stage] ?? -1, cfg.rank);
  }
  if (wonOnce) add(p.winners, cfg.hero);
  if (cfg.daily) {
    const day = cfg.day ?? dayKey(now);
    const old = p.daily[day];
    p.daily[day] = { kills: Math.max(old?.kills ?? 0, t.kills), time: Math.max(old?.time ?? 0, Math.round(w.time)), won: wonOnce || (old?.won ?? false) };
  }
  const xp = p.mastery[cfg.hero] ?? 0;
  const gained = Math.round((w.time / 3 + t.kills / 12 + t.bossKills * 40 + t.callsWon * 20) * (1 + cfg.rank * 0.1));
  p.mastery[cfg.hero] = xp + gained;
  p.history.unshift({
    hero: cfg.hero, stage: cfg.stage, rank: cfg.rank, won: wonOnce, daily: cfg.daily, time: Math.round(w.time), level: w.hero.level, kills: t.kills, wages, at: now,
    powers: w.powers.map((o) => ({ id: o.id, level: o.level, evolved: o.evolved, dealt: Math.round(o.dealt) })), gear: w.gear.map((g) => ({ ...g })), favours: [...w.favours],
  });
  p.history.length = Math.min(p.history.length, 30);
  const fresh: MilestoneId[] = [];
  for (const id of MILESTONE_IDS) {
    if (p.milestones.includes(id) || !MILESTONES[id].check(p, { w, t, won: wonOnce })) continue;
    p.milestones.push(id);
    p.fresh.push(id);
    fresh.push(id);
    const u = MILESTONES[id].unlock;
    if (u.kind === 'wages') p.wages += u.amount;
  }
  return { wages, masteryGained: gained, masteryFrom: masteryLevel(xp), masteryTo: masteryLevel(xp + gained), milestones: fresh, rankCleared };
}

/** Each mastery level: +2% damage and +3 health for that hero. Small, but it shows. */
export function masteryMods(p: Profile, hero: HeroId): StatMods {
  const l = masteryLevel(p.mastery[hero] ?? 0);
  return { damage: l * 0.02, maxHp: l * 3 };
}

export const dayKey = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const sum = (a: StatMods, b: StatMods): StatMods => {
  const out: StatMods = { ...a };
  for (const k of Object.keys(b) as (keyof StatMods)[]) out[k] = (out[k] ?? 0) + (b[k] ?? 0);
  return out;
};

export function runConfig(p: Profile, hero: HeroId, stage: StageId, rank: number, seed: number): RunConfig {
  return { hero, stage, rank, seed, daily: false, meta: sum(shopMods(p.shop), masteryMods(p, hero)), powers: unlocked(p, 'power', START_POWERS), gear: unlocked(p, 'gear', START_GEAR) };
}

/** Same hero, district and seed for everyone that day, with everything unlocked and no permanent upgrades. */
export function dailyConfig(now: number): RunConfig {
  const day = dayKey(now);
  const seed = hashSeed(`nobody-special ${day}`);
  return {
    hero: HERO_IDS[seed % HERO_IDS.length]!, stage: STAGE_IDS[(seed >>> 8) % STAGE_IDS.length]!, rank: (seed >>> 16) % 4, seed, daily: true, day,
    meta: { damage: 0.1, maxHp: 20, rerolls: 3, banishes: 1, skips: 1 }, powers: [...POWERS_ALL], gear: [...GEAR_ALL],
  };
}
import { GEAR_IDS as GEAR_ALL, POWER_IDS as POWERS_ALL } from '../sim/types';

export const heroesOpen = (p: Profile): HeroId[] => unlocked(p, 'hero', START_HEROES);
export const stagesOpen = (p: Profile): StageId[] => unlocked(p, 'stage', ['lantern']);
export const topRank = (p: Profile, stage: StageId): number => Math.min(10, (p.beaten[stage] ?? -1) + 1);
