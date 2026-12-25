import { Group, type Color, type IUniform } from 'three';
import { ENEMIES } from '../../sim/data/enemies';
import { Bodies, type LookOf } from './bodies';
import { DecalLayer, Stamps } from './decals';
import { Numbers } from './numbers';
import { CREAM, POWER_INK, rand, range } from './palette';
import { makeSolids, makeSprites, Solid, Sprite, type Particles, type SpriteId } from './particles';
import { Bolts, Strips } from './strips';

export type Quality = 'low' | 'medium' | 'high';
export interface FxOptions { damageNumbers: boolean; reduceFlashes: boolean; highContrast: boolean }

const BUDGET: Readonly<Record<Quality, { sprites: number; solids: number; share: number }>> = {
  low: { sprites: 420, solids: 220, share: 0.5 },
  medium: { sprites: 800, solids: 380, share: 0.8 },
  high: { sprites: 1200, solids: 560, share: 1 },
};
const TAU = Math.PI * 2;

/** Every drawing surface the effects share, plus the handful of bursts everything is built from. */
export class Kitbag {
  readonly group = new Group();
  readonly now: IUniform<number> = { value: 0 };
  /** Ground art, under shadows and figures. */
  readonly ground: DecalLayer;
  /** Hostile ground art. Always over the friendly layer. */
  readonly danger: DecalLayer;
  /** Drawn faintly through everything, for the few marks a crowd must not hide. */
  readonly overlay: DecalLayer;
  readonly stamps = new Stamps();
  readonly sprites: Particles;
  /** Hostile sprites, drawn after friendly ones. */
  readonly hot: Particles;
  readonly solids: Particles;
  readonly strips: Strips;
  readonly bolts = new Bolts(POWER_INK.arcflash.main, POWER_INK.arcflash.accent);
  readonly numbers: Numbers;
  readonly bodies: Bodies;
  readonly options: FxOptions = { damageNumbers: true, reduceFlashes: false, highContrast: false };
  shake = 0;
  private readonly share: number;

  constructor(quality: Quality, enemyLook: LookOf) {
    const b = BUDGET[quality];
    this.share = b.share;
    this.ground = new DecalLayer(420, 0.8, 500, this.now);
    this.danger = new DecalLayer(420, 1.2, 700, this.now);
    this.overlay = new DecalLayer(24, 4.5, 0, this.now, false);
    this.sprites = makeSprites(b.sprites, this.now, 3.2);
    this.hot = makeSprites(140, this.now, 4);
    this.solids = makeSolids(b.solids, this.now);
    this.strips = new Strips(520, this.now);
    this.numbers = new Numbers(5);
    this.bodies = new Bodies(enemyLook, this.now, (id) => ENEMIES[id]);
    this.group.add(this.ground.mesh, this.danger.mesh, this.overlay.mesh, this.sprites.mesh, this.hot.mesh, this.solids.mesh, this.strips.mesh, this.numbers.mesh, this.bodies.group);
  }
  bump(amount: number): void {
    this.shake = Math.min(1, Math.max(this.shake, amount));
  }
  /** Scales a particle count to the quality tier and the reduce-flashes option. At least one always survives. */
  count(n: number): number {
    return Math.max(1, Math.round(n * this.share * (this.options.reduceFlashes ? 0.5 : 1)));
  }

