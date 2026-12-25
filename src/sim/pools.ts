/** Structure-of-arrays pools. Fixed capacity, swap-remove, no allocation while playing. */

export const MAX_ENEMIES = 520;
export const MAX_SHOTS = 900;
export const MAX_ZONES = 200;
export const MAX_PICKUPS = 420;
/** Enemies a piercing shot remembers, so that it hits each of them once. */
export const HIT_MEMORY = 32;

const f32 = (n: number): Float32Array => new Float32Array(n);
const u8 = (n: number): Uint8Array => new Uint8Array(n);
const i32 = (n: number): Int32Array => new Int32Array(n);

export const enum EState { Walk, Windup, Act, Rest, Air, Flee }

export class EnemyPool {
  n = 0;
  readonly x = f32(MAX_ENEMIES); readonly y = f32(MAX_ENEMIES);
  /** Position one step ago, for render interpolation. */
  readonly px = f32(MAX_ENEMIES); readonly py = f32(MAX_ENEMIES);
  /** Shove velocity, decays on its own. */
  readonly kx = f32(MAX_ENEMIES); readonly ky = f32(MAX_ENEMIES);
  /** Height above ground (leaps). */
  readonly z = f32(MAX_ENEMIES);
  readonly hp = f32(MAX_ENEMIES); readonly maxHp = f32(MAX_ENEMIES);
  readonly dmg = f32(MAX_ENEMIES); readonly speed = f32(MAX_ENEMIES);
  readonly radius = f32(MAX_ENEMIES); readonly scale = f32(MAX_ENEMIES);
  /** Index into ENEMY_IDS. */
  readonly type = u8(MAX_ENEMIES);
  readonly elite = u8(MAX_ENEMIES);
  readonly uid = i32(MAX_ENEMIES);
  /** Facing angle, smoothed. */
  readonly face = f32(MAX_ENEMIES);
  /** Metres walked. Drives the walk cycle. */
  readonly walked = f32(MAX_ENEMIES);
  /** 1 when hit, falling. Below 0 it is resting and cannot flash again, so a figure under constant fire keeps its colours. */
  readonly flash = f32(MAX_ENEMIES);
  /** Seconds since it appeared. The entrance takes 0.45 s, during which it cannot act. */
  readonly age = f32(MAX_ENEMIES);
  readonly state = u8(MAX_ENEMIES);
  readonly timer = f32(MAX_ENEMIES);
  readonly tx = f32(MAX_ENEMIES); readonly ty = f32(MAX_ENEMIES);
  readonly slow = f32(MAX_ENEMIES); readonly slowT = f32(MAX_ENEMIES);
  readonly freezeT = f32(MAX_ENEMIES); readonly stunT = f32(MAX_ENEMIES);
  readonly burnT = f32(MAX_ENEMIES); readonly burnDps = f32(MAX_ENEMIES);
  readonly rally = f32(MAX_ENEMIES);
  readonly gossip = u8(MAX_ENEMIES);
  /** Already brushed past during this stretch in cover. */
  readonly passed = u8(MAX_ENEMIES);
  readonly thrown = f32(MAX_ENEMIES);
  readonly dead = u8(MAX_ENEMIES);
  private readonly all = [
    this.x, this.y, this.px, this.py, this.kx, this.ky, this.z, this.hp, this.maxHp, this.dmg, this.speed, this.radius,
    this.scale, this.type, this.elite, this.uid, this.face, this.walked, this.flash, this.age, this.state, this.timer,
    this.tx, this.ty, this.slow, this.slowT, this.freezeT, this.stunT, this.burnT, this.burnDps, this.rally, this.gossip, this.passed,
    this.thrown, this.dead,
  ];
  /** Returns the new index, or -1 when full. */
  add(): number {
    if (this.n >= MAX_ENEMIES) return -1;
    const i = this.n++;
    for (const a of this.all) a[i] = 0;
    return i;
  }
  remove(i: number): void {
    const l = --this.n;
    if (i !== l) for (const a of this.all) a[i] = a[l]!;
  }
}

export const enum ShotMode { Straight, Boomerang, Orbit, Lob, Homing, Bounce, Hook, Rise }

