import type { StatId, StatMods } from '../sim/types';

/** Your flat. Everything here is permanent. */
export const SHOP_IDS = [
  'dumbbells', 'kettle', 'mattress', 'plasters', 'doormat', 'wardrobe', 'radiator', 'trainers', 'hoover', 'desk',
  'horseshoe', 'jar', 'mirror', 'curtains', 'answerphone', 'calendar', 'shredder', 'spareroom',
] as const;
export type ShopId = (typeof SHOP_IDS)[number];

export interface ShopItem {
  readonly id: ShopId;
  readonly name: string;
  readonly text: string;
  readonly stat: StatId;
  readonly per: number;
  readonly max: number;
  /** Price of the first level. Each level costs `cost * (1 + level * 0.9)`. */
  readonly cost: number;
}
const s = (id: ShopId, name: string, text: string, stat: StatId, per: number, max: number, cost: number): ShopItem => ({ id, name, text, stat, per, max, cost });

export const SHOP: Readonly<Record<ShopId, ShopItem>> = {
  dumbbells: s('dumbbells', 'Dumbbells', '+4% damage', 'damage', 0.04, 5, 90),
  kettle: s('kettle', 'Kettle', '+3% haste', 'haste', 0.03, 4, 130),
  mattress: s('mattress', 'Better Mattress', '+10 max health', 'maxHp', 10, 4, 80),
  plasters: s('plasters', 'Box of Plasters', '+0.12 health per second', 'regen', 0.12, 4, 100),
  doormat: s('doormat', 'Tough Doormat', '+1 armour', 'armor', 1, 2, 260),
  wardrobe: s('wardrobe', 'Bigger Wardrobe', '+4% area', 'area', 0.04, 4, 110),
  radiator: s('radiator', 'Working Radiator', '+5% duration', 'duration', 0.05, 3, 100),
  trainers: s('trainers', 'Second Pair of Trainers', '+3% move speed', 'moveSpeed', 0.03, 3, 120),
  hoover: s('hoover', 'Vacuum Cleaner', '+15% pickup range', 'magnet', 0.15, 4, 70),
  desk: s('desk', 'Reading Lamp', '+4% experience', 'xp', 0.04, 5, 120),
  horseshoe: s('horseshoe', 'Horseshoe', '+6% luck', 'luck', 0.06, 4, 100),
  jar: s('jar', 'Tip Jar', '+8% wages', 'wages', 0.08, 5, 110),
  mirror: s('mirror', 'Hall Mirror', '+8% ambush damage', 'ambush', 0.08, 4, 130),
  curtains: s('curtains', 'Thick Curtains', '+6% time in cover', 'coverTime', 0.06, 4, 110),
  answerphone: s('answerphone', 'Answering Machine', '+1 reroll per night', 'rerolls', 1, 5, 70),
  calendar: s('calendar', 'Wall Calendar', '+1 skip per night', 'skips', 1, 3, 60),
  shredder: s('shredder', 'Paper Shredder', '+1 banish per night', 'banishes', 1, 4, 90),
  spareroom: s('spareroom', 'Nine-Volt Battery', '+1 extra life', 'revives', 1, 1, 900),
};
export const shopPrice = (item: ShopItem, owned: number): number => Math.round((item.cost * (1 + owned * 0.9)) / 5) * 5;

export function shopMods(owned: Partial<Record<ShopId, number>>): StatMods {
  const out: StatMods = {};
  for (const id of SHOP_IDS) {
    const n = Math.min(owned[id] ?? 0, SHOP[id].max);
    if (n > 0) out[SHOP[id].stat] = (out[SHOP[id].stat] ?? 0) + SHOP[id].per * n;
  }
  return out;
}
