import type { RunStats, World } from '../sim/world';
import type { GearId, HeroId, PowerId, StageId } from '../sim/types';
import type { Profile } from './profile';

export type Unlock =
  | { kind: 'hero'; id: HeroId }
  | { kind: 'stage'; id: StageId }
  | { kind: 'power'; id: PowerId }
  | { kind: 'gear'; id: GearId }
  | { kind: 'wages'; amount: number };

export interface RunView { readonly w: World; readonly t: RunStats; readonly won: boolean }
interface Def {
  readonly name: string;
  readonly text: string;
  readonly unlock: Unlock;
  /** Progress, `have` out of `need`. Checked after each run against the updated profile. */
  readonly check: (p: Profile, run: RunView) => boolean;
  readonly progress?: (p: Profile) => readonly [number, number];
  readonly secret?: boolean;
}
const total = (key: keyof Profile['totals'], need: number): Pick<Def, 'check' | 'progress'> => ({
  check: (p) => p.totals[key] >= need, progress: (p) => [Math.min(need, Math.floor(p.totals[key])), need],
});
const beat = (stage: StageId, rank = 0): Pick<Def, 'check'> => ({ check: (p) => (p.beaten[stage] ?? -1) >= rank });
const run = (f: (r: RunView) => boolean): Pick<Def, 'check'> => ({ check: (_p, r) => f(r) });
const evolved = (id: PowerId): Pick<Def, 'check'> => ({ check: (p) => p.seen.evolved.includes(id) });
const cash = (amount: number): Unlock => ({ kind: 'wages', amount });

