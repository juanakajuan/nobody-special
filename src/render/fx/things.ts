import { Group, Mesh, ShaderMaterial, type Color } from 'three';
import { ShotMode } from '../../sim/pools';
import { PICKUP_KINDS, SHOT_KINDS, type PickupKind, type ShotKind } from '../../sim/types';
import type { World } from '../../sim/world';
import { allyLooks, objectiveLooks, pickupLooks, shotLooks, type AllyLookKey, type ObjectiveLookKey } from '../models/shots';
import { UnitBatch, type UnitLook } from '../units';
import { Decal } from './decals';
import type { Kitbag } from './kitbag';
import { CREAM, HOT, HOT_DARK, INK, MINT, POWER_INK, rand, tint, YELLOW } from './palette';
import { Strip } from './strips';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (k: number): number => (k < 0 ? 0 : k > 1 ? 1 : k);

/** Models are built once per page; every FxView shares them. */
let cache: { shots: Record<ShotKind, UnitLook>; pickups: Record<PickupKind, UnitLook>; allies: Record<AllyLookKey, UnitLook>; goals: Record<ObjectiveLookKey, UnitLook> } | null = null;
const looks = (): NonNullable<typeof cache> => (cache ??= { shots: shotLooks(), pickups: pickupLooks(), allies: allyLooks(), goals: objectiveLooks() });

interface Flight {
  /** Trail behind a moving shot, in seconds of travel. 0 for none. */
  readonly trail: number;
  readonly width: number;
  readonly col: Color;
  readonly core: Color;
  /** Metres "walked" per second, which rolls wheel parts and drives legs. */
  readonly roll: number;
  readonly cap: number;
}
const P = POWER_INK;
const flight = (trail: number, width: number, col: Color, core: Color, roll = 0, cap = 160): Flight => ({ trail, width, col, core, roll, cap });
const FLIGHT: Readonly<Record<ShotKind, Flight>> = {
  afterimage: flight(0.15, 0.3, P.slipstream.main, P.slipstream.accent, 9, 260),
  stopsign: flight(0.07, 0.4, P.stopsign.main, P.stopsign.accent),
  car: flight(0, 0, P.cartoss.main, P.cartoss.accent, 2.6, 60),
  soundwave: flight(0, 0, P.quiet.main, P.quiet.accent),
  planet: flight(0.1, 0.2, P.orbit.main, P.orbit.accent),
  claw: flight(0.05, 0.2, P.claws.main, P.claws.accent),
  disc: flight(0.085, 0.17, P.discs.main, P.discs.accent, 0, 260),
  hook: flight(0, 0, P.clothesline.main, P.clothesline.accent, 0, 80),
  star: flight(0.16, 0.34, P.fallingstar.accent, P.fallingstar.main, 5, 120),
  drone_bolt: flight(0.05, 0.09, P.sidekick.accent, P.sidekick.main, 0, 260),
  fist: flight(0.1, 0.62, P.haymaker.main, P.haymaker.accent, 0, 60),
  scrap: flight(0.05, 0.16, P.junkyard.main, P.junkyard.accent, 0, 260),
  newspaper: flight(0.04, 0.13, P.extra.accent, P.extra.main, 0, 320),
  umbrella: flight(0.09, 0.22, P.umbrella.main, P.umbrella.accent),
  seed: flight(0, 0, P.creepers.main, P.creepers.accent, 0, 120),
  iceshard: flight(0.04, 0.12, P.coldsnap.main, P.coldsnap.accent, 0, 260),
  e_letter: flight(0.05, 0.13, HOT, CREAM, 0, 320), e_key: flight(0.05, 0.13, HOT, CREAM, 0, 320), e_light: flight(0.05, 0.16, HOT, CREAM, 0, 400),
  e_staple: flight(0.05, 0.13, HOT, CREAM, 0, 400), e_paper: flight(0.05, 0.14, HOT, CREAM, 0, 400), e_ball: flight(0.05, 0.15, HOT, CREAM, 0, 400),
  e_prize: flight(0.05, 0.16, HOT, CREAM, 0, 320), e_brick: flight(0.05, 0.15, HOT, CREAM, 0, 320), e_tyre: flight(0.05, 0.16, HOT, CREAM, 0, 320),
};
const HOSTILE_FROM = SHOT_KINDS.indexOf('e_letter');
const FLY = 0.75;

