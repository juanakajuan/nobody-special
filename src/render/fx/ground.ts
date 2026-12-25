import type { Color } from 'three';
import { ENEMIES } from '../../sim/data/enemies';
import { MAX_ZONES } from '../../sim/pools';
import { ENEMY_IDS, ZONE_KINDS, type ZoneKind } from '../../sim/types';
import type { World } from '../../sim/world';
import { Decal, type DecalId } from './decals';
import type { Kitbag } from './kitbag';
import { CREAM, DUST, DUST_DARK, HOT, INK, MINT, PAPER, POWER_INK, rand, range, TEAL, tint, YELLOW } from './palette';
import { Sprite } from './particles';

const SPOTTER = ENEMY_IDS.indexOf('spotter');
const spot = ENEMIES.spotter.behaviour;
const TORCH = spot.kind === 'spot' ? { range: spot.range, arc: spot.arc } : { range: 8.5, arc: 0.85 };
const TORCHLIGHT = tint('#ffe9a8');
const EMBER = tint('#e8852c');
const GLUE = tint('#8d7a4e');
const TRACK = tint('#e9e2ee');
const FIELD = POWER_INK.forcefield;
/** Hostile puddles are laid down together with the warning circle and only become real when it lands. */
const PUDDLE_LIFE = 4.5;

const isTelegraph = (k: ZoneKind): boolean => k === 'w_circle' || k === 'w_line' || k === 'w_cone' || k === 'w_ring';
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (k: number): number => 1 - (1 - k) * (1 - k) * (1 - k);
const clamp01 = (k: number): number => (k < 0 ? 0 : k > 1 ? 1 : k);

/** Telegraphs seen last frame, so the moment one goes off can be drawn. The simulation does not announce it for every shape. */
class Watch {
  n = 0;
  readonly uid = new Int32Array(MAX_ZONES);
  readonly kind = new Uint8Array(MAX_ZONES);
  readonly d = new Float32Array(MAX_ZONES * 7); // x, y, r, len, angle, t, life
}

/** Everything that lies on the floor: zones, warnings, objectives, the hero's rings and the spotters' torches. */
export class GroundView {
  private before = new Watch();
  private after = new Watch();
  /** Suspicion eased for display. */
  private suspicion = 0;
  private ringShown = 0;
  /** 1 on each force field tick, fading. */
  fieldTick = 0;
  private embers = 0;

  draw(k: Kitbag, w: World, alpha: number, dt: number): void {
    this.zones(k, w, dt);
    this.torches(k, w, alpha);
    this.heroRings(k, w, alpha, dt);
  }

