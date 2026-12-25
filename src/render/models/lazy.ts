import type { UnitLook } from '../units';

type Makers<K extends string> = Readonly<Record<K, () => UnitLook>>;

/** Builds each model the first time it is asked for, then keeps it. */
export function lazy<K extends string>(makers: Makers<K>): (id: K) => UnitLook {
  const made = new Map<K, UnitLook>();
  return (id) => {
    let look = made.get(id);
    if (!look) { look = makers[id](); made.set(id, look); }
    return look;
  };
}
export function all<K extends string>(makers: Makers<K>, one: (id: K) => UnitLook): Record<K, UnitLook> {
  const out: Partial<Record<K, UnitLook>> = {};
  for (const id in makers) out[id] = one(id);
  return out as Record<K, UnitLook>;
}