interface Sparkle { readonly scale: number; readonly wobble: number; readonly bob: number; readonly halo: Color | null; readonly halfWidth: number }
const sparkle = (scale: number, wobble: number, bob: number, halo: Color | null, halfWidth: number): Sparkle => ({ scale, wobble, bob, halo, halfWidth });
const PICKUP: Readonly<Record<PickupKind, Sparkle>> = {
  xp1: sparkle(1, 0.5, 0.06, null, 0.2), xp2: sparkle(1, 0.5, 0.08, null, 0.28), xp3: sparkle(1, 0.45, 0.1, tint('#c9b2ff'), 0.5),
  coin: sparkle(1, 0.9, 0.07, null, 0.22), cash: sparkle(1, 0.35, 0.08, tint('#bfe8a8'), 0.4), food: sparkle(1.2, 0.35, 0.08, MINT, 0.5),
  magnet: sparkle(1.25, 0.4, 0.1, tint('#a8d0ff'), 0.5), coffee: sparkle(1.25, 0.35, 0.08, YELLOW, 0.4), chest: sparkle(1.15, 0.22, 0.05, YELLOW, 0.8),
};

/** Hostile models win depth ties against anything within about a metre and a half, so a crowd cannot hide them. */
function bringForward(b: UnitBatch, units: number): void {
  b.group.traverse((o) => {
    if (!(o instanceof Mesh) || !(o.material instanceof ShaderMaterial) || o.renderOrder !== 2) return;
    o.material.polygonOffset = true;
    o.material.polygonOffsetUnits = -units;
  });
}

const SCORCH = tint('#8a4326');
const LAUNDRY = [Strip.Towel, Strip.Shirt, Strip.Sock] as const;
const LAUNDRY_INK = [tint('#6aa8e8'), tint('#ffd86a'), tint('#8fd0a8'), tint('#f7efe0'), tint('#c3a8f7')] as const;

/** Solid things that move through the world: shots, pickups, allies, and the ropes and beams between them. */
export class ThingsView {
  readonly group = new Group();
  private readonly shots: UnitBatch[];
  private readonly pickups: UnitBatch[];
  private readonly allies = new Map<string, UnitBatch>();
  private readonly goals = new Map<string, UnitBatch>();
  private glintIn = 0;

  constructor(quality: 'low' | 'medium' | 'high') {
    const l = looks();
    const shadow = quality !== 'low';
    this.shots = SHOT_KINDS.map((kind, i) => {
      const b = new UnitBatch(l.shots[kind], FLIGHT[kind].cap, { shadow: false });
      if (i >= HOSTILE_FROM) bringForward(b, 26000);
      return b;
    });
    this.pickups = PICKUP_KINDS.map((kind) => new UnitBatch(l.pickups[kind], kind.startsWith('xp') || kind === 'coin' ? 420 : 40, { shadow: false }));
    for (const [key, look] of Object.entries(l.allies)) this.allies.set(key, new UnitBatch(look, 12, { shadow }));
    for (const [key, look] of Object.entries(l.goals)) this.goals.set(key, new UnitBatch(look, 1, { shadow }));
    for (const list of [this.shots, this.pickups, this.allies.values(), this.goals.values()]) for (const b of list) { this.group.add(b.group); b.group.visible = false; }
  }

  draw(k: Kitbag, w: World, alpha: number, dt: number): void {
    const hx = lerp(w.hero.px, w.hero.x, alpha);
    const hy = lerp(w.hero.py, w.hero.y, alpha);
    this.drawShots(k, w, alpha, hx, hy);
    this.drawPickups(k, w, alpha, dt, hx, hy);
    this.drawAllies(k, w, alpha);
    this.drawGoals(k, w);
    for (let i = 0; i < w.beams.length; i++) {
      const b = w.beams[i];
      const c = Math.cos(b.angle);
      const s = Math.sin(b.angle);
      const open = clamp01(b.t * 12) * clamp01((b.life - b.t) * 9);
      const wide = Math.max(0.16, b.width) * open;
      const ink = P.heatvision;
      k.strips.push(Strip.Beam, hx + c * 0.45, 1.35, hy + s * 0.45, hx + c * b.len, 0.55, hy + s * b.len, wide * 0.7, wide * 1.15, ink.main, ink.accent, i);
      // The scorched line under it is where it really hits.
      k.ground.push(Decal.Scorch, hx + c * b.len * 0.52, hy + s * b.len * 0.52, b.len * 0.48, b.width * 1.5 * open + 0.02, b.angle, 0, 0, 0, SCORCH, ink.main, 0.9);
      if (rand() < dt * 26) k.sprites.add(13, hx + c * b.len * rand(), 0.35, hy + s * b.len * rand(), 0, 1.4, 0, 0.35, 0.3 + rand() * 0.25, rand() < 0.5 ? ink.main : ink.accent, 1);
      if (rand() < dt * 30) k.sprites.add(0, hx + c * b.len, 0.6, hy + s * b.len, (rand() - 0.5) * 5, 2, (rand() - 0.5) * 5, 0.22, 0.4, ink.accent, 2, 6);
    }
  }