  private zones(k: Kitbag, w: World, dt: number): void {
    const z = w.zones;
    const g = k.ground;
    const line = k.options.highContrast ? 0.26 : 0.13;
    const seen = this.after;
    seen.n = 0;
    this.embers -= dt;
    const flick = this.embers <= 0;
    if (flick) this.embers = 0.09;
    for (let i = 0; i < z.n; i++) {
      const kind = ZONE_KINDS[z.kind[i]];
      const x = z.x[i];
      const y = z.y[i];
      const r = z.r[i];
      const t = z.t[i];
      const left = z.life[i] - t;
      const seed = (z.uid[i] * 0.618) % 1;
      const evolved = z.evolved[i] === 1;
      const grow = ease(clamp01(t * 4)) * clamp01(left * 4);
      switch (kind) {
        case 'vines': {
          const ink = POWER_INK.creepers;
          g.push(Decal.Vines, x, y, r * 1.08, r * 1.08, 0, ease(clamp01(t * 3.2)) * clamp01(left * 3), evolved ? 1 : 0, 0, ink.main, ink.accent, 1, seed * 6);
          break;
        }
        case 'shadow': {
          const ink = POWER_INK.longshadow;
          g.push(Decal.Shadow, x, y, r * 1.1, r * 1.1, 0, grow, evolved ? 1 : 0, 0, ink.main, ink.accent, 0.9, seed);
          break;
        }
        case 'frost':
          g.push(Decal.Glue, x, y, r * 1.1, r * 1.1, 0, grow, 0, 0, POWER_INK.coldsnap.main, CREAM, 0.6, seed);
          break;
        case 'fire':
          g.push(Decal.Fire, x, y, r * 1.1, r * 1.1, 0, grow * 0.95, 0, 0, EMBER, YELLOW, 0.95, seed * 9);
          if (flick && left > 0.3) k.sprites.add(Sprite.Flame, x + range(-0.6, 0.6) * r, 0.35, y + range(-0.6, 0.6) * r, 0, 1.6, 0, 0.42, range(0.35, 0.6), rand() < 0.4 ? YELLOW : EMBER, 1);
          break;
        case 'shockpool': {
          const ink = POWER_INK.arcflash;
          g.push(Decal.Pool, x, y, r * 1.08, r * 1.08, 0, grow, 0, 0, ink.accent, ink.main, 1, seed * 6);
          break;
        }
        case 'vortex': {
          const ink = POWER_INK.junkyard;
          const crush = clamp01(left * 5);
          g.push(Decal.Vortex, x, y, r * 1.05, r * 1.05, 0, ease(clamp01(t * 5)) * lerp(0.35, 1, crush), 0, 0, ink.main, ink.accent, 1, seed);
          if (flick) {
            const a = rand() * 6.283;
            k.solids.add(0, x + Math.cos(a) * r * 0.95, 0.4, y + Math.sin(a) * r * 0.95, -Math.cos(a) * r * 3 - Math.sin(a) * 4, 0.6, -Math.sin(a) * r * 3 + Math.cos(a) * 4, 0.4, range(0.2, 0.34), rand() < 0.5 ? ink.main : ink.accent, 2, 0, rand(), 12, 1.4);
          }
          break;
        }
        case 'forcefield':
          g.push(Decal.Field, x, y, r * 1.2, r * 1.2, 0, r * grow, 0.09, 0, FIELD.main, FIELD.accent, 1, 0);
          break;
        case 'crosswalk':
          g.push(Decal.Crosswalk, x, y, r, r, z.angle[i], 1, 0, 0, PAPER, PAPER, grow, 0);
          break;
        case 'lastseen':
          g.push(Decal.Chalk, x, y, 1.35, 1.35, 0, 0, 0, 0, PAPER, PAPER, clamp01(t * 5) * clamp01(left) * 0.85, 0);
          break;
        case 'w_circle': case 'w_line': case 'w_cone': case 'w_ring': {
          this.telegraph(k, kind, x, y, r, z.len[i], z.angle[i], clamp01(t / z.life[i]), line, HOT, CREAM, clamp01(t * 14));
          const o = seen.n++;
          seen.uid[o] = z.uid[i]; seen.kind[o] = z.kind[i];
          const q = o * 7;
          seen.d[q] = x; seen.d[q + 1] = y; seen.d[q + 2] = r; seen.d[q + 3] = z.len[i]; seen.d[q + 4] = z.angle[i]; seen.d[q + 5] = t; seen.d[q + 6] = z.life[i];
          break;
        }
        case 'h_glue': case 'h_fire': {
          const live = PUDDLE_LIFE - left;
          if (live < 0) break;
          const on = ease(clamp01(live * 5)) * clamp01(left * 3);
          if (kind === 'h_glue') k.danger.push(Decal.Glue, x, y, r * 1.08, r * 1.08, 0, on, 0, 0, GLUE, HOT, 0.95, seed * 6);
          else {
            k.danger.push(Decal.Fire, x, y, r * 1.08, r * 1.08, 0, on, 0, 0, HOT, CREAM, 0.95, seed * 9);
            if (flick) k.hot.add(Sprite.Flame, x + range(-0.6, 0.6) * r, 0.3, y + range(-0.6, 0.6) * r, 0, 1.3, 0, 0.36, range(0.28, 0.46), rand() < 0.35 ? CREAM : HOT, 1);
          }
          break;
        }
        case 'o_bomb': case 'o_generator': case 'o_errand': case 'o_tree': case 'o_booth': {
          const mine = w.call !== null && w.call.zone === z.uid[i];
          const active = mine && w.call !== null && w.call.active;
          const urgent = kind === 'o_bomb' && w.call !== null && w.call.left < 10;
          const beat = active ? 0.17 + 0.03 * Math.sin(k.now.value * 9) : 0.12;
          const col: Color = urgent ? YELLOW : kind === 'o_errand' || kind === 'o_tree' ? MINT : YELLOW;
          g.push(Decal.Progress, x, y, r, r, 0, z.progress[i], beat, 0, col, TRACK, 1, 0);
          break;
        }
      }
    }
    this.snaps(k, seen);
    this.after = this.before;
    this.before = seen;
  }