  /** Toy smoke thrown outwards from a circle of radius `r`. */
  puffs(n: number, x: number, z: number, r: number, speed: number, size: number, life: number, a: Color, b: Color, delay = 0): void {
    const m = this.count(n);
    const from = rand() * TAU;
    for (let i = 0; i < m; i++) {
      const t = from + ((i + range(-0.3, 0.3)) / m) * TAU;
      const s = speed * range(0.6, 1.1);
      const c = Math.cos(t);
      const d = Math.sin(t);
      this.solids.add(Solid.Puff, x + c * r, range(0.1, 0.45), z + d * r, c * s, range(0.4, 1.5), d * s, life * range(0.75, 1.15), size * range(0.65, 1.2), i % 3 === 0 ? b : a, 3.4, 0, rand(), range(-1, 1), 1, 0, delay);
    }
  }
  /** Chunky bits that fly, bounce once and lie still for a moment. */
  chips(n: number, x: number, y: number, z: number, speed: number, up: number, size: number, life: number, a: Color, b: Color, c: Color, delay = 0): void {
    const m = this.count(n);
    for (let i = 0; i < m; i++) {
      const t = rand() * TAU;
      const s = speed * range(0.35, 1);
      this.solids.add(Solid.Chip, x, y, z, Math.cos(t) * s, up * range(0.6, 1.2), Math.sin(t) * s, life * range(0.8, 1.2), size * range(0.6, 1.25), i % 4 === 3 ? c : i % 2 ? b : a, 1.1, 17, rand(), range(-14, 14), range(0.8, 1.7), 0, delay);
    }
  }
  /** Paper streaks shot straight out along the ground. */
  streaks(n: number, x: number, y: number, z: number, r: number, speed: number, size: number, life: number, a: Color, b: Color, delay = 0, hot = false): void {
    const m = this.count(n);
    const from = rand() * TAU;
    const layer = hot ? this.hot : this.sprites;
    for (let i = 0; i < m; i++) {
      const t = from + ((i + range(-0.35, 0.35)) / m) * TAU;
      const c = Math.cos(t);
      const d = Math.sin(t);
      const s = speed * range(0.65, 1.15);
      layer.add(Sprite.Streak, x + c * r, y, z + d * r, c * s, 0, d * s, life * range(0.7, 1.1), size * range(0.7, 1.2), i % 2 ? b : a, 4.5, 0, 0, 0, range(3.5, 6), 1, delay, 1);
    }
  }
  /** Loose flat shapes tossed into the air. */
  toss(shape: SpriteId, n: number, x: number, y: number, z: number, speed: number, up: number, size: number, life: number, a: Color, b: Color, gravity = 9, delay = 0, stretch = 1): void {
    const m = this.count(n);
    for (let i = 0; i < m; i++) {
      const t = rand() * TAU;
      const s = speed * range(0.3, 1);
      this.sprites.add(shape, x, y, z, Math.cos(t) * s, up * range(0.5, 1.15), Math.sin(t) * s, life * range(0.75, 1.15), size * range(0.7, 1.2), i % 2 ? b : a, 1.6, gravity, range(-0.6, 0.6), range(-6, 6), stretch, 0, delay);
    }
  }
  /** One flat shape that pops where it is told. */
  pop(shape: SpriteId, x: number, y: number, z: number, size: number, life: number, col: Color, rot = 0, rise = 0, delay = 0, spin = 0): void {
    this.sprites.add(shape, x, y, z, 0, rise, 0, life, size, col, 3, 0, rot, spin, 1, 0, delay);
  }
  popHot(shape: SpriteId, x: number, y: number, z: number, size: number, life: number, col: Color, rot = 0, rise = 0, delay = 0): void {
    this.hot.add(shape, x, y, z, 0, rise, 0, life, size, col, 3, 0, rot, 0, 1, 0, delay);
  }
  /** A bright cut-out star on the floor for a few frames. Skipped when flashes are reduced. */
  flash(x: number, z: number, r: number, spikes: number, col: Color, edge: Color, life = 0.13, delay = 0): void {
    if (this.options.reduceFlashes) return;
    const s = this.stamps.add(7, x, z, life, col, edge);
    s.r0 = r * 0.7; s.r1 = r; s.a0 = s.a1 = spikes; s.b0 = 0; s.b1 = 0.85; s.c = 0.72; s.hold = 1; s.t = -delay;
    s.seed = rand(); s.angle = rand() * TAU;
  }
  glint(x: number, y: number, z: number): void {
    this.sprites.add(Sprite.Star4, x, y, z, 0, 0, 0, 0.32, 0.34, CREAM, 1, 0, 0, 2.5);
  }

  begin(): void {
    this.ground.begin(); this.danger.begin(); this.overlay.begin(); this.strips.begin();
  }
  end(dt: number): void {
    this.stamps.draw(this.ground, this.danger, dt);
    this.bolts.draw(this.strips, dt);
    this.ground.end(); this.danger.end(); this.overlay.end(); this.strips.end();
    this.sprites.flush(); this.hot.flush(); this.solids.flush(); this.bodies.flush();
    this.numbers.draw(dt);
  }
  dispose(): void {
    this.ground.dispose(); this.danger.dispose(); this.overlay.dispose(); this.sprites.dispose(); this.hot.dispose(); this.solids.dispose();
    this.strips.dispose(); this.numbers.dispose(); this.bodies.dispose();
  }
}
