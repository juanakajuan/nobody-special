import { FAVOUR_IDS, type FavourId } from './data/favours';
import { GEAR } from './data/gear';
import { POWER_MAX, POWERS } from './data/powers';
import type { GearId, PowerId } from './types';
import { GEAR_SLOTS, type World } from './world';

export type DraftCard =
  | { readonly type: 'power'; readonly id: PowerId; readonly level: number; /** This would complete an evolution pair. */ readonly pair: boolean }
  | { readonly type: 'gear'; readonly id: GearId; readonly level: number; readonly pair: boolean }
  | { readonly type: 'cash'; readonly amount: number }
  | { readonly type: 'food'; readonly amount: number };

export type ChestPrize =
  | { readonly type: 'evolve'; readonly id: PowerId }
  | { readonly type: 'power'; readonly id: PowerId; readonly level: number }
  | { readonly type: 'gear'; readonly id: GearId; readonly level: number }
  | { readonly type: 'cash'; readonly amount: number };
export interface ChestResult { readonly prizes: readonly ChestPrize[]; readonly cash: number }

type Pick = DraftCard & ({ type: 'power' } | { type: 'gear' });

function candidates(w: World): { card: Pick; weight: number }[] {
  const out: { card: Pick; weight: number }[] = [];
  const fullP = w.powers.length >= w.maxPowers;
  const fullG = w.gear.length >= GEAR_SLOTS;
  for (const o of w.powers) {
    if (o.level < POWER_MAX && !w.banished.has(o.id)) out.push({ card: { type: 'power', id: o.id, level: o.level + 1, pair: false }, weight: 1.7 });
  }
  if (!fullP) {
    for (const id of w.cfg.powers) {
      if (w.banished.has(id) || w.powers.some((o) => o.id === id)) continue;
      const pair = w.gear.some((g) => g.id === POWERS[id].evo.gear);
      out.push({ card: { type: 'power', id, level: 1, pair }, weight: pair ? 1.3 : 0.8 });
    }
  }
  for (const o of w.gear) {
    if (o.level < GEAR[o.id].max && !w.banished.has(o.id)) out.push({ card: { type: 'gear', id: o.id, level: o.level + 1, pair: false }, weight: 1.0 });
  }
  if (!fullG) {
    for (const id of w.cfg.gear) {
      if (w.banished.has(id) || w.gear.some((o) => o.id === id)) continue;
      const pair = w.powers.some((p) => POWERS[p.id].evo.gear === id && !p.evolved);
      out.push({ card: { type: 'gear', id, level: 1, pair }, weight: pair ? 1.5 : 0.65 });
    }
  }
  return out;
}

/** Is there anything left worth choosing between? */
export const canDraft = (w: World): boolean => candidates(w).length > 0;

/** Three cards, sometimes four. With `keep` set only that slot is replaced. */
export function rollDraft(w: World, keep?: number): DraftCard[] {
  const rng = w.draftRng;
  const lucky = Math.min(0.6, (w.stats.luck - 1) * 0.55 + 0.06);
  const n = keep !== undefined ? w.draft.length : 3 + (rng.chance(lucky) ? 1 : 0);
  const pool = candidates(w);
  const cards: DraftCard[] = [];
  const take = (): DraftCard | null => {
    if (pool.length === 0) return null;
    const c = rng.weighted(pool, (p) => p.weight);
    pool.splice(pool.indexOf(c), 1);
    return c.card;
  };
  if (keep !== undefined) {
    for (const c of w.draft) {
      const at = pool.findIndex((p) => 'id' in c && p.card.id === c.id);
      if (at >= 0) pool.splice(at, 1);
    }
    const next = [...w.draft];
    next[keep] = take() ?? filler(w, 0);
    return next;
  }
  // Nobody should reach level 4 with one power because the dice said so.
  if (w.powers.length < 2 && w.hero.level <= 3) {
    const fresh = pool.filter((p) => p.card.type === 'power' && p.card.level === 1);
    if (fresh.length > 0) {
      const c = rng.weighted(fresh, (p) => p.weight);
      pool.splice(pool.indexOf(c), 1);
      cards.push(c.card);
    }
  }
  while (cards.length < n) {
    const c = take();
    if (!c) break;
    cards.push(c);
  }
  for (let k = 0; cards.length < 2; k++) cards.push(filler(w, k));
  return cards;
}
const filler = (w: World, k: number): DraftCard => (k % 2 === 0 ? { type: 'cash', amount: 15 + Math.round(w.minutes * 2) } : { type: 'food', amount: 35 });

export function openChest(w: World): ChestResult {
  const rng = w.draftRng;
  const prizes: ChestPrize[] = [];
  const evo = w.powers.find((o) => w.canEvolve(o));
  if (evo) {
    w.evolve(evo);
    prizes.push({ type: 'evolve', id: evo.id });
  }
  const roll = rng.next() / w.stats.luck;
  const n = (evo ? 0 : 1) + (roll < 0.05 ? 4 : roll < 0.24 ? 2 : 0);
  for (let k = 0; k < n; k++) {
    const ups: { type: 'power' | 'gear'; up: () => ChestPrize }[] = [];
    for (const o of w.powers) if (o.level < POWER_MAX) ups.push({ type: 'power', up: () => { w.addPower(o.id); return { type: 'power', id: o.id, level: o.level }; } });
    for (const o of w.gear) if (o.level < GEAR[o.id].max) ups.push({ type: 'gear', up: () => { w.addGear(o.id); return { type: 'gear', id: o.id, level: o.level }; } });
    if (ups.length === 0) {
      prizes.push({ type: 'cash', amount: 25 });
      w.tally.wages += 25 * w.wageRate();
    } else prizes.push(rng.weighted(ups, (u) => (u.type === 'power' ? 2 : 1)).up());
  }
  const cash = Math.round((8 + w.minutes * 1.6) * w.wageRate());
  w.tally.wages += cash;
  return { prizes, cash };
}

export function offerFavours(w: World): FavourId[] {
  const left = FAVOUR_IDS.filter((f) => !w.favours.includes(f));
  return w.draftRng.shuffle([...left]).slice(0, 3);
}