  private drawShots(k: Kitbag, w: World, alpha: number, hx: number, hy: number): void {
    const s = w.shots;
    const wide = k.options.highContrast;
    for (let i = 0; i < this.shots.length; i++) this.shots[i].begin();
    let planets = 0;
    let orbitA = 0;
    let orbitB = 0;
    for (let i = 0; i < s.n; i++) {
      const id = s.kind[i];
      const kind = SHOT_KINDS[id];
      const f = FLIGHT[kind];
      const x = lerp(s.px[i], s.x[i], alpha);
      const y = lerp(s.py[i], s.y[i], alpha);
      const z = lerp(s.pz[i], s.z[i], alpha);
      const t = s.t[i];
      const left = s.life[i] - t;
      const hostile = s.hostile[i] === 1;
      const vx = s.x[i] - s.px[i];
      const vy = s.y[i] - s.py[i];
      const step = Math.hypot(vx, vy) * 60;
      const mode = s.mode[i];
      let size = s.scale[i];
      if (kind !== 'seed') size *= Math.min(1, 0.45 + t * 9) * (mode === ShotMode.Lob ? 1 : clamp01(left * 9));
      let face = s.rot[i];
      if (kind === 'afterimage' || kind === 'fist') face = step > 0.5 ? Math.atan2(vy, vx) : face;
      if (mode === ShotMode.Orbit) face = Math.sin(t * 1.3 + i) * 0.22; // keeps the ring edge-on
      let lift = z;
      if (kind === 'afterimage') lift = 0;
      if (kind === 'star') lift = z * 0.55; // the camera is up there too
      if (kind === 'umbrella') lift = 0.15 + Math.abs(Math.sin(t * 6)) * 0.25;
      this.shots[id].push(x, lift, y, face, t * f.roll, kind === 'afterimage' ? 1 : 0, 0, hostile ? size * 1.08 : size, 0, 0, 1, kind === 'afterimage' ? clamp01(0.9 - left * 4) : 0);

      const r = s.radius[i];
      if (hostile) {
        // Shows exactly which patch of floor to leave, whatever the height of the model.
        k.danger.push(Decal.Disc, x, y, r * 1.25, r * 1.25, 0, 0, 0, 0, HOT_DARK, HOT, 0.55);
        if (wide) k.danger.push(Decal.Ring, x, y, r + 0.8, r + 0.8, 0, r + 0.26, 0.11, 0, CREAM, CREAM, 1, 0, FLY);
      } else if (mode === ShotMode.Lob) {
        // Where it will land: calm, dashed, shrinking on to the spot.
        const ex = s.x[i] + s.vx[i] * left;
        const ey = s.y[i] + s.vy[i] * left;
        const q = t / s.life[i];
        k.ground.push(Decal.Ring, ex, ey, r + 0.3, r + 0.3, 0, r * lerp(1.12, 0.92, q), 0.07, 14, f.col, f.col, 0.7);
        k.ground.push(Decal.Disc, ex, ey, r * 0.8 * (0.35 + 0.65 * q), r * 0.6 * (0.35 + 0.65 * q), 0, 0, 0, 0, INK, INK, 0.34);
      } else if (kind !== 'afterimage' && kind !== 'seed') {
        k.ground.push(Decal.Disc, x + 0.12, y - 0.05, r * 0.85, r * 0.65, 0, 0, 0, 0, INK, INK, 0.24);
      }

      if (f.trail > 0 && step > 1) {
        const h = kind === 'star' ? lift + 0.6 : kind === 'afterimage' ? 0.8 : lift + FLY;
        const back = f.trail * 60 * Math.min(1, t * 8);
        const drop = (s.z[i] - s.pz[i]) * back * (kind === 'star' ? 0.55 : 1);
        k.strips.push(Strip.Trail, x - vx * back, h - drop, y - vy * back, x, h, y, 0, f.width * size, f.col, f.core);
      }
      if (kind === 'hook') this.washingLine(k, hx, hy, x, y, i, s.evolved[i] === 1);
      if (kind === 'planet' && mode === ShotMode.Orbit) {
        planets++;
        const d = Math.hypot(x - hx, y - hy);
        if (Math.abs(d - orbitA) > 0.6 && orbitA === 0) orbitA = d;
        else if (Math.abs(d - orbitA) > 0.8) orbitB = d;
        const a = s.a[i];
        const dir = Math.sign(s.c[i]);
        // A short arc of comet tail that follows the circle rather than the tangent.
        for (let q = 0; q < 4; q++) {
          const a0 = a - dir * q * 0.17;
          const a1 = a - dir * (q + 1) * 0.17;
          k.strips.push(Strip.Trail, hx + Math.cos(a1) * d, FLY, hy + Math.sin(a1) * d, hx + Math.cos(a0) * d, FLY, hy + Math.sin(a0) * d, 0.2 * (1 - (q + 1) / 4), 0.2 * (1 - q / 4), f.col, f.core);
        }
      }
    }
    if (planets > 0) {
      if (orbitA > 0.5) k.ground.push(Decal.Ring, hx, hy, orbitA + 0.3, orbitA + 0.3, 0, orbitA, 0.05, 36, P.orbit.main, P.orbit.main, 0.7);
      if (orbitB > 0.5) k.ground.push(Decal.Ring, hx, hy, orbitB + 0.3, orbitB + 0.3, 0, orbitB, 0.05, 48, P.orbit.accent, P.orbit.accent, 0.6);
    }
    for (let i = 0; i < this.shots.length; i++) this.shots[i].end();
  }