const defs = {
  // districts
  dawn1: { name: 'Rent Paid', text: 'Beat The Landlord on Lantern Row', unlock: { kind: 'stage', id: 'interchange' }, ...beat('lantern') },
  dawn2: { name: 'Clear Road', text: 'Beat Gridlock at The Interchange', unlock: { kind: 'stage', id: 'towers' }, ...beat('interchange') },
  dawn3: { name: 'Books Balanced', text: 'Beat The Auditor at Meridian Towers', unlock: { kind: 'stage', id: 'pier' }, ...beat('towers') },
  dawn4: { name: 'Closed for the Season', text: 'Beat Happy Harold on the pier', unlock: cash(800), ...beat('pier') },
  // heroes
  nurse: { name: 'Triage', text: 'Heal 150 health in one night', unlock: { kind: 'hero', id: 'nurse' }, ...run((r) => r.t.healed >= 150) },
  florist: { name: 'Green Fingers', text: 'Evolve any power', unlock: { kind: 'hero', id: 'florist' }, ...total('evolutions', 1) },
  crane: { name: 'Heavy Lifting', text: 'Smash 60 pieces of scenery', unlock: { kind: 'hero', id: 'crane' }, ...total('props', 60) },
  librarian: { name: 'Shh', text: 'Spend 3 minutes in cover', unlock: { kind: 'hero', id: 'librarian' }, ...total('coverTime', 180) },
  teacher: { name: 'Cover Lesson', text: 'Finish 8 emergencies', unlock: { kind: 'hero', id: 'teacher' }, ...total('calls', 8) },
  stargazer: { name: 'Late Showing', text: 'Survive until 3 am', unlock: { kind: 'hero', id: 'stargazer' }, ...total('longest', 600) },
  cat: { name: 'Nine Lives', text: 'Help a cat out of a tree three times', unlock: { kind: 'hero', id: 'cat' }, secret: true, check: (p: Profile) => p.cats >= 3, progress: (p: Profile) => [Math.min(3, p.cats), 3] },
  // powers
  p_heat: { name: 'Hot Under the Collar', text: 'Defeat 500 enemies', unlock: { kind: 'power', id: 'heatvision' }, ...total('kills', 500) },
  p_cold: { name: 'Cold Shoulder', text: 'Have your cover blown 5 times', unlock: { kind: 'power', id: 'coldsnap' }, ...total('blown', 5) },
  p_umbrella: { name: 'Rain Check', text: 'Survive 5 minutes', unlock: { kind: 'power', id: 'umbrella' }, ...total('longest', 300) },
  p_junk: { name: 'Bin Day', text: 'Smash 25 pieces of scenery', unlock: { kind: 'power', id: 'junkyard' }, ...total('props', 25) },
  p_shadow: { name: 'Long Night', text: 'Survive until 1 am', unlock: { kind: 'power', id: 'longshadow' }, ...total('longest', 400) },
  p_line: { name: 'Hung Out to Dry', text: 'Ambush 25 times', unlock: { kind: 'power', id: 'clothesline' }, ...total('ambushes', 25) },
  p_quiet: { name: 'Overdue', text: 'Open 10 chests', unlock: { kind: 'power', id: 'quiet' }, ...total('chests', 10) },
  p_sub: { name: 'Class Dismissed', text: 'Defeat 3 bosses', unlock: { kind: 'power', id: 'substitute' }, ...total('bosses', 3) },
  p_star: { name: 'Make a Wish', text: 'Reach level 25 in one night', unlock: { kind: 'power', id: 'fallingstar' }, ...run((r) => r.w.hero.level >= 25) },
  // gear
  g_nametag: { name: 'Hello My Name Is', text: 'Defeat 100 enemies in ambushes', unlock: { kind: 'gear', id: 'nametag' }, ...total('ambushKills', 100) },
  g_burner: { name: 'Untraceable', text: 'Ambush 10 times', unlock: { kind: 'gear', id: 'burner' }, ...total('ambushes', 10) },
  g_buspass: { name: 'Exact Change', text: 'Finish 3 emergencies', unlock: { kind: 'gear', id: 'buspass' }, ...total('calls', 3) },
  g_key: { name: 'Under the Mat', text: 'Defeat a boss', unlock: { kind: 'gear', id: 'sparekey' }, ...total('bosses', 1) },
  g_loyal: { name: 'Tenth One Free', text: 'Earn 500 wages in total', unlock: { kind: 'gear', id: 'loyalty' }, ...total('wages', 500) },
  g_penny: { name: 'Heads You Win', text: 'Open 5 chests', unlock: { kind: 'gear', id: 'luckycoin' }, ...total('chests', 5) },
  g_card: { name: 'Good Behaviour', text: 'Reach level 15 in one night', unlock: { kind: 'gear', id: 'librarycard' }, ...run((r) => r.w.hero.level >= 15) },
  // feats
  crowd: { name: 'Crowd Control', text: 'Defeat 5,000 enemies', unlock: cash(200), ...total('kills', 5000) },
  crowd2: { name: 'Standing Room Only', text: 'Defeat 50,000 enemies', unlock: cash(1000), ...total('kills', 50000) },
  surprise: { name: 'Surprise!', text: 'Deal 5,000 damage in one ambush', unlock: cash(200), ...total('bestAmbush', 5000) },
  surprise2: { name: 'Nobody Saw That Coming', text: 'Deal 50,000 damage in one ambush', unlock: cash(600), ...total('bestAmbush', 50000) },
  ghost: { name: 'Never Here', text: 'Win without your cover being blown, with 15 ambushes', unlock: cash(500), ...run((r) => r.w.atWin !== null && r.w.atWin.blown === 0 && r.w.atWin.ambushes >= 15) },
  nomask: { name: 'No Secrets', text: 'Win without ever going into cover', unlock: cash(500), ...run((r) => r.w.atWin !== null && r.w.atWin.ambushes === 0 && r.w.atWin.blown === 0) },
  untouched: { name: 'Clean Shirt', text: 'Survive 5 minutes without being hurt', unlock: cash(300), ...run((r) => Math.min(r.w.time, r.t.firstHurt) >= 300) },
  allcalls: { name: 'On Call', text: 'Finish 5 emergencies in one night', unlock: cash(300), ...run((r) => r.t.callsWon >= 5) },
  threevo: { name: 'Career Development', text: 'Evolve 3 powers in one night', unlock: cash(300), ...run((r) => r.t.evolutions >= 3) },
  sixevo: { name: 'Overqualified', text: 'Evolve 5 powers in one night', unlock: cash(800), ...run((r) => r.t.evolutions >= 5) },
  level50: { name: 'Seniority', text: 'Reach level 50 in one night', unlock: cash(400), ...run((r) => r.w.hero.level >= 50) },
  endless: { name: 'Double Shift', text: 'Last 5 minutes past dawn', unlock: cash(500), ...total('longest', 1200) },
  rank3: { name: 'Time and a Half', text: 'Win at Overtime III', unlock: cash(400), check: (p: Profile) => Object.values(p.beaten).some((r) => r >= 3) },
  rank6: { name: 'Double Time', text: 'Win at Overtime VI', unlock: cash(800), check: (p: Profile) => Object.values(p.beaten).some((r) => r >= 6) },
  rank10: { name: 'Labour Dispute', text: 'Win at Unpaid Overtime', unlock: cash(2000), check: (p: Profile) => Object.values(p.beaten).some((r) => r >= 10) },
  all4: { name: 'Quiet Night', text: 'Win Overtime V in every district', unlock: cash(1500), check: (p: Profile) => (['lantern', 'interchange', 'towers', 'pier'] as const).every((s) => (p.beaten[s] ?? -1) >= 5) },
  roster: { name: 'Everybody\'s Somebody', text: 'Win with all ten heroes', unlock: cash(2000), check: (p: Profile) => p.winners.length >= 10, progress: (p: Profile) => [p.winners.length, 10] },
  codex: { name: 'Complete Works', text: 'Evolve every power at least once', unlock: cash(2000), check: (p: Profile) => p.seen.evolved.length >= 22, progress: (p: Profile) => [p.seen.evolved.length, 22] },
  daily5: { name: 'Regular', text: 'Play 5 daily shifts', unlock: cash(300), check: (p: Profile) => Object.keys(p.daily).length >= 5, progress: (p: Profile) => [Math.min(5, Object.keys(p.daily).length), 5] },
  millionaire: { name: 'Savings Account', text: 'Earn 10,000 wages in total', unlock: cash(500), ...total('wages', 10000) },
  e_slip: { name: 'Express Delivery', text: 'Evolve Slipstream', unlock: cash(100), ...evolved('slipstream') },
  e_arc: { name: 'Tripped the Breaker', text: 'Evolve Arc Flash', unlock: cash(100), ...evolved('arcflash') },
  e_stop: { name: 'Lollipop Lady', text: 'Evolve Stop Sign', unlock: cash(100), ...evolved('stopsign') },
  e_punch: { name: 'Lunch Is Served', text: 'Evolve Haymaker', unlock: cash(100), ...evolved('haymaker') },
} as const satisfies Record<string, Def>;

