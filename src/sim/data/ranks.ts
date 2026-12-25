/** Difficulty ranks. Each one keeps every rule before it. */
export interface RankMods {
  hp: number; dmg: number; speed: number; spawn: number; elites: number;
  suspicion: number; heal: number; bossHp: number; choices: number; wages: number; coverRecharge: number;
}
export const RANKS: readonly { readonly name: string; readonly text: string; readonly mods: Partial<RankMods> }[] = [
  { name: 'Regular Hours', text: 'A normal night. Whatever that means.', mods: {} },
  { name: 'Overtime I', text: 'Enemies have 25% more health.', mods: { hp: 0.25, wages: 0.15 } },
  { name: 'Overtime II', text: '20% more enemies.', mods: { spawn: 0.2, wages: 0.15 } },
  { name: 'Overtime III', text: 'Enemies hit 25% harder.', mods: { dmg: 0.25, wages: 0.15 } },
  { name: 'Overtime IV', text: 'Suspicion builds 25% faster.', mods: { suspicion: 0.25, wages: 0.2 } },
  { name: 'Overtime V', text: 'Bosses have 40% more health, everyone else 20%.', mods: { bossHp: 1 / 6, hp: 0.2, wages: 0.2 } },
  { name: 'Overtime VI', text: 'Enemies move 10% faster.', mods: { speed: 0.1, wages: 0.2 } },
  { name: 'Overtime VII', text: 'All healing is halved.', mods: { heal: -0.5, wages: 0.25 } },
  { name: 'Overtime VIII', text: 'Twice as many Enforcers and Spotters.', mods: { elites: 1, wages: 0.25 } },
  { name: 'Overtime IX', text: 'Cover recharges 30% slower.', mods: { coverRecharge: -0.3, wages: 0.25 } },
  { name: 'Unpaid Overtime', text: 'Enemies have 35% more health and hit 20% harder.', mods: { hp: 0.35, dmg: 0.2, wages: 0.5 } },
];
export function rankMods(rank: number): RankMods {
  const m: RankMods = { hp: 1, dmg: 1, speed: 1, spawn: 1, elites: 1, suspicion: 1, heal: 1, bossHp: 1, choices: 0, wages: 1, coverRecharge: 0 };
  for (let i = 0; i <= Math.min(rank, RANKS.length - 1); i++) {
    const r = RANKS[i]!.mods;
    for (const k of Object.keys(r) as (keyof RankMods)[]) {
      // Health and damage stack on what came before, so each line is true by itself.
      if (k === 'hp' || k === 'dmg' || k === 'bossHp') m[k] *= 1 + (r[k] ?? 0);
      else m[k] += r[k] ?? 0;
    }
  }
  return m;
}