export class ShotPool {
  n = 0;
  readonly x = f32(MAX_SHOTS); readonly y = f32(MAX_SHOTS); readonly z = f32(MAX_SHOTS);
  readonly px = f32(MAX_SHOTS); readonly py = f32(MAX_SHOTS); readonly pz = f32(MAX_SHOTS);
  readonly vx = f32(MAX_SHOTS); readonly vy = f32(MAX_SHOTS);
  readonly rot = f32(MAX_SHOTS); readonly spin = f32(MAX_SHOTS);
  readonly radius = f32(MAX_SHOTS); readonly scale = f32(MAX_SHOTS);
  readonly dmg = f32(MAX_SHOTS); readonly knock = f32(MAX_SHOTS);
  readonly pierce = f32(MAX_SHOTS);
  /** Seconds alive, and total lifetime. */
  readonly t = f32(MAX_SHOTS); readonly life = f32(MAX_SHOTS);
  readonly a = f32(MAX_SHOTS); readonly b = f32(MAX_SHOTS); readonly c = f32(MAX_SHOTS);
  /** Index into SHOT_KINDS. */
  readonly kind = u8(MAX_SHOTS);
  /** Index into POWER_IDS, or 255. */
  readonly power = u8(MAX_SHOTS);
  readonly mode = u8(MAX_SHOTS);
  readonly hostile = u8(MAX_SHOTS);
  readonly evolved = u8(MAX_SHOTS);
  readonly ambush = u8(MAX_SHOTS);
  readonly dead = u8(MAX_SHOTS);
  readonly uid = i32(MAX_SHOTS);
  readonly memAt = u8(MAX_SHOTS);
  readonly mem = i32(MAX_SHOTS * HIT_MEMORY);
  private readonly all = [
    this.x, this.y, this.z, this.px, this.py, this.pz, this.vx, this.vy, this.rot, this.spin, this.radius, this.scale,
    this.dmg, this.knock, this.pierce, this.t, this.life, this.a, this.b, this.c, this.kind, this.power, this.mode, this.hostile,
    this.evolved, this.ambush, this.dead, this.uid, this.memAt,
  ];
  add(): number {
    if (this.n >= MAX_SHOTS) return -1;
    const i = this.n++;
    for (const a of this.all) a[i] = 0;
    this.mem.fill(0, i * HIT_MEMORY, (i + 1) * HIT_MEMORY);
    return i;
  }
  remove(i: number): void {
    const l = --this.n;
    if (i === l) return;
    for (const a of this.all) a[i] = a[l]!;
    this.mem.copyWithin(i * HIT_MEMORY, l * HIT_MEMORY, (l + 1) * HIT_MEMORY);
  }
  remembers(i: number, uid: number): boolean {
    const o = i * HIT_MEMORY;
    for (let k = 0; k < HIT_MEMORY; k++) if (this.mem[o + k] === uid) return true;
    return false;
  }
  remember(i: number, uid: number): void {
    this.mem[i * HIT_MEMORY + this.memAt[i]!] = uid;
    this.memAt[i] = (this.memAt[i]! + 1) % HIT_MEMORY;
  }
  forget(i: number): void {
    this.mem.fill(0, i * HIT_MEMORY, (i + 1) * HIT_MEMORY);
  }
}

export class ZonePool {
  n = 0;
  readonly x = f32(MAX_ZONES); readonly y = f32(MAX_ZONES);
  readonly r = f32(MAX_ZONES);
  /** Lines: length along `angle` from (x, y), with half-width `r`. Cones: half-angle in `len`, reach in `r`. Rings: inner radius in `len`. */
  readonly len = f32(MAX_ZONES); readonly angle = f32(MAX_ZONES);
  readonly t = f32(MAX_ZONES); readonly life = f32(MAX_ZONES); readonly tick = f32(MAX_ZONES);
  readonly dmg = f32(MAX_ZONES);
  readonly kind = u8(MAX_ZONES);
  readonly power = u8(MAX_ZONES);
  readonly evolved = u8(MAX_ZONES);
  readonly ambush = u8(MAX_ZONES);
  /** Objectives: 0 to 1. */
  readonly progress = f32(MAX_ZONES);
  readonly uid = i32(MAX_ZONES);
  readonly dead = u8(MAX_ZONES);
  private readonly all = [
    this.x, this.y, this.r, this.len, this.angle, this.t, this.life, this.tick, this.dmg, this.kind, this.power, this.evolved,
    this.ambush, this.progress, this.uid, this.dead,
  ];
  add(): number {
    if (this.n >= MAX_ZONES) return -1;
    const i = this.n++;
    for (const a of this.all) a[i] = 0;
    return i;
  }
  remove(i: number): void {
    const l = --this.n;
    if (i !== l) for (const a of this.all) a[i] = a[l]!;
  }
}

export class PickupPool {
  n = 0;
  readonly x = f32(MAX_PICKUPS); readonly y = f32(MAX_PICKUPS);
  readonly px = f32(MAX_PICKUPS); readonly py = f32(MAX_PICKUPS);
  readonly value = f32(MAX_PICKUPS); readonly t = f32(MAX_PICKUPS);
  readonly speed = f32(MAX_PICKUPS);
  /** Index into PICKUP_KINDS. */
  readonly kind = u8(MAX_PICKUPS);
  /** 1 while flying to the hero. */
  readonly pulled = u8(MAX_PICKUPS);
  readonly dead = u8(MAX_PICKUPS);
  private readonly all = [this.x, this.y, this.px, this.py, this.value, this.t, this.speed, this.kind, this.pulled, this.dead];
  add(): number {
    if (this.n >= MAX_PICKUPS) return -1;
    const i = this.n++;
    for (const a of this.all) a[i] = 0;
    return i;
  }
  remove(i: number): void {
    const l = --this.n;
    if (i !== l) for (const a of this.all) a[i] = a[l]!;
  }
}
