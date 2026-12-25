import { ENEMIES } from '../../sim/data/enemies';
import { PROPS } from '../../sim/data/stages';
import { ENEMY_IDS, type DamageSource, type EnemyId, type PowerId, type SimEvent } from '../../sim/types';
import type { World } from '../../sim/world';
import { Decal } from './decals';
import type { GroundView } from './ground';
import type { Kitbag } from './kitbag';
import { CREAM, DUST, DUST_DARK, GREY, HOT, HOT_DARK, INK, MINT, ORANGE, PAPER, POWER_INK, PROP_INK, rand, range, SMOKE, TEAL, tint, YELLOW, type PowerInk } from './palette';
import { Solid, Sprite, type SpriteId } from './particles';

type Ev<T extends SimEvent['t']> = Extract<SimEvent, { t: T }>;
const TAU = Math.PI * 2;
const P = POWER_INK;
const WARM: PowerInk = { main: ORANGE, accent: CREAM };

/** The little mark each power leaves on whatever it hits. */
const HIT_MARK: Readonly<Record<PowerId, SpriteId>> = {
  slipstream: Sprite.Star4, arcflash: Sprite.Bolt, heartbeat: Sprite.Heart, stopsign: Sprite.Star5, creepers: Sprite.Leaf, cartoss: Sprite.Star5,
  quiet: Sprite.Ring, substitute: Sprite.Star5, orbit: Sprite.Star4, claws: Sprite.Star4, heatvision: Sprite.Flame, coldsnap: Sprite.Flake,
  discs: Sprite.Star4, clothesline: Sprite.Star4, fallingstar: Sprite.Star5, forcefield: Sprite.Ring, sidekick: Sprite.Dot, longshadow: Sprite.Drop,
  haymaker: Sprite.Burst, junkyard: Sprite.Shard, extra: Sprite.Sheet, umbrella: Sprite.Drop,
};
const isPower = (s: DamageSource): s is PowerId => s in HIT_MARK;
const inkOf = (s: DamageSource): PowerInk => (isPower(s) ? P[s] : s === 'burn' ? P.heatvision : WARM);

/** Turns the simulation's one-frame facts into pictures. */
export class EventView {
  private hitBudget = 0;
  private numberBudget = 14;
  private critBudget = 7;
  private killBudget = 0;

  constructor(private readonly k: Kitbag, private readonly ground: GroundView) {}

  /** Refills the allowances that keep an ambush readable: full bursts are fine, a steady flood is not. */
  tick(dt: number): void {
    this.hitBudget = this.k.count(22);
    this.numberBudget = Math.min(14, this.numberBudget + dt * 40);
    this.critBudget = Math.min(7, this.critBudget + dt * 14);
    this.killBudget = this.k.count(14);
  }

  handle(e: SimEvent, w: World): void {
    switch (e.t) {
      case 'hit': return this.hit(e);
      case 'kill': return this.kill(e);
      case 'cast': return this.cast(e, w);
      case 'pulse': return this.pulse(e);
      case 'chain': return this.chain(e);
      case 'cone': return this.cone(e, w);
      case 'slash': return this.slash(e);
      case 'land': return this.land(e);
      case 'pickup': return this.pickup(e);
      case 'heroHurt': return this.hurt(e);
      case 'heal': return this.heal(e);
      case 'mask': return this.mask(e, w);
      case 'coverReady': return this.coverReady(w);
      case 'spotted': return this.spotted(e);
      case 'levelUp': return this.levelUp(w);
      case 'evolve': return this.evolve(e, w);
      case 'enemyShot': return this.muzzle(e);
      case 'blast': return this.blast(e.x, e.y, e.r);
      case 'propBreak': return this.propBreak(e);
      case 'bossIn': return this.bossIn(e);
      case 'bossDown': return this.bossDown(e);
      case 'bossMove': return this.bossMove(w);
      case 'call': return this.call(e);
      case 'wave': return this.wave(e, w);
      case 'revive': return this.revive(e, w);
      case 'end': return e.won ? this.confetti(w.hero.x, w.hero.y, 60, 0) : this.fallen(w);
    }
  }

  // ---- fights ----------------------------------------------------------------

  private mayCount(crit: boolean): boolean {
    if ((crit ? this.critBudget : this.numberBudget) < 1) return false;
    if (crit) this.critBudget--; else this.numberBudget--;
    return true;
  }
  private hit(e: Ev<'hit'>): void {
    const k = this.k;
    const h = ENEMIES[e.enemy].height;
    const small = e.source === 'burn' || e.source === 'reveal' && e.dmg < 6;
    if (k.options.damageNumbers && this.mayCount(e.crit)) k.numbers.hit(e.x + range(-0.15, 0.15) * (e.crit ? 3 : 1), h + 0.1 + (e.crit ? range(0, 0.6) : 0), e.y, e.dmg, e.crit, ENEMY_IDS.indexOf(e.enemy) * 40 + (small ? 1 : 0), small);
    if (small || this.hitBudget <= 0) return;
    this.hitBudget--;
    const ink = inkOf(e.source);
    const y = Math.min(1.6, h * 0.6);
    const mark = isPower(e.source) ? HIT_MARK[e.source] : Sprite.Star4;
    k.pop(mark, e.x + range(-0.25, 0.25), y + range(-0.1, 0.3), e.y + 0.2, e.crit ? 0.62 : 0.3, e.crit ? 0.2 : 0.15, e.source !== 'extra' && rand() < 0.5 ? ink.accent : ink.main, mark === Sprite.Heart || mark === Sprite.Flame ? 0 : rand() * TAU, 0.8);
    if (e.crit) k.pop(Sprite.Burst, e.x, y + 0.1, e.y + 0.1, 0.85, 0.12, YELLOW, rand() * TAU);
  }