  private washingLine(k: Kitbag, ax: number, ay: number, bx: number, by: number, seed: number, evolved: boolean): void {
    const ink = P.clothesline;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    k.strips.push(Strip.Rope, ax, 1.15, ay, bx, 1.0, by, 0.055, 0.055, ink.main, ink.accent);
    const n = Math.min(evolved ? 5 : 4, Math.floor(len / 1.25));
    for (let q = 1; q <= n; q++) {
      const u = (q * 1.25 - 0.35) / len;
      const x = ax + dx * u;
      const y = ay + dy * u;
      const sway = Math.sin(k.now.value * 13 + q * 1.7) * 0.14;
      const c = LAUNDRY_INK[(q + seed) % LAUNDRY_INK.length];
      k.strips.push(LAUNDRY[(q + seed) % 3], x, 1.12, y, x - (dx / len) * 0.3 + sway, 0.4, y - (dy / len) * 0.3 + 0.1, 0.27, 0.33, c, CREAM);
    }
  }

  private drawPickups(k: Kitbag, w: World, alpha: number, dt: number, hx: number, hy: number): void {
    const p = w.pickups;
    const time = k.now.value;
    for (let i = 0; i < this.pickups.length; i++) this.pickups[i].begin();
    for (let i = 0; i < p.n; i++) {
      const id = p.kind[i];
      const look = PICKUP[PICKUP_KINDS[id]];
      const x = lerp(p.px[i], p.x[i], alpha);
      const y = lerp(p.py[i], p.y[i], alpha);
      const t = p.t[i];
      const phase = x * 1.7 + y * 2.3;
      const drop = t < 0.35 ? Math.sin((t / 0.35) * Math.PI) * 0.9 : 0;
      const appear = clamp01(t * 6);
      let scale = look.scale;
      let height = drop + 0.05 + look.bob * (1 + Math.sin(time * 3.2 + phase));
      let face = Math.PI / 2 + Math.sin(time * 1.9 + phase) * look.wobble;
      if (p.pulled[i]) {
        const d = Math.hypot(hx - x, hy - y);
        height += Math.min(0.8, p.speed[i] > 0 ? 0.8 - d * 0.1 : 0.3);
        face += time * 16;
        scale *= 0.65 + 0.35 * clamp01(d * 0.5);
        const vx = (p.x[i] - p.px[i]) * 5;
        const vy = (p.y[i] - p.py[i]) * 5;
        if (p.speed[i] > 4) k.strips.push(Strip.Trail, x - vx, height + 0.3, y - vy, x, height + 0.3, y, 0, look.halfWidth * 0.5, id === 0 ? MINT : id === 1 ? P.discs.main : YELLOW, CREAM);
      } else {
        // Every few seconds each one gives a full flick of a turn.
        const beat = (time * 0.35 + phase * 0.13) % 1;
        if (beat < 0.12) face += (beat / 0.12) * Math.PI * 2;
        k.ground.push(Decal.Disc, x + 0.08, y - 0.04, look.halfWidth, look.halfWidth * 0.62, 0, 0, 0, 0, INK, INK, 0.3);
        if (look.halo) k.ground.push(Decal.Ring, x, y, look.halfWidth * 2.2, look.halfWidth * 2.2, 0, look.halfWidth * (1.5 + 0.12 * Math.sin(time * 4)), 0.06, 10, look.halo, look.halo, 0.85);
      }
      this.pickups[id].push(x, height, y, face, 0, 0, 0, scale, 0, 0, appear);
    }
    this.glintIn -= dt;
    if (this.glintIn <= 0 && p.n > 0) {
      this.glintIn = Math.max(0.05, 0.5 - p.n * 0.004);
      const i = Math.floor(rand() * p.n);
      if (!p.pulled[i]) k.glint(p.x[i] + 0.12, 0.6, p.y[i]);
    }
    for (let i = 0; i < this.pickups.length; i++) this.pickups[i].end();
  }