  private telegraph(k: Kitbag, kind: ZoneKind, x: number, y: number, r: number, len: number, angle: number, progress: number, line: number, col: Color, core: Color, alpha: number): void {
    const d = k.danger;
    if (kind === 'w_line') d.push(Decal.TeleLine, x + Math.cos(angle) * len * 0.5, y + Math.sin(angle) * len * 0.5, len * 0.5, r, angle, progress, line, 0, col, core, alpha);
    else if (kind === 'w_cone') d.push(Decal.TeleCone, x, y, r, r, angle, progress, line, len, col, core, alpha);
    else if (kind === 'w_ring') d.push(Decal.TeleRing, x, y, r, r, 0, progress, line, len, col, core, alpha);
    else d.push(Decal.TeleCircle, x, y, r, r, 0, progress, line, 0, col, core, alpha);
  }

  /** A telegraph that vanished on time has gone off; one that vanished early was cancelled and gets nothing. */
  private snaps(k: Kitbag, now: Watch): void {
    const old = this.before;
    for (let i = 0; i < old.n; i++) {
      let alive = false;
      for (let j = 0; j < now.n; j++) if (now.uid[j] === old.uid[i] && now.d[j * 7 + 5] >= old.d[i * 7 + 5]) { alive = true; break; }
      const q = i * 7;
      const d = old.d;
      if (alive || d[q + 5] < d[q + 6] - 0.12) continue;
      const kind = ZONE_KINDS[old.kind[i]];
      if (!isTelegraph(kind)) continue;
      const x = d[q]; const y = d[q + 1]; const r = d[q + 2]; const len = d[q + 3]; const angle = d[q + 4];
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const shape: DecalId = kind === 'w_line' ? Decal.TeleLine : kind === 'w_cone' ? Decal.TeleCone : kind === 'w_ring' ? Decal.TeleRing : Decal.TeleCircle;
      const soft = k.options.reduceFlashes;
      const snap = k.stamps.add(shape, kind === 'w_line' ? x + c * len * 0.5 : x, kind === 'w_line' ? y + s * len * 0.5 : y, soft ? 0.2 : 0.26, soft ? HOT : CREAM, HOT);
      snap.hostile = true; snap.angle = angle; snap.a0 = 1; snap.a1 = 1; snap.b0 = 0.3; snap.b1 = 0.02; snap.hold = 0.15; snap.ease = 1; snap.alpha = soft ? 0.6 : 0.95;
      if (kind === 'w_line') {
        snap.r0 = snap.r1 = len * 0.5; snap.hz = r;
        // Dust kicked up along the lane, only where the player can see it.
        const n = k.count(Math.min(10, len * 0.45));
        for (let j = 0; j < n; j++) {
          const at = rand() * len;
          const side = rand() < 0.5 ? -1 : 1;
          k.solids.add(1, x + c * at - s * r * side * 0.8, 0.15, y + s * at + c * r * side * 0.8, -s * side * 2.4, 1.2, c * side * 2.4, range(0.3, 0.5), range(0.4, 0.75), j % 2 ? DUST : DUST_DARK, 3, 0, rand());
        }
        k.bump(0.16);
      } else {
        snap.r0 = snap.r1 = r; snap.c = len;
        if (kind === 'w_ring') { k.puffs(9, x, y, (r + len) / 2, 1.2, 0.6, 0.45, DUST, DUST_DARK); k.bump(0.2); }
        else if (kind === 'w_cone') {
          for (let j = -2; j <= 2; j++) k.solids.add(1, x + Math.cos(angle + (j / 2.4) * len) * r * 0.85, 0.2, y + Math.sin(angle + (j / 2.4) * len) * r * 0.85, Math.cos(angle + j * 0.3) * 3, 1, Math.sin(angle + j * 0.3) * 3, 0.45, 0.75, j % 2 ? DUST : DUST_DARK, 3, 0, rand());
          k.bump(0.25);
        }
      }
    }
  }