  private kill(e: Ev<'kill'>): void {
    const k = this.k;
    const def = ENEMIES[e.enemy];
    if (def.boss) return; // bossDown has its own, much longer goodbye
    const heavy = def.heft > 0.5 || e.elite;
    const push = Math.min(1, e.force / 14);
    const life = (heavy ? 0.46 : 0.34) + push * 0.08;
    const dist = (0.9 + push * 3.4) * (heavy ? 0.6 : 1);
    k.bodies.throwBody(e.enemy, e.x, e.y, 0, e.angle, dist, (heavy ? 0.7 : 1.05) + push * 0.8, heavy ? 0.55 : 0.8 + Math.round(push) * 0.5, life, e.scale, range(-1, 1));
    if (this.killBudget <= 0) return;
    this.killBudget--;
    // The pop waits for the body to land.
    const ink = k.bodies.ink(e.enemy);
    const x = e.x + Math.cos(e.angle) * dist;
    const y = e.y + Math.sin(e.angle) * dist;
    const at = life * 0.93;
    const size = def.radius * e.scale;
    k.chips(heavy ? 9 : 5, x, 0.35, y, 3.4 + size * 1.5, 5, 0.17 + size * 0.16, 0.5, ink.a, ink.b, ink.spark, at);
    k.puffs(heavy ? 6 : 3, x, y, 0.15, 2.4 + size, 0.4 + size * 0.5, 0.34, DUST, DUST_DARK, at);
    k.pop(Sprite.Star4, x, 0.6, y, 0.45 + size * 0.5, 0.13, ink.spark, rand(), 0, at);
    if (e.elite || e.enemy === 'enforcer') {
      k.flash(x, y, 2.6, 11, CREAM, YELLOW, 0.14, at);
      k.stamps.hoop(x, y, 0.5, 3.4, 0.3, 0.4, YELLOW, at);
      k.bump(0.3);
    }
    if (e.enemy === 'balloon') k.streaks(8, x, 0.8, y, 0.3, 7, 0.09, 0.25, ink.b, CREAM, at * 0.4);
  }

