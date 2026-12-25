import type { CityOptions } from './city';
import type { LifeCounts } from './life';
import type { Flicker } from './lights';
import type { SceneryOptions } from './scenery';
import type { Toy } from './toy';
import type { WaterOptions } from './water';

export type AddLight = (x: number, z: number, r: number, strength: number, color: string, flicker?: Flicker) => void;

/** Everything about a place that is not paint on the ground (see ground.ts), a prop or the hour (see moods.ts). */
export interface District {
  readonly scenery: SceneryOptions;
  build(k: Toy): void;
  readonly water?: WaterOptions;
  readonly city?: CityOptions;
  readonly life: LifeCounts;
  /** Fixed lights within about 40 m of (x, z). */
  lights(x: number, z: number, add: AddLight): void;
  /** How hard it rains, 0 to 1, at a given clock. */
  rain?(clock: number): number;
}

/** Calls `f(position, index)` for every multiple of `step` within 42 m of `x`. */
export function along(x: number, step: number, f: (at: number, i: number) => void, offset = 0): void {
  for (let i = Math.ceil((x - 42 - offset) / step); i <= Math.floor((x + 42 - offset) / step); i++) f(i * step + offset, i);
}
export const mod = (a: number, n: number): number => ((a % n) + n) % n;