  /** Spotters see through a jacket. Their light is only loud when it is on you. */
  private torches(k: Kitbag, w: World, alpha: number): void {
    const e = w.enemies;
    const h = w.hero;
    const cover = h.identity === 'cover';
    for (let i = 0; i < e.n; i++) {
      if (e.type[i] !== SPOTTER || e.dead[i] || e.age[i] < 0.45) continue;
      const x = lerp(e.px[i], e.x[i], alpha);
      const y = lerp(e.py[i], e.y[i], alpha);
      const dx = h.x - e.x[i];
      const dy = h.y - e.y[i];
      let off = (Math.atan2(dy, dx) - e.face[i]) % (Math.PI * 2);
      if (off > Math.PI) off -= Math.PI * 2;
      if (off < -Math.PI) off += Math.PI * 2;
      const sees = cover && dx * dx + dy * dy < TORCH.range * TORCH.range && Math.abs(off) < TORCH.arc && e.freezeT[i] <= 0 && e.stunT[i] <= 0;
      const layer = sees ? k.danger : k.ground;
      layer.push(Decal.Torch, x, y, TORCH.range, TORCH.range, e.face[i], sees ? 1 : 0, 0, TORCH.arc, sees ? HOT : TORCHLIGHT, CREAM, cover ? 1 : 0.42);
    }
  }

  private heroRings(k: Kitbag, w: World, alpha: number, dt: number): void {
    const h = w.hero;
    const x = lerp(h.px, h.x, alpha);
    const y = lerp(h.py, h.y, alpha);
    const cover = h.identity === 'cover';
    this.fieldTick = Math.max(0, this.fieldTick - dt * 4);
    this.suspicion += ((cover ? h.suspicion : 0) - this.suspicion) * Math.min(1, dt * 14);
    this.ringShown = clamp01(this.ringShown + (cover ? dt * 5 : -dt * 12));
    if (this.ringShown > 0 && cover) {
      const s = this.suspicion;
      const col = s < 0.55 ? TEAL : s < 0.8 ? YELLOW : HOT;
      const jitter = s > 0.8 ? 0.05 * Math.sin(k.now.value * 40) : 0;
      const layer = s >= 0.8 ? k.danger : k.ground;
      layer.push(Decal.Disc, x, y, 0.92, 0.92, 0, 0, 0, 0, INK, INK, 0.22 * this.ringShown);
      const r = 0.98 + jitter;
      layer.push(Decal.Progress, x, y, r, r, 0, Math.max(0.015, s), 0.13, 0, col, TRACK, this.ringShown);
      k.overlay.push(Decal.Progress, x, y, r, r, 0, Math.max(0.015, s), 0.13, 0, col, TRACK, (s >= 0.8 ? 0.85 : 0.65) * this.ringShown);
    }
    if (cover) return;
    for (let i = 0; i < w.powers.length; i++) {
      const p = w.powers[i];
      if (p.id !== 'forcefield') continue;
      const r = p.params.area * w.stats.area * (1 + this.fieldTick * 0.035);
      k.ground.push(Decal.Field, x, y, r * 1.22, r * 1.22, 0, r, (p.evolved ? 0.13 : 0.08) + this.fieldTick * 0.07, h.shield ? 1 : 0, FIELD.main, FIELD.accent, 0.95);
    }
  }
  reset(): void {
    this.before.n = 0;
  }
}