  private chain(e: Ev<'chain'>): void {
    const k = this.k;
    const p = e.points;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const d = (i / 2) * 0.022;
      k.bolts.add(p[i], p[i + 1], p[i + 2], p[i + 3], d, e.evolved ? 0.24 : 0.19, e.evolved ? 0.62 : 0.5);
      k.pop(Sprite.Burst, p[i + 2], 0.95, p[i + 3], e.evolved ? 0.8 : 0.62, 0.15, P.arcflash.main, rand() * TAU, 0, d);
    }
  }

  private cone(e: Ev<'cone'>, w: World): void {
    const k = this.k;
    const hostile = e.style === 'punch' && Math.hypot(e.x - w.hero.x, e.y - w.hero.y) > 0.5;
    if (hostile) return; // the telegraph's own snap already says it
    const c = Math.cos(e.angle);
    const s = Math.sin(e.angle);
    if (e.style === 'sound') {
      const d = k.stamps.add(Decal.Sound, e.x, e.y, 0.5, P.quiet.main, P.quiet.accent);
      d.angle = e.angle; d.r0 = d.r1 = e.r; d.c = e.arc; d.a0 = 0.12; d.a1 = 1.1; d.hold = 0.9; d.height = 0.9;
    } else if (e.style === 'ice') {
      const d = k.stamps.add(Decal.Ice, e.x, e.y, 0.5, P.coldsnap.main, P.coldsnap.accent);
      d.angle = e.angle; d.r0 = d.r1 = e.r * 1.05; d.c = e.arc; d.hold = 0.6;
      const n = k.count(9);
      for (let i = 0; i < n; i++) {
        const a = e.angle + range(-e.arc, e.arc) * 0.85;
        const v = e.r * range(2.2, 4);
        k.solids.add(Solid.Spike, e.x + Math.cos(a) * 0.7, range(0.4, 1.1), e.y + Math.sin(a) * 0.7, Math.cos(a) * v, 1.2, Math.sin(a) * v, range(0.28, 0.42), range(0.2, 0.34), i % 2 ? P.coldsnap.main : P.coldsnap.accent, 3.2, 3, rand(), 0, 2.6, 1);
      }
    } else {
      const big = e.r > 5;
      const d = k.stamps.add(Decal.Punch, e.x, e.y, 0.32, P.haymaker.main, P.haymaker.accent);
      d.angle = e.angle; d.r0 = d.r1 = e.r * 1.05; d.c = e.arc; d.hold = 0.75;
      const fx = e.x + c * e.r * 0.8;
      const fy = e.y + s * e.r * 0.8;
      k.pop(Sprite.Burst, fx, 1, fy, big ? 2.6 : 1.5, 0.16, CREAM, rand() * TAU, 0, 0.05);
      k.puffs(big ? 10 : 5, fx, fy, 0.5, 4, big ? 1.1 : 0.7, 0.42, DUST, DUST_DARK, 0.05);
      k.bump(big ? 0.42 : 0.16);
    }
  }

  private slash(e: Ev<'slash'>): void {
    const k = this.k;
    if (e.style === 'claw') {
      const d = k.stamps.add(Decal.Claw, e.x, e.y, 0.2, P.claws.main, P.claws.accent);
      d.angle = e.angle; d.r0 = d.r1 = e.r * 1.5; d.height = 1.0; d.hold = 0.85;
    } else {
      const d = k.stamps.add(Decal.Slash, e.x, e.y, 0.2, P.substitute.main, P.substitute.accent);
      d.angle = e.angle; d.r0 = e.r * 0.8; d.r1 = e.r * 1.1; d.height = 0.9; d.hold = 0.7;
      k.pop(Sprite.Star5, e.x + Math.cos(e.angle) * e.r * 0.8, 1, e.y + Math.sin(e.angle) * e.r * 0.8, 0.45, 0.15, P.substitute.accent, rand());
    }
  }

  private land(e: Ev<'land'>): void {
    const k = this.k;
    const { x, y, r } = e;
    if (e.shot === 'star') {
      const ink = P.fallingstar;
      k.flash(x, y, r * 1.25, 5, CREAM, ink.main, 0.16);
      const d = k.stamps.add(Decal.Burst, x, y, 0.42, ink.main, ink.accent);
      d.r0 = r * 0.6; d.r1 = r * 1.15; d.a0 = d.a1 = 5; d.b0 = 0.1; d.b1 = 0.95; d.c = 0.16; d.hold = 0.8; d.angle = rand() * TAU;
      this.crack(x, y, r * 0.9, 0.9);
      k.toss(Sprite.Star5, 6, x, 0.4, y, 5, 6, 0.3, 0.45, ink.main, CREAM, 14);
      k.chips(4, x, 0.2, y, 4, 5, 0.22, 0.5, ink.accent, ink.main, CREAM);
      k.bump(0.1);
    } else if (e.shot === 'car') {
      const ink = P.cartoss;
      k.flash(x, y, r * 1.2, 11, CREAM, ink.main, 0.12);
      k.stamps.hoop(x, y, r * 0.4, r * 1.35, 0.42, 0.34, PAPER);
      this.crack(x, y, r * 1.1, 1.3);
      k.puffs(11, x, y, r * 0.35, r * 2.6, 0.75 + r * 0.14, 0.5, DUST, DUST_DARK);
      k.chips(12, x, 0.5, y, 6, 7.5, 0.3, 0.8, ink.main, ink.accent, CREAM);
      k.bump(0.26);
    } else {
      // Something big came down: a boss, an enforcer, a clamper.
      const big = r > 2.8;
      this.crack(x, y, r * 1.05, 1.4);
      k.stamps.hoop(x, y, r * 0.35, r * 1.2, big ? 0.5 : 0.28, 0.36, DUST);
      k.puffs(big ? 14 : 7, x, y, r * 0.55, r * 1.8, big ? 1.15 : 0.7, 0.5, DUST, DUST_DARK);
      k.chips(big ? 9 : 4, x, 0.2, y, 5, 6, 0.26, 0.6, SMOKE, DUST_DARK, DUST);
      k.bump(big ? 0.5 : 0.2);
    }
  }
  private crack(x: number, y: number, r: number, life: number): void {
    const d = this.k.stamps.add(Decal.Crack, x, y, life, INK, INK);
    d.r0 = r * 0.7; d.r1 = r; d.a0 = d.a1 = 8; d.b0 = 0.13; d.b1 = 0.1; d.alpha = 0.5; d.hold = 0.4; d.ease = 8; d.seed = rand() * 9;
  }

  /** Chunky toy smoke with a paper star in the middle. */
  private blast(x: number, y: number, r: number): void {
    const k = this.k;
    const big = r > 6;
    k.flash(x, y, r * 0.95, 11, CREAM, YELLOW, 0.13);
    const d = k.stamps.add(Decal.Burst, x, y, 0.26, ORANGE, YELLOW);
    d.r0 = r * 0.5; d.r1 = r * 1.02; d.a0 = d.a1 = 11; d.b0 = 0.15; d.b1 = 0.92; d.c = 0.12; d.hold = 0.85; d.t = k.options.reduceFlashes ? 0 : -0.05; d.seed = rand();
    const scorch = k.stamps.add(Decal.Disc, x, y, 1.1, INK, INK);
    scorch.r0 = scorch.r1 = r * 0.62; scorch.a1 = 0; scorch.alpha = 0.26; scorch.hold = 0.35;
    k.puffs(6 + Math.min(12, r * 2.4), x, y, r * 0.3, r * 2.3, 0.55 + Math.min(1.3, r * 0.24), 0.5, SMOKE, DUST);
    k.chips(4 + Math.min(8, r * 1.4), x, 0.4, y, 3 + r, 6, 0.24, 0.55, ORANGE, SMOKE, YELLOW);
    k.streaks(big ? 18 : 8, x, 0.6, y, r * 0.35, r * 3.6, 0.13, 0.22, CREAM, YELLOW);
    k.bump(big ? 0.75 : Math.min(0.4, 0.08 + r * 0.05));
  }

  private pulse(e: Ev<'pulse'>): void {
    const k = this.k;
    const { x, y, r } = e;
    switch (e.style) {
      case 'heart': {
        const ink = P.heartbeat;
        const d = k.stamps.add(Decal.Pulse, x, y, 0.42, ink.main, ink.accent);
        d.r0 = 0.5; d.r1 = r; d.ringWeight = 0.26; d.hold = 0.75; d.ease = 2.4; d.angle = rand() * TAU;
        k.pop(Sprite.Heart, x, 1.5, y, 0.8, 0.24, ink.main, 0, 0.8);
        break;
      }
      case 'reveal':
        k.stamps.hoop(x, y, r * 0.3, r, 0.22, 0.3, CREAM);
        break;
      case 'ice':
        k.stamps.hoop(x, y, 0.4, r, 0.35, 0.4, P.coldsnap.main);
        k.toss(Sprite.Flake, 8, x, 0.6, y, r * 1.6, 3, 0.3, 0.5, P.coldsnap.main, CREAM, 5);
        break;
      case 'vine':
        k.stamps.hoop(x, y, 0.4, r, 0.3, 0.4, P.creepers.main);
        k.toss(Sprite.Leaf, 8, x, 0.6, y, r * 1.6, 4, 0.3, 0.6, P.creepers.main, P.creepers.accent, 7);
        break;
      case 'gravity': {
        const ink = P.junkyard;
        // The ball snaps shut, then coughs scrap.
        const d = k.stamps.add(Decal.Burst, x, y, 0.3, ink.main, INK);
        d.r0 = r * 0.4; d.r1 = r; d.a0 = d.a1 = 7; d.b0 = 0.1; d.b1 = 0.9; d.c = 0.14; d.hold = 0.8;
        this.crack(x, y, r, 0.9);
        k.chips(13, x, 0.6, y, r * 1.9, 7, 0.38, 0.75, ink.main, ink.accent, SMOKE);
        k.puffs(6, x, y, 0.3, r * 1.4, 0.8, 0.42, DUST_DARK, SMOKE);
        k.bump(0.24);
        break;
      }
      case 'halt': {
        const ink = P.stopsign;
        const d = k.stamps.add(Decal.Burst, x, y, 0.4, ink.main, ink.accent);
        d.r0 = r * 0.4; d.r1 = r; d.a0 = d.a1 = 8; d.b0 = 0.6; d.b1 = 0.95; d.c = 0.1; d.hold = 0.8;
        break;
      }
      case 'levelup':
        k.stamps.hoop(x, y, 0.4, r, 0.3, 0.5, YELLOW);
        break;
      case 'generic': {
        const ink = P.forcefield;
        const d = k.stamps.add(Decal.Field, x, y, 0.32, ink.main, ink.accent);
        d.r0 = r * 0.35; d.r1 = r; d.ringWeight = 0.4; d.c = 1; d.hold = 0.7;
        k.toss(Sprite.Shard, 7, x, 1, y, r * 1.8, 3, 0.28, 0.4, ink.main, ink.accent, 8);
        break;
      }
    }
  }

  private cast(e: Ev<'cast'>, w: World): void {
    const k = this.k;
    const { x, y } = e;
    const c = Math.cos(e.angle);
    const s = Math.sin(e.angle);
    const ink = P[e.power];
    switch (e.power) {
      case 'slipstream':
        for (let i = 0; i < 3; i++) k.solids.add(Solid.Puff, x, 0.15, y, -c * range(1, 3) + range(-1, 1), 0.8, -s * range(1, 3) + range(-1, 1), 0.3, range(0.35, 0.55), i ? DUST : ink.accent, 3, 0, rand());
        break;
      case 'arcflash': k.pop(Sprite.Star4, x + c * 0.4, 1.1, y + s * 0.4, 0.9, 0.14, ink.main, rand()); break;
      case 'stopsign': k.pop(Sprite.Ring, x + c * 0.6, 1, y + s * 0.6, 0.6, 0.16, ink.accent); break;
      case 'creepers': k.toss(Sprite.Leaf, 4, x, 0.9, y, 2.5, 4, 0.26, 0.5, ink.main, ink.accent, 8); break;
      case 'cartoss': k.puffs(4, x, y, 0.4, 2.2, 0.5, 0.35, DUST, DUST_DARK); break;
      case 'substitute': {
        k.puffs(4, x, y, 1.1, 1, 0.5, 0.35, ink.main, PAPER);
        const d = k.stamps.add(Decal.Ring, x, y, 0.4, ink.accent, ink.accent);
        d.r0 = 0.6; d.r1 = 1.6; d.ringWeight = 0.1; d.c = 12;
        break;
      }
      case 'orbit': k.toss(Sprite.Star4, 5, x, 1.2, y, 3, 2.5, 0.3, 0.45, ink.main, ink.accent, 4); break;
      case 'heatvision': k.pop(Sprite.Star4, x + c * 0.35, 1.45, y + s * 0.35, 1.0, 0.2, ink.accent, 0, 0, 0, 6); break;
      case 'forcefield': this.ground.fieldTick = 1; break;
      case 'sidekick': if (e.ambush) k.pop(Sprite.Star4, x + c * 0.5, 1, y + s * 0.5, 0.5, 0.12, ink.main); break;
      case 'junkyard': k.pop(Sprite.Ring, x, 1.5, y, 0.6, 0.18, ink.accent); break;
      case 'extra': k.toss(Sprite.Sheet, 3, x + c * 0.4, 1, y + s * 0.4, 2.2, 3.5, 0.3, 0.6, ink.main, ink.main, 5, 0, 0.8); break;
      case 'umbrella': k.toss(Sprite.Drop, 5, x, 1.3, y, 3, 3.5, 0.2, 0.4, ink.main, P.coldsnap.main, 11); break;
      case 'fallingstar': k.pop(Sprite.Star5, x, 2.1, y, 0.4, 0.18, ink.main, rand(), 2); break;
      case 'clothesline': k.pop(Sprite.Star4, x, 1.1, y, 0.6, 0.12, ink.accent, rand()); break;
      case 'heartbeat': case 'quiet': case 'claws': case 'coldsnap': case 'discs': case 'longshadow': case 'haymaker': break;
    }
    if (e.ambush && w.ambushT > 0 && rand() < 0.4) k.streaks(2, x, 1, y, 0.5, 9, 0.1, 0.2, ink.main, ink.accent);
  }

  private muzzle(e: Ev<'enemyShot'>): void {
    this.k.popHot(Sprite.Burst, e.x, 1.1, e.y, 0.7, 0.14, HOT, rand() * TAU);
    this.k.popHot(Sprite.Star4, e.x, 1.1, e.y, 0.5, 0.12, CREAM, rand());
  }

  // ---- the hero --------------------------------------------------------------

  /** The signature moment. Everything else in the game is quieter than this so that it can be loud. */
  private mask(e: Ev<'mask'>, w: World): void {
    const k = this.k;
    const { x, y } = e;
    const main = tint(w.hero.def.color);
    const accent = tint(w.hero.def.accent);
    if (e.to === 'cover') {
      // Quiet. The costume's colour is wrung out into a twist of cloth and the street closes over it.
      const d = k.stamps.add(Decal.Swirl, x, y, 0.55, main, accent);
      d.r0 = d.r1 = 1.9; d.hold = 0.6; d.angle = rand() * TAU;
      const drained = k.stamps.add(Decal.Disc, x, y, 0.5, GREY, GREY);
      drained.r0 = 0.4; drained.r1 = 2.5; drained.a0 = 0.2; drained.a1 = 1; drained.alpha = 0.5; drained.hold = 0.3;
      k.stamps.hoop(x, y, 0.6, 3.1, 0.1, 0.8, PAPER, 0.06).alpha = 0.7;
      const n = k.count(10);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        // Scraps of cape circling in and down.
        k.sprites.add(Sprite.Cloth, x + Math.cos(a) * 1.1, range(0.6, 1.9), y + Math.sin(a) * 1.1, -Math.cos(a) * 1.7 - Math.sin(a) * 3.2, range(0.4, 1.4), -Math.sin(a) * 1.7 + Math.cos(a) * 3.2, range(0.4, 0.62), range(0.3, 0.46), i % 3 === 0 ? accent : i % 3 === 1 ? main : GREY, 2.6, 2, a, 5);
      }
      k.puffs(6, x, y, 0.3, 1.5, 0.6, 0.5, PAPER, GREY);
      return;
    }
    if (e.blown) return this.blown(x, y);

    const power = Math.min(1, e.banked / 18);
    const R = e.r * (1 + power * 0.25);
    const soft = k.options.reduceFlashes;
    // 1. Two frames of cream cut-out star, straight on.
    if (!soft) {
      const f = k.stamps.add(Decal.Burst, x, y, 0.1, CREAM, main);
      f.r0 = R * 0.95; f.r1 = R * 1.25; f.a0 = f.a1 = 16; f.b1 = 0; f.c = 0.8; f.hold = 1; f.seed = rand();
      k.pop(Sprite.Burst, x, 1.1, y, 2.2 + power * 1.3, 0.13, CREAM, rand());
    }
    // 2. The costume's colours tear open from the middle.
    const b = k.stamps.add(Decal.Burst, x, y, 0.36, main, accent);
    b.t = soft ? 0 : -0.06; b.r0 = R * 0.85; b.r1 = R * 1.35; b.a0 = b.a1 = 16; b.b0 = 0.12; b.b1 = 0.97; b.c = 0.07; b.hold = 0.95; b.seed = rand(); b.ease = 2.2;
    // 3. The shock itself, hard-edged, then its echo.
    k.stamps.hoop(x, y, R * 0.25, R * 1.5, 0.75 + power * 0.5, 0.42, CREAM, 0.03).hold = 0.9;
    k.stamps.hoop(x, y, R * 0.2, R * 1.32, 0.5 + power * 0.35, 0.48, main, 0.08).hold = 0.9;
    k.stamps.hoop(x, y, R * 0.1, R * 2.1, 0.16, 0.6, accent, 0.12);
    if (power > 0.5) k.stamps.hoop(x, y, R * 0.3, R * 2.8, 0.22, 0.7, PAPER, 0.18);
    this.crack(x, y, R * 0.8, 1.6);
    // 4. Streaks, dust thrown out in a wall, colour raining down.
    k.streaks(20 + power * 24, x, 0.9, y, 0.8, 15 + R * 3.2, 0.17 + power * 0.06, 0.34, CREAM, main, 0.02);
    k.streaks(10 + power * 12, x, 0.5, y, R * 0.5, 10 + R * 2, 0.13, 0.4, accent, main, 0.1);
    k.puffs(14 + power * 14, x, y, R * 0.42, 5.5 + R * 1.5, 0.85 + power * 0.45, 0.62, DUST, PAPER, 0.04);
    k.toss(Sprite.Sheet, 10 + power * 12, x, 1.1, y, 5 + R, 8.5, 0.24, 0.9, main, accent, 9, 0.05, 0.7);
    k.bump(0.45 + power * 0.55);
  }

  /** Not a flourish: a mistake. Lopsided, stuttering, and in the wrong colour. */
  private blown(x: number, y: number): void {
    const k = this.k;
    for (let i = 0; i < 3; i++) {
      // Three frames of a bad drawing, each cut off dead.
      const d = k.stamps.add(Decal.Burst, x + range(-0.35, 0.35), y + range(-0.35, 0.35), 0.085, i === 1 ? CREAM : HOT, i === 1 ? HOT : HOT_DARK);
      d.hostile = true; d.t = -i * 0.085; d.r0 = d.r1 = 2.9 - i * 0.45; d.a0 = d.a1 = 7 + i * 2; d.b0 = i * 0.22; d.b1 = i * 0.22; d.c = 0.13; d.hold = 1; d.seed = rand() * 9; d.angle = rand() * TAU; d.height = 1.9;
      if (k.options.reduceFlashes && i === 1) d.on = false;
    }
    const last = k.stamps.add(Decal.Ring, x, y, 0.5, HOT, HOT);
    last.hostile = true; last.t = -0.2; last.r0 = 2.1; last.r1 = 1.3; last.ringWeight = 0.16; last.c = 9; last.hold = 0.5; last.height = 1.2;
    k.toss(Sprite.Shard, 14, x, 1.2, y, 7, 5, 0.42, 0.45, HOT, HOT_DARK, 15);
    k.streaks(9, x, 1, y, 0.5, 11, 0.13, 0.2, HOT, CREAM, 0, true);
    k.popHot(Sprite.Bang, x, 2.9, y, 0.85, 0.8, HOT, 0.12, 0.6);
    k.puffs(5, x, y, 0.4, 3, 0.7, 0.4, SMOKE, HOT_DARK);
    k.bump(0.5);
  }

  private hurt(e: Ev<'heroHurt'>): void {
    const k = this.k;
    k.popHot(Sprite.Burst, e.x, 1.1, e.y, 0.64, 0.14, HOT, rand() * TAU);
    k.popHot(Sprite.Star4, e.x, 1.1, e.y, 0.36, 0.11, CREAM, rand());
    k.streaks(6, e.x, 1, e.y, 0.4, 8, 0.1, 0.22, HOT, CREAM, 0, true);
    k.bump(Math.min(0.55, 0.24 + e.dmg * 0.01));
  }
  private heal(e: Ev<'heal'>): void {
    const k = this.k;
    if (k.options.damageNumbers) k.numbers.heal(e.x, e.y, e.amount);
    const n = Math.min(7, 2 + e.amount * 0.2);
    for (let i = 0; i < n; i++) k.pop(Sprite.Plus, e.x + range(-0.6, 0.6), range(0.5, 1.4), e.y + range(-0.3, 0.4), range(0.2, 0.36), range(0.45, 0.7), i % 2 ? MINT : TEAL, 0, range(1.6, 3), i * 0.04);
    k.stamps.hoop(e.x, e.y, 0.4, 1.5, 0.14, 0.4, MINT);
  }
  private coverReady(w: World): void {
    const { x, y } = w.hero;
    this.k.stamps.hoop(x, y, 1.5, 0.6, 0.09, 0.35, TEAL).ease = 2;
    this.k.pop(Sprite.Star4, x + 0.25, 1.75, y, 0.55, 0.3, MINT, 0, 0, 0.1, 4);
  }
  private spotted(e: Ev<'spotted'>): void {
    this.k.popHot(Sprite.Bang, e.x, 2.8, e.y, 0.8, 0.75, HOT, 0, 0.8);
  }
  private pickup(e: Ev<'pickup'>): void {
    const k = this.k;
    const x = e.x;
    const y = e.y;
    switch (e.kind) {
      case 'xp1': k.pop(Sprite.Star4, x, 1, y, 0.34, 0.16, MINT, rand()); break;
      case 'xp2': k.pop(Sprite.Star4, x, 1, y, 0.5, 0.18, P.sidekick.main, rand()); k.pop(Sprite.Ring, x, 1, y, 0.5, 0.18, CREAM); break;
      case 'xp3':
        k.pop(Sprite.Burst, x, 1, y, 0.8, 0.18, tint('#c9b2ff'), rand());
        k.toss(Sprite.Star4, 5, x, 1, y, 3, 4, 0.26, 0.4, CREAM, tint('#c9b2ff'), 8);
        break;
      case 'coin': k.pop(Sprite.Star4, x, 1.1, y, 0.45, 0.18, YELLOW, rand(), 1.5); break;
      case 'cash': k.toss(Sprite.Sheet, 7, x, 1, y, 3, 5, 0.26, 0.7, tint('#8fd08a'), YELLOW, 7, 0, 0.8); break;
      case 'food': k.pop(Sprite.Star5, x, 1.2, y, 0.6, 0.2, MINT, 0.2); break;
      case 'magnet': k.stamps.hoop(x, y, 13, 0.5, 0.35, 0.45, tint('#a8d0ff')).ease = 1.6; break;
      case 'coffee': k.stamps.hoop(x, y, 0.5, 2.6, 0.3, 0.4, YELLOW); k.streaks(8, x, 1, y, 0.5, 9, 0.1, 0.25, YELLOW, CREAM); break;
      case 'chest':
        k.flash(x, y, 2.4, 11, CREAM, YELLOW, 0.14);
        k.stamps.hoop(x, y, 0.5, 3.2, 0.35, 0.45, YELLOW);
        k.toss(Sprite.Star5, 9, x, 1, y, 4, 7, 0.34, 0.7, YELLOW, CREAM, 11);
        k.chips(5, x, 0.5, y, 4, 6, 0.26, 0.6, tint('#c78a4e'), tint('#dba463'), YELLOW);
        break;
    }
  }
  private levelUp(w: World): void {
    const k = this.k;
    const { x, y } = w.hero;
    k.stamps.hoop(x, y, 0.4, 3.2, 0.32, 0.5, YELLOW);
    k.stamps.hoop(x, y, 0.3, 2.3, 0.14, 0.5, CREAM, 0.08);
    const n = k.count(9);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      k.sprites.add(Sprite.Arrow, x + Math.cos(a) * 0.9, 0.3, y + Math.sin(a) * 0.9, 0, range(4, 6), 0, range(0.45, 0.65), 0.26, i % 2 ? YELLOW : CREAM, 2.4, 0, Math.PI / 2);
    }
  }
  private evolve(e: Ev<'evolve'>, w: World): void {
    const k = this.k;
    const { x, y } = w.hero;
    const ink = P[e.power];
    k.flash(x, y, 4, 16, CREAM, ink.main, 0.16);
    for (let i = 0; i < 3; i++) k.stamps.hoop(x, y, 0.4, 3 + i * 1.6, 0.5 - i * 0.12, 0.7, i === 1 ? ink.accent : ink.main, i * 0.12);
    k.streaks(22, x, 1, y, 0.6, 14, 0.15, 0.4, ink.main, ink.accent, 0.05);
    const n = k.count(18);
    for (let i = 0; i < n; i++) {
      const a = i * 0.7;
      k.sprites.add(isPower(e.power) ? HIT_MARK[e.power] : Sprite.Star5, x + Math.cos(a), 0.2, y + Math.sin(a), -Math.sin(a) * 2, range(5, 9), Math.cos(a) * 2, range(0.6, 0.9), range(0.32, 0.5), i % 2 ? ink.main : ink.accent, 2, 3, rand(), 4, 1, 0, i * 0.018);
    }
    k.bump(0.35);
  }
  private revive(e: Ev<'revive'>, w: World): void {
    const k = this.k;
    const main = tint(w.hero.def.color);
    k.flash(e.x, e.y, 6, 16, CREAM, YELLOW, 0.2);
    for (let i = 0; i < 4; i++) k.stamps.hoop(e.x, e.y, 0.3, 4 + i * 2.2, 0.7 - i * 0.12, 0.9, i % 2 ? main : CREAM, i * 0.1);
    k.streaks(34, e.x, 1, e.y, 0.6, 20, 0.2, 0.5, CREAM, main);
    k.puffs(20, e.x, e.y, 1.2, 8, 1.1, 0.8, PAPER, DUST);
    k.toss(Sprite.Heart, 10, e.x, 1, e.y, 4, 8, 0.4, 0.9, MINT, CREAM, 8);
    k.bump(0.8);
  }
  private fallen(w: World): void {
    const k = this.k;
    const { x, y } = w.hero;
    const main = tint(w.hero.def.color);
    k.puffs(9, x, y, 0.5, 2, 0.8, 0.9, GREY, SMOKE);
    k.toss(Sprite.Cloth, 12, x, 1.3, y, 2.2, 4, 0.4, 1.3, main, GREY, 4);
    k.stamps.hoop(x, y, 0.5, 4, 0.12, 1.1, GREY);
  }

  // ---- the night ---------------------------------------------------------------

  private propBreak(e: Ev<'propBreak'>): void {
    const k = this.k;
    const [a, b] = PROP_INK[e.prop];
    const s = PROPS[e.prop];
    const size = Math.min(2.4, (s.w + s.d) / 2);
    k.chips(7 + size * 4, e.x, Math.min(1.2, s.h * 0.5), e.y, 3 + size * 1.4, 6.5, 0.22 + size * 0.09, 0.85, a, b, CREAM);
    k.puffs(4 + size * 2, e.x, e.y, size * 0.35, 2.4, 0.5 + size * 0.2, 0.42, DUST, DUST_DARK);
    k.bump(0.08 + size * 0.05);
  }

  /** Slow and layered: the ground knows before you do. */
  private bossIn(e: Ev<'bossIn'>): void {
    const k = this.k;
    const { x, y } = e;
    const r = ENEMIES[e.enemy].radius;
    const ink = k.bodies.ink(e.enemy);
    const shade = k.stamps.add(Decal.Disc, x, y, 1.7, INK, INK);
    shade.r0 = 0.3; shade.r1 = r * 3.2; shade.a1 = 0; shade.alpha = 0.5; shade.hold = 0.6; shade.ease = 2;
    for (let i = 0; i < 4; i++) {
      const h = k.stamps.hoop(x, y, r, r + 4 + i * 3.2, 0.7 - i * 0.1, 1.3, i % 2 ? ink.b : HOT, i * 0.24);
      h.hostile = i % 2 === 0; h.ease = 2.2;
      k.puffs(12, x, y, r + i * 0.7, 5 + i * 1.5, 1.2, 0.9, DUST_DARK, SMOKE, i * 0.24);
    }
    this.crack(x, y, r * 3.4, 3.2);
    k.chips(18, x, 0.3, y, 8, 11, 0.42, 1.2, SMOKE, DUST_DARK, ink.spark, 0.08);
    const c = k.stamps.add(Decal.Chevrons, x, y, 1.4, HOT, HOT);
    c.hostile = true; c.r0 = c.r1 = r * 4; c.a0 = 0; c.a1 = 1.2; c.hold = 0.6; c.alpha = 0.9;
    k.bump(0.85);
  }
  private bossDown(e: Ev<'bossDown'>): void {
    const k = this.k;
    const { x, y } = e;
    const def = ENEMIES[e.enemy];
    const r = def.radius;
    const ink = k.bodies.ink(e.enemy);
    // It rocks backwards while small stars go off all over it, then comes down once, properly.
    const fall = e.final ? 1.5 : 1.0;
    k.bodies.throwBody(e.enemy, x, y, 0, rand() * TAU, 1.6, e.final ? 2.8 : 2, 0.32, fall, 1, 0.4);
    const bangs = e.final ? 12 : 7;
    for (let i = 0; i < bangs; i++) {
      const t = (i / bangs) * fall * 0.9;
      const px = x + range(-1, 1) * r * 1.2;
      const py = y + range(-0.6, 1) * r;
      const h = range(0.6, def.height * 0.9);
      k.pop(Sprite.Burst, px, h, py, range(1.1, 1.9), 0.2, i % 2 ? CREAM : ink.spark, rand() * TAU, 0, t);
      k.solids.add(Solid.Puff, px, h * 0.6, py, range(-2, 2), 2, range(-2, 2), 0.5, range(0.9, 1.5), i % 2 ? SMOKE : DUST, 2, 0, rand(), 1, 1, 0, t + 0.05);
      k.stamps.hoop(x, y, 0.6, 2 + i * 0.35, 0.16, 0.4, i % 2 ? PAPER : ink.b, t);
    }
    k.flash(x, y, e.final ? 11 : 7.5, 16, CREAM, YELLOW, 0.2, fall);
    for (let i = 0; i < 4; i++) k.stamps.hoop(x, y, r * 0.5, 6 + i * 3.5 + (e.final ? 5 : 0), 1.2 - i * 0.22, 1.1, i % 2 ? ink.b : CREAM, fall + i * 0.13);
    k.streaks(e.final ? 56 : 36, x, 1, y, r, 22, 0.26, 0.6, CREAM, YELLOW, fall);
    k.puffs(e.final ? 34 : 22, x, y, r, 9, 1.7, 1.0, DUST, PAPER, fall);
    k.chips(e.final ? 40 : 24, x, 1.2, y, 9, 13, 0.5, 1.5, ink.a, ink.b, ink.spark, fall);
    this.crack(x, y, r * 4, 4);
    this.confetti(x, y, e.final ? 60 : 24, fall + 0.1);
    k.bump(e.final ? 1 : 0.8);
  }
  private bossMove(w: World): void {
    for (let i = 0; i < w.bosses.length; i++) {
      const uid = w.bosses[i].uid;
      for (let j = 0; j < w.enemies.n; j++) {
        if (w.enemies.uid[j] !== uid) continue;
        const r = w.enemies.radius[j];
        const h = this.k.stamps.hoop(w.enemies.x[j], w.enemies.y[j], r * 2.6, r * 1.15, 0.12, 0.3, HOT);
        h.hostile = true; h.ease = 2;
      }
    }
  }
  private confetti(x: number, y: number, n: number, delay: number): void {
    const k = this.k;
    k.toss(Sprite.Sheet, n * 0.6, x, 1.5, y, 9, 13, 0.32, 1.7, PAPER, YELLOW, 7, delay, 0.75);
    k.toss(Sprite.Petal, n * 0.4, x, 1.5, y, 9, 12, 0.24, 1.6, TEAL, ORANGE, 7, delay, 0.8);
  }

  private call(e: Ev<'call'>): void {
    const k = this.k;
    const good = e.phase !== 'lost';
    for (let i = 0; i < 3; i++) k.stamps.hoop(e.x, e.y, 0.5, 3.5 + i * 2, 0.24, 1, good ? (i % 2 ? CREAM : YELLOW) : GREY, i * 0.22);
    if (e.phase === 'won') { this.confetti(e.x, e.y, 30, 0); k.bump(0.12); }
    if (e.phase === 'lost') k.puffs(8, e.x, e.y, 0.6, 2.5, 0.9, 0.7, GREY, SMOKE);
  }

  /** Points at where the trouble is coming from. */
  private wave(e: Ev<'wave'>, w: World): void {
    const k = this.k;
    const { x, y } = w.hero;
    if (e.kind === 'ring') {
      for (let i = 0; i < 3; i++) {
        const d = k.stamps.add(Decal.Chevrons, x, y, 0.8, HOT, HOT);
        d.hostile = true; d.r0 = d.r1 = 9.5; d.a0 = 1; d.a1 = 0.35; d.t = -i * 0.35; d.hold = 0.5; d.alpha = 0.75; d.angle = i * 0.13;
      }
    } else if (e.kind === 'swarm') {
      const a = w.director.swarmAngle;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // Three rows of arrows walking in from the side the rush will use.
      for (let row = 0; row < 3; row++) for (let i = -2; i <= 2; i++) {
        const px = x + c * (10 - row * 1.5) - s * i * 1.7;
        const py = y + s * (6.6 - row * 1.3) + c * i * 1.7;
        const turn = Math.atan2(s * 0.74, -c);
        for (let beat = 0; beat < 2; beat++) k.popHot(Sprite.Arrow, px, 0.8, py, 0.5, 0.4, i % 2 ? CREAM : HOT, turn, 0, row * 0.12 + beat * 0.5);
      }
    } else if (e.kind === 'elite') {
      k.stamps.hoop(x, y, 7.5, 1.2, 0.14, 0.7, YELLOW).ease = 1.6;
    } else {
      for (let i = 0; i < 3; i++) k.stamps.hoop(x, y, 1, 14, 0.5, 1.5, i % 2 ? PAPER : YELLOW, i * 0.3).ease = 1.8;
      k.bump(0.3);
    }
  }
  /** Enemy ids whose bodies are worth preparing before they are needed. */
  warm(ids: readonly EnemyId[]): void {
    for (const id of ids) this.k.bodies.ink(id);
  }
}