  private drawAllies(k: Kitbag, w: World, alpha: number): void {
    for (const b of this.allies.values()) b.begin();
    for (let i = 0; i < w.allies.length; i++) {
      const a = w.allies[i];
      if (a.kind === 'substitute' || a.kind === 'understudy' || a.kind === 'decoy') continue;
      const x = lerp(a.px, a.x, alpha);
      const y = lerp(a.py, a.y, alpha);
      const speed = Math.min(1, (Math.hypot(a.x - a.px, a.y - a.py) * 60) / 4.5);
      const hit = a.sinceAttack < 0.28 ? 1 - a.sinceAttack / 0.28 : 0;
      const appear = clamp01(a.t * 4 + (a.kind === 'civilian' || a.kind === 'van' || a.kind === 'treecat' ? 1 : 0));
      switch (a.kind) {
        case 'drone': this.allies.get('drone')?.push(x, a.z, y, a.face, 0, 0, 0, 1 + hit * 0.18, 0, 0, appear); break;
        case 'bodyguard':
          this.allies.get('bodyguard')?.push(x, 0, y, a.face, a.walked, speed, hit, 1, 0, 0, appear);
          break;
        case 'civilian': {
          const key: AllyLookKey = a.uid % 3 === 0 ? 'civilian:0' : a.uid % 3 === 1 ? 'civilian:1' : 'civilian:2';
          const calm = a.safe ? 0 : 0.35 + 0.25 * Math.sin(k.now.value * 11 + a.uid);
          this.allies.get(key)?.push(x, 0, y, a.safe ? a.face : a.uid * 1.7, a.walked, a.safe ? 1 : 0, a.safe ? 0 : -calm, 1, 0, 0, 1);
          if (!a.safe) {
            k.ground.push(Decal.Progress, x, y, 0.75, 0.75, 0, Math.max(0.01, a.hp), 0.11, 0, MINT, CREAM, 0.95);
          }
          break;
        }
        case 'van': case 'taxi':
          this.allies.get(a.kind)?.push(x, 0, y, a.face, a.walked, speed, 0, 1, 0, 0, appear);
          if (a.kind === 'van') k.ground.push(Decal.Progress, x, y, 3.1, 3.1, 0, 1 - a.hp / a.maxHp, 0.16, 0, YELLOW, CREAM, 0.95);
          break;
        case 'treecat': this.allies.get('treecat')?.push(x + 0.95, 1.92, y + 0.75, 1.1, 0, 0, 0, 1); break;
      }
    }
    for (const b of this.allies.values()) b.end();
  }

  private drawGoals(k: Kitbag, w: World): void {
    for (const b of this.goals.values()) b.begin();
    const c = w.call;
    if (c && c.zone >= 0) {
      const key: ObjectiveLookKey | null = c.id === 'bomb' ? 'o_bomb' : c.id === 'generator' ? 'o_generator' : c.id === 'errand' ? 'o_errand' : c.id === 'cattree' ? 'o_tree' : null;
      if (key) {
        const t = k.now.value;
        const tick = c.id === 'bomb' ? Math.max(0, Math.sin(t * (c.left < 10 ? 22 : 9))) : 0;
        const ring = c.id === 'errand' ? Math.max(0, Math.sin(t * 34)) * (Math.sin(t * 3) > 0 ? 0.03 : 0) : 0;
        this.goals.get(key)?.push(c.x, 0, c.y, c.id === 'cattree' ? 0 : Math.PI / 2 - 0.5 + ring * 3, 0, 0, 0, 1 + tick * 0.05 + ring, tick * (c.left < 10 ? 0.5 : 0), 0, 1);
      }
    }
    for (const b of this.goals.values()) b.end();
  }

  dispose(): void {
    for (const list of [this.shots, this.pickups, this.allies.values(), this.goals.values()]) for (const b of list) b.dispose();
  }
}