export type MilestoneId = keyof typeof defs;
export const MILESTONES: Readonly<Record<MilestoneId, Def>> = defs;
export const MILESTONE_IDS = Object.keys(defs) as MilestoneId[];

export const START_HEROES: readonly HeroId[] = ['courier', 'electrician', 'crossing'];
export const START_POWERS: readonly PowerId[] = ['slipstream', 'arcflash', 'heartbeat', 'stopsign', 'creepers', 'cartoss', 'orbit', 'claws', 'discs', 'forcefield', 'sidekick', 'haymaker', 'extra'];
export const START_GEAR: readonly GearId[] = ['thermos', 'glasses', 'boots', 'gym', 'cord', 'rubberbands', 'bigcoat', 'lunchbox', 'firstaid', 'magnet', 'sneakers'];

interface UnlockIds { hero: HeroId; stage: StageId; power: PowerId; gear: GearId }
export function unlocked<K extends keyof UnlockIds>(p: Profile, kind: K, start: readonly UnlockIds[K][]): UnlockIds[K][] {
  const out = [...start];
  for (const m of p.milestones) {
    const u: Unlock = MILESTONES[m].unlock;
    if (matches(u, kind)) out.push(u.id);
  }
  return out;
}
function matches<K extends keyof UnlockIds>(u: Unlock, kind: K): u is Extract<Unlock, { kind: K }> & { id: UnlockIds[K] } {
  return u.kind === kind;
}
/** The milestone that unlocks something, for "locked" hints. */
export function unlockHint(kind: Unlock['kind'], id: string): MilestoneId | null {
  return MILESTONE_IDS.find((m) => { const u: Unlock = MILESTONES[m].unlock; return u.kind === kind && 'id' in u && u.id === id; }) ?? null;
}
