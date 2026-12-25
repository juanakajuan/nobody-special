import { CALLS } from './data/calls';
import { ENEMIES } from './data/enemies';
import type { FavourId } from './data/favours';
import { GEAR } from './data/gear';
import { HEROES, type HeroDef } from './data/heroes';
import { paramsAt, POWERS, POWER_MAX, type PowerParams } from './data/powers';
import { rankMods, type RankMods } from './data/ranks';
import { CELL, PROPS, propsInCell, STAGES, type PropPlacement, type StageDef } from './data/stages';
import { EnemyPool, EState, MAX_ENEMIES, PickupPool, ShotPool, ZonePool } from './pools';
import { Rng } from './rng';
import { updateBosses, type BossBrain } from './bosses';
import { updateCalls, type CallState } from './calls';
import { offerFavours, openChest, canDraft, rollDraft, type ChestResult, type DraftCard } from './draft';
import { updateDirector } from './director';
import { updateEnemies } from './enemies';
import { castPower, updatePowers, updateShots, updateZones } from './powers';
import {
  ENEMY_IDS, PICKUP_KINDS, POWER_IDS, STAT_IDS, ZONE_KINDS,
  type DamageSource, type EnemyId, type GearId, type HeroId, type Identity, type PickupKind, type PowerId, type PropId,
  type SimEvent, type StageId, type StatMods, type Stats, type ZoneKind,
} from './types';

export const STEP = 1 / 60;
/** Seconds a puddle left by a boss lasts once it has landed. */
export const PUDDLE_LIFE = 4.5;
/** The night runs 9 pm to 6 am. One in-game hour is 100 seconds. */
export const NIGHT = 900;
export const HOUR = 100;
export const POWER_SLOTS = 6;
export const GEAR_SLOTS = 6;
/** Enemies appear on an ellipse of this size around the hero. The camera must never show more than this. */
export const SPAWN_RX = 20;
export const SPAWN_RY = 15;

export interface RunConfig {
  readonly hero: HeroId;
  readonly stage: StageId;
  readonly seed: number;
  readonly rank: number;
  /** Permanent upgrades, already summed. */
  readonly meta: StatMods;
  readonly powers: readonly PowerId[];
  readonly gear: readonly GearId[];
  readonly daily: boolean;
  /** The date a daily shift belongs to, however late it ends. */
  readonly day?: string;
  /** Share of incoming damage taken, from the comfort settings. */
  readonly assist?: number;
}

export interface Input {
  /** Movement, length 0 to 1. */
  mx: number;
  my: number;
  /** True on the step the mask button was pressed. */
  mask: boolean;
}

export interface OwnedPower {
  readonly id: PowerId;
  level: number;
  evolved: boolean;
  params: PowerParams;
  /** Seconds until the next cast. */
  timer: number;
  /** Shots stored in cover. */
  bank: number;
  casts: number;
  /** Damage dealt this run. */
  dealt: number;
  /** General per-power counter (orbit angle, trail distance and so on). */
  a: number;
}
export interface OwnedGear { readonly id: GearId; level: number }

export type AllyKind = 'substitute' | 'drone' | 'bodyguard' | 'decoy' | 'understudy' | 'civilian' | 'van' | 'taxi' | 'treecat';
export interface Ally {
  readonly uid: number;
  readonly kind: AllyKind;
  x: number; y: number; px: number; py: number;
  z: number;
  face: number;
  walked: number;
  t: number;
  /** Infinity for permanent ones. */
  life: number;
  hp: number; maxHp: number;
  timer: number;
  /** Seconds since its last attack, for animation. */
  sinceAttack: number;
  vx: number; vy: number;
  dmg: number; area: number; knock: number;
  safe: boolean;
}
export interface Beam { x: number; y: number; angle: number; len: number; width: number; t: number; life: number; evolved: boolean; tick: number; dmg: number; spin: number; ambush: boolean }

export type Phase = 'play' | 'draft' | 'favour' | 'chest' | 'won' | 'lost';

export interface Hero {
  readonly def: HeroDef;
  x: number; y: number; px: number; py: number;
  vx: number; vy: number;
  face: number;
  /** Direction of the last real movement. Aimed powers use it. */
  aim: number;
  walked: number;
  hp: number;
  level: number; xp: number; xpNext: number;
  identity: Identity;
  /** 0 to 1. At 1 your cover is blown. */
  suspicion: number;
  /** Seconds in the current cover. */
  coverT: number;
  /** Seconds until cover is available again. 0 means ready. */
  coverCd: number; coverCdMax: number;
  invuln: number;
  hurtFlash: number;
  /** Stagger after a blown cover. */
  stagger: number;
  /** Seconds since the last mask change, for animation. */
  sinceMask: number;
  /** A spotter can currently see you. */
  watched: boolean;
  shield: boolean; shieldT: number;
}

export interface RunStats {
  kills: number; bossKills: number; eliteKills: number;
  wages: number;
  damage: number; taken: number; healed: number;
  /** When the first hit landed. Infinity until then. */
  firstHurt: number;
  ambushes: number; bestAmbush: number; blown: number; ambushKills: number;
  callsWon: number; callsLost: number;
  evolutions: number; chests: number; favours: number;
  propsBroken: number; coverTime: number;
  bestStreak: number;
  byEnemy: Partial<Record<EnemyId, number>>;
  usedRevive: number;
}

export interface LiveProp extends PropPlacement { hp: number; hw: number; hh: number; shake: number }

interface Queued { power: OwnedPower; at: number; ambush: boolean }

const GRID = 64;
const GRID_CELL = 1.6;

export class World {
  readonly rng: Rng;
  readonly draftRng: Rng;
  readonly stage: StageDef;
  readonly rank: RankMods;
  readonly hero: Hero;
  readonly enemies = new EnemyPool();
  readonly shots = new ShotPool();
  readonly zones = new ZonePool();
  readonly pickups = new PickupPool();
  readonly allies: Ally[] = [];
  readonly beams: Beam[] = [];
  readonly bosses: BossBrain[] = [];
  readonly events: SimEvent[] = [];
  readonly powers: OwnedPower[] = [];
  readonly gear: OwnedGear[] = [];
  readonly favours: FavourId[] = [];
  readonly banished = new Set<string>();
  stats!: Stats;
  /** Seconds of play. The clock stops at NIGHT until the finale falls. */
  time = 0;
  clock = 0;
  phase: Phase = 'play';
  endless = false;
  act = 0;
  pendingLevels = 0;
  /** Share of incoming damage taken. May change mid-night. */
  assist: number;
  /** What the player's screen shows, in metres from the hero. Nobody should appear inside it. Zero without a screen. */
  sight = { x: 0, up: 0, down: 0 };
  pendingFavours = 0;
  pendingChests = 0;
  draft: DraftCard[] = [];
  favourOffer: FavourId[] = [];
  chest: ChestResult | null = null;
  rerolls = 0; banishes = 0; skips = 0; revives = 0;
  call: CallState | null = null;
  nextCall = 75;
  /** Where the crowd thinks you are while you are in cover. */
  readonly lastSeen = { x: 0, y: 0 };
  readonly tally: RunStats = {
    kills: 0, bossKills: 0, eliteKills: 0, wages: 0, damage: 0, taken: 0, firstHurt: Infinity, healed: 0, ambushes: 0, bestAmbush: 0, blown: 0,
    ambushKills: 0, callsWon: 0, callsLost: 0, evolutions: 0, chests: 0, favours: 0, propsBroken: 0, coverTime: 0, bestStreak: 0,
    byEnemy: {}, usedRevive: 0,
  };
  /** Spawner scratch state. */
  readonly director = { opened: false, acc: 0, nextEnforcer: 135, nextSwarm: 95, swarmLeft: 0, swarmAngle: 0, swarmType: 'bailiff' as EnemyId, bossesSent: 0, finaleSent: false, nextBoss: Infinity, extraBosses: 0 };
  readonly queue: Queued[] = [];
  readonly blasts: { x: number; y: number; r: number; dmg: number; src: DamageSource; delay: number; knock: number; freeze: number; ambush: boolean }[] = [];
  whisper = 0;
  ambushT = 0;
  /** Enemies within 5 m, counted once a step for Crowd Surf. */
  private crowdNear = 0;
  /** The tally at the moment the villain fell. A double shift afterwards cannot take that back. */
  atWin: Readonly<RunStats> | null = null;
  ambushDealt = 0;
  insuranceT = 0;
  potluckT = 0;
  killsSinceMask = 0;
  xpStreak = 0; xpStreakT = 0;
  taxiT = 6;
  seedT = 0;
  private uids = 1;
  private readonly props = new Map<string, LiveProp[]>();
  private readonly broken = new Set<string>();
  /** Bumped whenever the set of nearby props changes, so the renderer knows to rebuild. */
  propsVersion = 0;
  private propCx = 1e9;
  private propCy = 1e9;
  private readonly head = new Int32Array(GRID * GRID).fill(-1);
  private readonly nextIn = new Int32Array(600);
  private readonly bufs = Array.from({ length: 12 }, () => new Int32Array(600));
  private bufAt = 0;

  constructor(readonly cfg: RunConfig) {
    this.assist = cfg.assist ?? 1;
    this.rng = new Rng(cfg.seed);
    this.draftRng = new Rng(cfg.seed ^ 0x5bd1e995);
    this.stage = STAGES[cfg.stage];
    this.rank = rankMods(cfg.rank);
    const def = HEROES[cfg.hero];
    this.hero = {
      def, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, face: Math.PI / 2, aim: 0, walked: 0, hp: 1, level: 1, xp: 0, xpNext: xpFor(1),
      identity: 'masked', suspicion: 0, coverT: 0, coverCd: 3, coverCdMax: 3, invuln: 1.5, hurtFlash: 0, stagger: 0, sinceMask: 9,
      watched: false, shield: false, shieldT: 0,
    };
    this.recompute();
    this.hero.hp = this.stats.maxHp;
    this.rerolls = Math.round(this.stats.rerolls);
    this.banishes = Math.round(this.stats.banishes);
    this.skips = Math.round(this.stats.skips);
    this.revives = Math.round(this.stats.revives);
    this.addPower(def.start);
    this.streamProps();
  }

  uid(): number {
    return this.uids++;
  }
  emit(e: SimEvent): void {
    // In the busiest moments only hit sparks are dropped, never something that matters.
    if (this.events.length < (e.t === 'hit' ? 500 : 4000)) this.events.push(e);
  }
  has(f: FavourId): boolean {
    return this.favours.includes(f);
  }
  get minutes(): number {
    return this.time / 60;
  }
  get maxPowers(): number {
    return POWER_SLOTS + (this.has('lostfound') ? 1 : 0);
  }

  // ---- stats -------------------------------------------------------------

  recompute(): void {
    const s = Object.fromEntries(STAT_IDS.map((k) => [k, 0])) as Stats;
    s.damage = s.haste = s.area = s.duration = s.shotSpeed = s.moveSpeed = s.magnet = s.xp = s.luck = s.wages = 1;
    s.coverTime = s.coverRecharge = 1;
    s.crit = 0.05; s.critDamage = 2; s.ambush = 1.5; s.bank = 5;
    s.maxHp = this.hero.def.maxHp;
    s.coverRecharge += this.rank.coverRecharge;
    const add = (m: StatMods, k = 1): void => {
      for (const id of Object.keys(m) as (keyof StatMods)[]) s[id] += (m[id] ?? 0) * k;
    };
    add(this.cfg.meta);
    add(this.hero.def.mods);
    const g = this.hero.def.growth;
    add(g.mods, Math.min(g.max, Math.floor(this.hero.level / g.every)));
    for (const o of this.gear) s[GEAR[o.id].stat] += GEAR[o.id].perLevel * o.level;
    for (const f of this.favours) add(FAVOUR_MODS(f));
    s.maxHp = Math.max(10, s.maxHp);
    s.coverRecharge = Math.max(0.3, s.coverRecharge);
    s.haste = Math.min(s.haste, 3);
    const before = this.stats as Stats | undefined;
    if (before && s.maxHp > before.maxHp) this.hero.hp += s.maxHp - before.maxHp;
    this.stats = s;
    this.hero.hp = Math.min(this.hero.hp, s.maxHp);
  }

  /** Damage multiplier that depends on the moment. */
  might(): number {
    let m = this.stats.damage;
    if (this.has('crowdsurf')) m += Math.min(0.4, this.crowdNear * 0.01);
    if (this.has('hazardpay') && this.hero.hp < this.stats.maxHp / 2) m += 0.35;
    if (this.has('overtime')) m += Math.floor(this.clock / HOUR) * 0.05;
    return m;
  }
  hasteNow(): number {
    let h = this.stats.haste;
    if (this.has('nightowl')) h += this.clock >= 600 ? 0.5 : this.clock >= 300 ? 0.25 : 0;
    return h;
  }

  addPower(id: PowerId): void {
    const o = this.powers.find((p) => p.id === id);
    if (o) {
      o.level = Math.min(POWER_MAX, o.level + 1);
      o.params = paramsAt(POWERS[id], o.level, o.evolved);
    } else if (this.powers.length < this.maxPowers) {
      this.powers.push({ id, level: 1, evolved: false, params: paramsAt(POWERS[id], 1, false), timer: 0.4, bank: 0, casts: 0, dealt: 0, a: 0 });
    }
  }
  addGear(id: GearId): void {
    const o = this.gear.find((g) => g.id === id);
    if (o) o.level = Math.min(GEAR[id].max, o.level + 1);
    else if (this.gear.length < GEAR_SLOTS) this.gear.push({ id, level: 1 });
    this.recompute();
  }
  canEvolve(o: OwnedPower): boolean {
    return !o.evolved && o.level >= POWER_MAX && this.gear.some((g) => g.id === POWERS[o.id].evo.gear);
  }
  evolve(o: OwnedPower): void {
    o.evolved = true;
    o.params = paramsAt(POWERS[o.id], o.level, true);
    this.tally.evolutions++;
    this.emit({ t: 'evolve', power: o.id });
  }
  addFavour(id: FavourId): void {
    if (this.favours.includes(id)) return;
    this.favours.push(id);
    this.tally.favours++;
    if (id === 'secondwind') this.revives++;
    if (id === 'bodyguard') this.addAlly('bodyguard', this.hero.x + 1.5, this.hero.y, Infinity, 45, 1.9, 9);
    this.recompute();
  }
  addAlly(kind: AllyKind, x: number, y: number, life: number, dmg: number, area: number, knock: number, hp = 1): Ally {
    const a: Ally = { uid: this.uid(), kind, x, y, px: x, py: y, z: 0, face: this.hero.face, walked: 0, t: 0, life, hp, maxHp: hp, timer: 0.2, sinceAttack: 9, vx: 0, vy: 0, dmg, area, knock, safe: false };
    this.allies.push(a);
    return a;
  }

  // ---- main loop ---------------------------------------------------------

  /** Advances one fixed step. Does nothing while a choice is open. */
  step(input: Input): void {
    if (this.phase !== 'play') return;
    const dt = STEP;
    this.time += dt;
    if (this.clock < NIGHT || this.endless) this.clock += dt;
    this.updateHero(input, dt);
    this.buildGrid();
    this.streamProps();
    if (this.has('crowdsurf')) this.crowdNear = this.countNear(this.hero.x, this.hero.y, 5);
    updateDirector(this, dt);
    updateEnemies(this, dt);
    updateBosses(this, dt);
    updatePowers(this, dt);
    this.updateAllies(dt);
    updateShots(this, dt);
    updateZones(this, dt);
    this.updateBeams(dt);
    this.updateBlasts(dt);
    updateCalls(this, dt);
    this.updatePickups(dt);
    this.sweep();
    this.updateTimers(dt);
    this.openChoices();
  }

  private updateTimers(dt: number): void {
    if (this.ambushT > 0) {
      this.ambushT -= dt;
      if (this.ambushT <= 0) this.tally.bestAmbush = Math.max(this.tally.bestAmbush, Math.round(this.ambushDealt));
    }
    if (this.insuranceT > 0) this.insuranceT -= dt;
    if (this.potluckT > 0) {
      this.potluckT -= dt;
      this.heal(dt, false);
    }
    this.xpStreakT -= dt;
    if (this.xpStreakT <= 0) this.xpStreak = 0;
    if (this.has('carpool')) {
      this.taxiT -= dt;
      if (this.taxiT <= 0) {
        this.taxiT = 12;
        const dir = this.rng.chance(0.5) ? 1 : -1;
        const a = this.addAlly('taxi', this.hero.x - dir * 24, this.hero.y + this.rng.range(-3, 3), 3.4, 60, 1.6, 14);
        a.vx = dir * 15;
        a.face = dir > 0 ? 0 : Math.PI;
      }
    }
    for (const list of this.props.values()) for (const p of list) if (p.shake > 0) p.shake = Math.max(0, p.shake - dt * 4);
  }

  private updateHero(input: Input, dt: number): void {
    const h = this.hero;
    const s = this.stats;
    h.px = h.x; h.py = h.y;
    h.sinceMask += dt;
    h.invuln = Math.max(0, h.invuln - dt);
    h.hurtFlash = Math.max(0, h.hurtFlash - dt * 4);
    h.stagger = Math.max(0, h.stagger - dt);
    if (input.mask) {
      if (h.identity === 'cover') this.maskUp(false);
      else if (h.coverCd <= 0 && h.stagger <= 0) this.maskOff();
    }
    let speed = h.def.speed * s.moveSpeed;
    if (h.identity === 'cover' && h.def.perk.kind === 'speed') speed *= h.def.perk.mult;
    if (h.stagger > 0) speed *= 0.55;
    if (this.inHostileGlue()) speed *= 0.55;
    const len = Math.hypot(input.mx, input.my);
    const k = len > 1 ? 1 / len : 1;
    const tvx = input.mx * k * speed;
    const tvy = input.my * k * speed;
    const resp = 1 - Math.exp(-dt * 18);
    h.vx += (tvx - h.vx) * resp;
    h.vy += (tvy - h.vy) * resp;
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    const pos = this.collide(h.x, h.y, 0.4);
    h.x = pos.x; h.y = pos.y;
    if (len > 0.15) {
      h.aim = Math.atan2(input.my, input.mx);
      h.face = turn(h.face, h.aim, dt * 14);
    }
    h.walked += Math.hypot(h.x - h.px, h.y - h.py);
    if (s.regen > 0) this.heal(s.regen * dt, false);

    if (h.identity === 'cover') this.updateCover(dt);
    else if (h.coverCd > 0) {
      h.coverCd = Math.max(0, h.coverCd - dt);
      if (h.coverCd === 0) this.emit({ t: 'coverReady' });
    }
    const ff = this.powers.find((p) => p.id === 'forcefield');
    if (ff && !h.shield) {
      h.shieldT += dt;
      if (h.shieldT >= ff.params.dur) { h.shield = true; h.shieldT = 0; }
    }
  }

  private inHostileGlue(): boolean {
    const z = this.zones;
    const glue = ZONE_KINDS.indexOf('h_glue');
    for (let i = 0; i < z.n; i++) {
      if (z.kind[i] === glue && z.t[i]! > z.life[i]! - PUDDLE_LIFE && dist2(z.x[i]!, z.y[i]!, this.hero.x, this.hero.y) < z.r[i]! * z.r[i]!) return true;
    }
    return false;
  }

  // ---- the mask ----------------------------------------------------------

  private maskOff(): void {
    const h = this.hero;
    h.identity = 'cover';
    h.coverT = 0; h.suspicion = 0; h.sinceMask = 0;
    h.invuln = Math.max(h.invuln, 0.35);
    this.whisper = 0;
    this.enemies.passed.fill(0);
    this.lastSeen.x = h.x; this.lastSeen.y = h.y;
    for (const p of this.powers) p.bank = 0;
    this.beams.length = 0;
    this.addZone('lastseen', h.x, h.y, 1.2, 8);
    if (h.def.perk.kind === 'decoy') this.addAlly('decoy', h.x, h.y, h.def.perk.life, 0, 0, 0);
    this.emit({ t: 'mask', to: 'cover', x: h.x, y: h.y, blown: false, banked: 0, r: 0 });
  }

  private updateCover(dt: number): void {
    const h = this.hero;
    const s = this.stats;
    h.coverT += dt;
    this.tally.coverTime += dt;
    const perk = h.def.perk;
    // Powers keep charging, faster than usual, up to the bank limit.
    const rate = (perk.kind === 'charge' ? perk.mult : 1) * 1.5 * this.hasteNow();
    for (const p of this.powers) p.bank = Math.min(s.bank, p.bank + (dt * rate) / Math.max(0.35, Math.min(p.params.cd, 3)));
    if (perk.kind === 'heal') this.heal(s.maxHp * perk.perSecond * dt, false);
    if (perk.kind === 'seeds') {
      this.seedT -= dt;
      if (this.seedT <= 0) {
        this.seedT = perk.every;
        const i = this.addShot('seed', h.x, h.y, 0, 0, 0.3, 0, 30, 'creepers');
        if (i >= 0) this.shots.pierce[i] = 0;
      }
    }
    // Suspicion: time, crowding and spotters. People nearby do not mind a stranger as much as a spotter does.
    let near = 0;
    const found = this.query(h.x, h.y, 1.7);
    for (let k = 0; k < found.n; k++) {
      const i = found.at[k]!;
      if (this.enemies.age[i]! < 0.45) continue;
      near++;
      if (perk.kind === 'halt') this.slowEnemy(i, 0.85, 0.3);
      if (perk.kind === 'shove') {
        const a = Math.atan2(this.enemies.y[i]! - h.y, this.enemies.x[i]! - h.x);
        this.hurtEnemy(i, perk.damage * dt * 6, 'reveal', { quiet: true, angle: a, knock: 45 * dt });
      }
      if (!this.enemies.passed[i]) {
        if (this.has('whisper')) this.whisper = Math.min(0.8, this.whisper + 0.04);
        if (this.has('pickpocket') && this.rng.chance(0.35)) this.addPickup('coin', this.enemies.x[i]!, this.enemies.y[i]!, 1);
        this.enemies.passed[i] = 1;
      }
    }
    if (perk.kind === 'halt') {
      const wide = this.query(h.x, h.y, perk.radius);
      for (let k = 0; k < wide.n; k++) this.slowEnemy(wide.at[k]!, 0.75, 0.25);
    }
    const crowd = perk.kind === 'stray' ? 0 : Math.min(near, 8) * 0.028;
    let grow = (1 / 4.6 + crowd) / s.coverTime + (h.watched ? 0.85 : 0);
    if (perk.kind === 'hush') grow *= perk.suspicion;
    if (this.has('badge') && h.coverT < 2) grow = 0;
    h.suspicion += grow * this.rank.suspicion * dt;
    if (h.suspicion >= 1) this.maskUp(true);
  }

  private maskUp(blown: boolean): void {
    const h = this.hero;
    const s = this.stats;
    h.identity = 'masked';
    h.sinceMask = 0;
    h.watched = false;
    const full = this.powers.length > 0 && this.powers.every((p) => p.bank >= Math.min(s.bank, 1));
    let banked = 0;
    const shots: OwnedPower[] = [];
    for (const p of this.powers) {
      const n = Math.floor(blown ? p.bank * 0.4 : p.bank);
      banked += n;
      for (let i = 0; i < n; i++) shots.push(p);
      p.timer = Math.min(p.timer, p.params.cd * 0.5);
      p.bank = 0;
    }
    if (this.has('encore') && full && !blown) shots.push(...shots);
    this.rng.shuffle(shots);
    const gap = Math.min(0.07, 1.1 / Math.max(1, shots.length));
    shots.forEach((power, i) => this.queue.push({ power, at: this.time + 0.05 + i * gap, ambush: !blown }));
    const recharge = 7.5 / s.coverRecharge;
    h.coverCd = h.coverCdMax = blown ? recharge * 1.25 : recharge;
    this.killsSinceMask = 0;
    const patience = Math.min(1, h.coverT / 3.2);
    const r = blown ? 0 : (2.6 + patience * 1.8) * Math.sqrt(s.area);
    if (blown) {
      this.tally.blown++;
      h.stagger = 0.9;
      h.invuln = Math.max(h.invuln, 0.5);
      if (this.has('openmic')) this.stunNear(h.x, h.y, 5.5, 2);
    } else {
      this.tally.ambushes++;
      h.invuln = Math.max(h.invuln, 0.8);
      this.ambushT = 1.6;
      this.ambushDealt = 0;
      const dmg = (14 + 26 * patience) * (1 + h.level * 0.05);
      this.blasts.push({ x: h.x, y: h.y, r, dmg, src: 'reveal', delay: 0, knock: 10, freeze: this.has('coldopen') ? 1.6 : 0, ambush: true });
      if (this.has('aftershock')) this.blasts.push({ x: h.x, y: h.y, r: r * 1.15, dmg, src: 'favour', delay: 0.5, knock: 8, freeze: 0, ambush: true });
      if (this.has('understudy')) this.addAlly('understudy', h.x, h.y, 4, 22, 1.8, 6);
      if (h.def.perk.kind === 'seeds') {
        for (let i = 0; i < this.shots.n; i++) {
          if (this.shots.a[i] === 0 && this.shots.power[i] === POWER_IDS.indexOf('creepers') && this.shots.life[i] === 30) {
            this.shots.dead[i] = 1;
            this.addZone('vines', this.shots.x[i]!, this.shots.y[i]!, 1.3 * s.area, 1.8 * s.duration, 7, 'creepers', false, true);
          }
        }
      }
    }
    this.emit({ t: 'mask', to: 'masked', x: h.x, y: h.y, blown, banked, r });
  }

  // ---- damage ------------------------------------------------------------

  hurtEnemy(i: number, base: number, src: DamageSource, o: { angle?: number; knock?: number; crit?: number; ambush?: boolean; quiet?: boolean; raw?: boolean } = {}): boolean {
    const e = this.enemies;
    if (e.dead[i] || e.age[i]! < 0.1) return false;
    const def = ENEMIES[ENEMY_IDS[e.type[i]!]!];
    let dmg = base;
    let crit = false;
    if (!o.raw) {
      dmg *= this.might();
      const s = this.stats;
      const chance = s.crit + (o.crit ?? 0);
      crit = this.rng.chance(chance);
      if (crit) dmg *= s.critDamage;
      if (o.ambush) dmg *= s.ambush + this.whisper;
      dmg *= this.rng.range(0.92, 1.08);
    }
    if (def.shield && o.angle !== undefined && e.freezeT[i]! <= 0 && e.stunT[i]! <= 0) {
      const facing = Math.cos(o.angle - e.face[i]!);
      if (facing < -0.35) dmg *= 0.25;
    }
    if (e.freezeT[i]! > 0) dmg *= 1.15;
    e.hp[i]! -= dmg;
    if (!o.quiet && e.flash[i] === 0) e.flash[i] = 1;
    this.tally.damage += dmg;
    if (o.ambush) this.ambushDealt += dmg;
    const own = this.powers.find((p) => p.id === src);
    if (own) own.dealt += dmg;
    if (o.knock && o.angle !== undefined) {
      const f = o.knock * (1 - def.heft) * (e.elite[i] ? 0.4 : 1);
      e.kx[i]! += Math.cos(o.angle) * f;
      e.ky[i]! += Math.sin(o.angle) * f;
      if (Math.abs(f) > (this.has('domino') ? 2.5 : 9)) e.thrown[i] = 0.35;
    }
    if (o.ambush && this.has('gossip')) e.gossip[i] = 1;
    if (!o.quiet || dmg >= 1) this.emit({ t: 'hit', x: e.x[i]!, y: e.y[i]!, dmg, crit, enemy: def.id, source: src });
    if (e.hp[i]! <= 0) this.killEnemy(i, o.angle ?? this.rng.angle(), Math.abs(o.knock ?? 2), o.ambush === true);
    return crit;
  }

  private killEnemy(i: number, angle: number, force: number, ambush: boolean): void {
    const e = this.enemies;
    if (e.dead[i]) return;
    e.dead[i] = 1;
    const id = ENEMY_IDS[e.type[i]!]!;
    const def = ENEMIES[id];
    const x = e.x[i]!;
    const y = e.y[i]!;
    const t = this.tally;
    t.kills++;
    this.killsSinceMask++;
    if (ambush) t.ambushKills++;
    t.byEnemy[id] = (t.byEnemy[id] ?? 0) + 1;
    if (e.elite[i]) t.eliteKills++;
    this.emit({ t: 'kill', x, y, enemy: id, angle, force, elite: e.elite[i] === 1, scale: e.scale[i]! });
    if (this.has('nosleep') && this.killsSinceMask === 60 && this.hero.coverCd > 0 && this.hero.identity === 'masked') this.hero.coverCd = 0.01;
    if (def.boss) {
      this.bossDown(i, id, x, y, def.boss === 'finale');
      return;
    }
    if (def.xp > 0) {
      const v = def.xp * (e.elite[i] ? 6 : 1);
      this.addPickup(v >= 20 ? 'xp3' : v >= 3 ? 'xp2' : 'xp1', x, y, v);
    }
    const luck = this.stats.luck;
    if (id === 'enforcer' || e.elite[i]) this.addPickup('chest', x + 0.6, y, 1);
    if (id === 'thief') this.addPickup('cash', x, y, 12);
    if (this.rng.chance(0.02 * luck)) this.addPickup('coin', x + 0.3, y, 1);
    if (this.rng.chance(0.0035 * luck * (this.has('potluck') ? 2 : 1))) this.addPickup('food', x, y, 25);
    if (this.rng.chance(0.0009 * luck)) this.addPickup('magnet', x, y, 1);
    if (this.rng.chance(0.0009 * luck)) this.addPickup('coffee', x, y, 1);
    if (e.gossip[i] === 1) this.blasts.push({ x, y, r: 1.7, dmg: 16 + this.hero.level * 0.8, src: 'favour', delay: 0.06, knock: 4, freeze: 0, ambush: false });
    if (this.has('compost') && t.kills % 25 === 0) this.addZone('vines', x, y, 1.9, 3.5, 10, 'creepers');
    // Vines spread, ice shatters.
    const vines = this.powers.find((p) => p.id === 'creepers');
    if (vines?.evolved && this.zones.n < 90 && e.slowT[i]! > 0 && this.rng.chance(0.16)) {
      this.addZone('vines', x, y, vines.params.area * 0.7 * this.stats.area, 1.8 * this.stats.duration, vines.params.dmg * 0.8, 'creepers', true);
    }
    const ice = this.powers.find((p) => p.id === 'coldsnap');
    if (ice?.evolved && e.freezeT[i]! > 0) {
      const a0 = this.rng.angle();
      for (let k = 0; k < 5; k++) {
        const s = this.addShot('iceshard', x, y, Math.cos(a0 + k * 1.257) * 11, Math.sin(a0 + k * 1.257) * 11, 0.3, ice.params.dmg * 0.5, 0.45, 'coldsnap');
        if (s >= 0) this.shots.pierce[s] = 1;
      }
    }
  }

  private bossDown(i: number, id: EnemyId, x: number, y: number, final: boolean): void {
    this.tally.bossKills++;
    const uid = this.enemies.uid[i]!;
    const at = this.bosses.findIndex((b) => b.uid === uid);
    if (at >= 0) this.bosses.splice(at, 1);
    this.emit({ t: 'bossDown', enemy: id, x, y, final });
    this.clearHostile();
    if (final && !this.endless) {
      const pay = 150 * this.wageRate();
      this.tally.wages += pay;
      if (this.ambushT > 0) this.tally.bestAmbush = Math.max(this.tally.bestAmbush, Math.round(this.ambushDealt));
      this.hero.hp = Math.max(1, this.hero.hp);
      this.atWin = structuredClone(this.tally);
      this.phase = 'won';
      this.emit({ t: 'end', won: true });
      return;
    }
    this.pendingFavours++;
    this.addPickup('chest', x, y, 1);
    this.addPickup('cash', x + 1, y + 0.5, 25);
    this.addPickup('food', x - 1, y + 0.5, 40);
    for (let k = 0; k < 12; k++) this.addPickup('xp3', x + this.rng.range(-2.5, 2.5), y + this.rng.range(-2, 2), 8 + this.minutes);
  }
  clearHostile(): void {
    for (let i = 0; i < this.shots.n; i++) if (this.shots.hostile[i]) this.shots.dead[i] = 1;
    for (let i = 0; i < this.zones.n; i++) if (/^[wh]_/.test(ZONE_KINDS[this.zones.kind[i]!]!)) this.zones.dead[i] = 1;
  }

  /** Continue after winning. Everything keeps getting worse until you fall. */
  goEndless(): void {
    if (this.phase !== 'won') return;
    this.endless = true;
    this.phase = 'play';
    this.director.nextEnforcer = this.time + 20;
    this.director.nextBoss = this.time + 75;
    this.nextCall = this.time + 30;
  }

  hurtHero(raw: number, quietly = false): void {
    const h = this.hero;
    if (h.invuln > 0 || this.phase !== 'play') return;
    if (h.shield && h.identity === 'masked') {
      h.shield = false; h.shieldT = 0;
      h.invuln = 0.5;
      const ff = this.powers.find((p) => p.id === 'forcefield');
      this.emit({ t: 'pulse', x: h.x, y: h.y, r: 3, style: 'generic' });
      if (ff?.evolved) this.blasts.push({ x: h.x, y: h.y, r: 5 * this.stats.area, dmg: ff.params.dmg * 6, src: 'forcefield', delay: 0, knock: 12, freeze: 0, ambush: false });
      return;
    }
    let dmg = Math.max(1, raw * this.assist * (this.has('glasscannon') ? 1.35 : 1) - this.stats.armor);
    if (dmg >= h.hp && this.has('insurance') && this.insuranceT <= 0) {
      this.insuranceT = 90;
      dmg = Math.max(0, h.hp - 1);
      h.invuln = 2;
    }
    h.hp -= dmg;
    this.tally.taken += dmg;
    this.tally.firstHurt = Math.min(this.tally.firstHurt, this.time);
    h.invuln = Math.max(h.invuln, 0.42);
    h.hurtFlash = 1;
    if (!quietly) this.emit({ t: 'heroHurt', x: h.x, y: h.y, dmg });
    if (h.hp <= 0) this.fall();
  }
  private fall(): void {
    const h = this.hero;
    if (this.revives > 0) {
      this.revives--;
      this.tally.usedRevive++;
      h.hp = this.stats.maxHp * 0.6;
      h.invuln = 2.5;
      if (h.identity === 'cover') this.maskUp(true);
      this.blasts.push({ x: h.x, y: h.y, r: this.has('secondwind') ? 9 : 5.5, dmg: 60 + this.hero.level * (this.has('secondwind') ? 12 : 3), src: 'reveal', delay: 0, knock: 18, freeze: 0, ambush: false });
      this.clearHostile();
      this.emit({ t: 'revive', x: h.x, y: h.y });
      return;
    }
    h.hp = 0;
    this.phase = 'lost';
    this.emit({ t: 'end', won: false });
  }
  heal(amount: number, show = true): void {
    const h = this.hero;
    const a = Math.min(amount * this.rank.heal, this.stats.maxHp - h.hp);
    if (a <= 0) return;
    h.hp += a;
    this.tally.healed += a;
    if (show) this.emit({ t: 'heal', x: h.x, y: h.y, amount: a });
  }
  slowEnemy(i: number, amount: number, time: number): void {
    const e = this.enemies;
    const boss = ENEMIES[ENEMY_IDS[e.type[i]!]!].boss ? 0.35 : 1;
    e.slow[i] = Math.max(e.slowT[i]! > 0 ? e.slow[i]! : 0, amount * boss);
    e.slowT[i] = Math.max(e.slowT[i]!, time);
  }
  freezeEnemy(i: number, time: number): void {
    const e = this.enemies;
    if (ENEMIES[ENEMY_IDS[e.type[i]!]!].boss) this.slowEnemy(i, 0.5, time);
    else e.freezeT[i] = Math.max(e.freezeT[i]!, time * (e.elite[i] ? 0.5 : 1));
  }
  stunEnemy(i: number, time: number): void {
    const e = this.enemies;
    if (!ENEMIES[ENEMY_IDS[e.type[i]!]!].boss) e.stunT[i] = Math.max(e.stunT[i]!, time);
  }
  burnEnemy(i: number, dps: number, time: number): void {
    const e = this.enemies;
    e.burnDps[i] = Math.max(e.burnT[i]! > 0 ? e.burnDps[i]! : 0, dps);
    e.burnT[i] = Math.max(e.burnT[i]!, time);
  }
  private stunNear(x: number, y: number, r: number, time: number): void {
    const f = this.query(x, y, r);
    for (let k = 0; k < f.n; k++) this.stunEnemy(f.at[k]!, time);
    this.emit({ t: 'pulse', x, y, r, style: 'halt' });
  }

  private updateBlasts(dt: number): void {
    for (let b = this.blasts.length - 1; b >= 0; b--) {
      const o = this.blasts[b]!;
      o.delay -= dt;
      if (o.delay > 0) continue;
      this.blasts.splice(b, 1);
      const f = this.query(o.x, o.y, o.r);
      for (let k = 0; k < f.n; k++) {
        const i = f.at[k]!;
        const a = Math.atan2(this.enemies.y[i]! - o.y, this.enemies.x[i]! - o.x);
        if (o.freeze > 0) this.freezeEnemy(i, o.freeze);
        this.hurtEnemy(i, o.dmg, o.src, { angle: a, knock: o.knock, ambush: o.ambush });
      }
      this.breakPropsNear(o.x, o.y, o.r, o.dmg);
      this.emit(o.src === 'reveal' ? { t: 'pulse', x: o.x, y: o.y, r: o.r, style: 'reveal' } : { t: 'blast', x: o.x, y: o.y, r: o.r });
    }
  }

  // ---- spawning helpers --------------------------------------------------

  spawnEnemy(id: EnemyId, x: number, y: number, opts: { elite?: boolean; hpMult?: number } = {}): number {
    const e = this.enemies;
    const def = ENEMIES[id];
    // The last few places are kept for bosses: a night without its villain could never end.
    if (!def.boss && e.n >= MAX_ENEMIES - 6) return -1;
    const i = e.add();
    if (i < 0) return -1;
    const m = this.minutes;
    const over = this.endless ? Math.pow(1.35, Math.max(0, (this.time - NIGHT) / 60)) : 1;
    const elite = opts.elite === true;
    const curve = hpCurve(m);
    // A hard district starts out gentler and shows its full weight by three in the morning.
    const threat = 1 + (this.stage.threat - 1) * Math.min(1, 0.3 + m * 0.07);
    const hp = def.hp * curve * threat * this.rank.hp * over * (opts.hpMult ?? 1) * (elite ? 9 : 1) * (1 + this.stats.curse);
    const b = this.clamp(x, y, def.radius);
    e.x[i] = e.px[i] = b.x;
    e.y[i] = e.py[i] = b.y;
    e.hp[i] = e.maxHp[i] = hp;
    e.dmg[i] = def.dmg * (0.85 + m * 0.055) * (0.65 + threat * 0.35) * this.rank.dmg * Math.sqrt(over) * (elite ? 1.4 : 1);
    e.speed[i] = def.speed * (1 + Math.min(0.28, m * 0.02)) * this.rank.speed * this.rng.range(0.9, 1.1) * (elite ? 1.08 : 1);
    e.scale[i] = elite ? 1.55 : this.rng.range(0.94, 1.08);
    e.radius[i] = def.radius * (elite ? 1.45 : 1);
    e.type[i] = ENEMY_IDS.indexOf(id);
    e.elite[i] = elite ? 1 : 0;
    e.uid[i] = this.uid();
    e.face[i] = Math.atan2(this.hero.y - y, this.hero.x - x);
    e.timer[i] = this.rng.range(0.5, 2.5);
    return i;
  }
  addShot(kind: (typeof import('./types').SHOT_KINDS)[number], x: number, y: number, vx: number, vy: number, radius: number, dmg: number, life: number, power: PowerId | null): number {
    const s = this.shots;
    const i = s.add();
    if (i < 0) return -1;
    s.x[i] = s.px[i] = x; s.y[i] = s.py[i] = y;
    s.vx[i] = vx; s.vy[i] = vy;
    s.rot[i] = vx || vy ? Math.atan2(vy, vx) : 0;
    s.radius[i] = radius; s.scale[i] = 1; s.dmg[i] = dmg; s.life[i] = life;
    s.kind[i] = SHOT_INDEX[kind]!;
    s.power[i] = power ? POWER_IDS.indexOf(power) : 255;
    s.uid[i] = this.uid();
    return i;
  }
  enemyShot(kind: (typeof import('./types').SHOT_KINDS)[number], x: number, y: number, angle: number, speed: number, dmg: number, radius = 0.28, life = 4): number {
    const i = this.addShot(kind, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, radius, dmg, life, null);
    if (i >= 0) { this.shots.hostile[i] = 1; this.shots.spin[i] = 6; }
    return i;
  }
  addZone(kind: ZoneKind, x: number, y: number, r: number, life: number, dmg = 0, power: PowerId | null = null, evolved = false, ambush = false): number {
    const z = this.zones;
    const i = z.add();
    if (i < 0) return -1;
    z.x[i] = x; z.y[i] = y; z.r[i] = r; z.life[i] = life; z.dmg[i] = dmg;
    z.kind[i] = ZONE_KINDS.indexOf(kind);
    z.power[i] = power ? POWER_IDS.indexOf(power) : 255;
    z.evolved[i] = evolved ? 1 : 0;
    z.ambush[i] = ambush ? 1 : 0;
    z.uid[i] = this.uid();
    return i;
  }

  // ---- pickups -----------------------------------------------------------

  addPickup(kind: PickupKind, x: number, y: number, value: number): void {
    const p = this.pickups;
    if (kind.startsWith('xp') && p.n > 70 && this.stackGem(x, y, value, 0.5 + p.n / 160)) return;
    let i = p.add();
    if (i < 0) {
      // Full: fold the value into an existing gem so nothing earned is lost. Anything else takes a gem's place, after that gem joins another.
      if (kind.startsWith('xp')) { this.stackGem(x, y, value, Infinity); return; }
      for (let k = 0; k < p.n && i < 0; k++) if (p.kind[k]! <= 2 && !p.pulled[k] && !p.dead[k]) i = k;
      if (i < 0) return;
      p.pulled[i] = 1;
      if (!this.stackGem(x, y, p.value[i]!, Infinity)) { p.pulled[i] = 0; return; }
    }
    const b = this.clamp(x, y, 0.5);
    p.x[i] = p.px[i] = b.x; p.y[i] = p.py[i] = b.y;
    p.value[i] = value; p.t[i] = 0; p.speed[i] = 0; p.pulled[i] = 0; p.dead[i] = 0;
    p.kind[i] = PICKUP_KINDS.indexOf(kind);
  }
  /** On a littered street, a new gem joins one already lying nearby, so the floor stays readable. Nothing is lost. */
  private stackGem(x: number, y: number, value: number, r: number): boolean {
    const p = this.pickups;
    for (let k = 0; k < p.n; k++) {
      if (p.kind[k]! > 2 || p.pulled[k] || p.dead[k] || dist2(p.x[k]!, p.y[k]!, x, y) > r * r) continue;
      p.value[k]! += value;
      p.kind[k] = Math.max(p.kind[k]!, p.value[k]! >= 20 ? 2 : p.value[k]! >= 5 ? 1 : 0);
      return true;
    }
    return false;
  }
  private updatePickups(dt: number): void {
    const p = this.pickups;
    const h = this.hero;
    let reach = 1.7 * this.stats.magnet;
    if (h.identity === 'cover' && h.def.perk.kind === 'tide') reach += h.def.perk.magnet;
    for (let i = p.n - 1; i >= 0; i--) {
      p.px[i] = p.x[i]!; p.py[i] = p.y[i]!;
      p.t[i]! += dt;
      const dx = h.x - p.x[i]!;
      const dy = h.y - p.y[i]!;
      const d = Math.hypot(dx, dy);
      if (!p.pulled[i] && d < (p.kind[i] === 8 ? 1.3 : reach) && p.t[i]! > 0.25) { p.pulled[i] = 1; p.speed[i] = -4; }
      if (p.pulled[i]) {
        p.speed[i] = Math.min(26, p.speed[i]! + 46 * dt);
        const m = Math.min(d, p.speed[i]! * dt);
        if (d > 0.01) { p.x[i]! += (dx / d) * m; p.y[i]! += (dy / d) * m; }
        if (d < 0.55 && p.speed[i]! > 0) { this.collect(PICKUP_KINDS[p.kind[i]!]!, p.value[i]!, p.x[i]!, p.y[i]!); p.dead[i] = 1; }
      }
      if (p.dead[i]) p.remove(i);
    }
  }
  wageRate(): number {
    return this.stats.wages * this.stage.wages * this.rank.wages * (this.has('hazardpay') && this.hero.hp < this.stats.maxHp / 2 ? 2 : 1);
  }
  private collect(kind: PickupKind, value: number, x: number, y: number): void {
    switch (kind) {
      case 'xp1': case 'xp2': case 'xp3':
        this.xpStreak++; this.xpStreakT = 0.6;
        this.tally.bestStreak = Math.max(this.tally.bestStreak, this.xpStreak);
        this.gainXp(value);
        break;
      case 'coin': case 'cash':
        this.tally.wages += value * this.wageRate();
        if (this.has('pettycash') && this.enemies.n > 0) {
          const f = this.query(x, y, 11);
          if (f.n > 0) this.hurtEnemy(f.at[this.rng.int(f.n)]!, 30 + this.hero.level * 2, 'favour');
        }
        break;
      case 'food':
        this.heal(value);
        if (this.has('potluck')) this.potluckT = 20;
        break;
      case 'magnet':
        for (let i = 0; i < this.pickups.n; i++) if (this.pickups.kind[i]! <= 3 && !this.pickups.pulled[i]) { this.pickups.pulled[i] = 1; this.pickups.speed[i] = 4; }
        break;
      case 'coffee':
        if (this.hero.identity === 'cover') for (const p of this.powers) p.bank = Math.min(this.stats.bank, p.bank + 4);
        else for (const p of this.powers) for (let i = 0; i < 4; i++) this.queue.push({ power: p, at: this.time + 0.1 + i * 0.22, ambush: false });
        break;
      case 'chest':
        this.pendingChests++;
        break;
    }
    this.emit({ t: 'pickup', kind, x, y, streak: this.xpStreak });
  }
  gainXp(v: number): void {
    const h = this.hero;
    h.xp += v * this.stats.xp;
    while (h.xp >= h.xpNext) {
      h.xp -= h.xpNext;
      h.level++;
      h.xpNext = xpFor(h.level);
      this.pendingLevels++;
      this.recompute();
      this.emit({ t: 'levelUp', level: h.level });
    }
  }

  // ---- choices -----------------------------------------------------------

  private openChoices(): void {
    if (this.phase !== 'play') return;
    if (this.pendingChests > 0) {
      this.pendingChests--;
      this.tally.chests++;
      this.chest = openChest(this);
      this.phase = 'chest';
    } else if (this.pendingFavours > 0) {
      this.pendingFavours--;
      this.favourOffer = offerFavours(this);
      if (this.favourOffer.length > 0) this.phase = 'favour';
    } else if (this.pendingLevels > 0) {
      if (!canDraft(this)) {
        // Nothing left to learn: pay it out instead of stopping the night to ask.
        this.tally.wages += this.pendingLevels * (15 + Math.round(this.minutes * 2)) * this.wageRate();
        this.heal(20 * this.pendingLevels);
        this.pendingLevels = 0;
        return;
      }
      this.pendingLevels--;
      this.draft = rollDraft(this);
      this.phase = 'draft';
    }
  }
  choose(i: number): void {
    const c = this.draft[i];
    if (this.phase !== 'draft' || !c) return;
    if (c.type === 'power') this.addPower(c.id);
    else if (c.type === 'gear') this.addGear(c.id);
    else if (c.type === 'cash') this.tally.wages += c.amount * this.wageRate();
    else this.heal(c.amount);
    this.closeChoice();
  }
  reroll(): boolean {
    if (this.phase !== 'draft' || this.rerolls <= 0) return false;
    this.rerolls--;
    this.draft = rollDraft(this);
    return true;
  }
  banish(i: number): boolean {
    const c = this.draft[i];
    if (this.phase !== 'draft' || this.banishes <= 0 || !c || (c.type !== 'power' && c.type !== 'gear')) return false;
    this.banishes--;
    this.banished.add(c.id);
    this.draft = rollDraft(this, i);
    return true;
  }
  skip(): boolean {
    if (this.phase !== 'draft' || this.skips <= 0) return false;
    this.skips--;
    this.hero.xp += this.hero.xpNext * 0.35;
    this.closeChoice();
    return true;
  }
  chooseFavour(i: number): void {
    const id = this.favourOffer[i];
    if (this.phase !== 'favour' || !id) return;
    this.addFavour(id);
    this.closeChoice();
  }
  closeChest(): void {
    if (this.phase === 'chest') { this.chest = null; this.closeChoice(); }
  }
  private closeChoice(): void {
    this.phase = 'play';
    this.hero.invuln = Math.max(this.hero.invuln, 0.5);
    this.openChoices();
  }

  // ---- allies, beams -----------------------------------------------------

  private updateAllies(dt: number): void {
    const e = this.enemies;
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const a = this.allies[i]!;
      a.px = a.x; a.py = a.y;
      a.t += dt;
      a.sinceAttack += dt;
      if (a.kind === 'civilian' || a.kind === 'van' || a.kind === 'treecat') continue; // owned by calls.ts
      if (a.t >= a.life) { this.allies.splice(i, 1); continue; }
      if (a.kind === 'decoy') continue;
      if (a.kind === 'taxi') {
        a.x += a.vx * dt;
        a.walked += Math.abs(a.vx) * dt;
        const f = this.query(a.x, a.y, 1.7);
        a.timer -= dt;
        if (a.timer <= 0) {
          a.timer = 0.1;
          for (let k = 0; k < f.n; k++) this.hurtEnemy(f.at[k]!, a.dmg * 0.5, 'favour', { angle: Math.atan2(e.y[f.at[k]!]! - a.y, a.vx) , knock: a.knock });
          this.breakPropsNear(a.x, a.y, 1.6, 200);
        }
        continue;
      }
      if (a.kind === 'drone') continue; // positioned by powers.ts
      // Fighters: run at the nearest enemy, punch, stay near the hero.
      if (this.hero.identity === 'cover' && a.kind === 'substitute') { a.t -= dt; }
      const t = this.nearest(a.x, a.y, 7.5);
      let gx = this.hero.x + Math.cos(a.uid * 2.4) * 1.8;
      let gy = this.hero.y + Math.sin(a.uid * 2.4) * 1.8;
      const far = dist2(a.x, a.y, this.hero.x, this.hero.y) > 81;
      if (t >= 0 && !far) { gx = e.x[t]!; gy = e.y[t]!; }
      const dx = gx - a.x;
      const dy = gy - a.y;
      const d = Math.hypot(dx, dy);
      if (far && d > 16) { a.x = a.px = gx; a.y = a.py = gy; }
      const stop = t >= 0 && !far ? e.radius[t]! + 0.6 : 0.3;
      if (d > stop) {
        const sp = 7.2 * dt;
        a.x += (dx / d) * Math.min(sp, d - stop);
        a.y += (dy / d) * Math.min(sp, d - stop);
        a.walked += sp;
      }
      if (d > 0.05) a.face = turn(a.face, Math.atan2(dy, dx), dt * 14);
      a.timer -= dt * this.hasteNow();
      if (t >= 0 && d < stop + 0.7 && a.timer <= 0) {
        a.timer = 0.55; a.sinceAttack = 0;
        const src: DamageSource = a.kind === 'substitute' ? 'substitute' : 'favour';
        const f = this.query(a.x + Math.cos(a.face) * a.area * 0.6, a.y + Math.sin(a.face) * a.area * 0.6, a.area * 0.8);
        for (let k = 0; k < f.n; k++) this.hurtEnemy(f.at[k]!, a.dmg, src, { angle: a.face, knock: a.knock });
        this.emit({ t: 'slash', x: a.x, y: a.y, angle: a.face, r: a.area, style: 'speed' });
      }
    }
  }
  private updateBeams(dt: number): void {
    const e = this.enemies;
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i]!;
      b.t += dt;
      if (b.t >= b.life) { this.beams.splice(i, 1); continue; }
      b.x = this.hero.x; b.y = this.hero.y;
      b.angle += b.spin * dt;
      b.tick -= dt;
      if (b.tick > 0) continue;
      b.tick = 0.1;
      const c = Math.cos(b.angle);
      const s = Math.sin(b.angle);
      const f = this.query(b.x + c * b.len * 0.5, b.y + s * b.len * 0.5, b.len * 0.5 + 1);
      for (let k = 0; k < f.n; k++) {
        const j = f.at[k]!;
        const rx = e.x[j]! - b.x;
        const ry = e.y[j]! - b.y;
        const along = rx * c + ry * s;
        if (along < 0 || along > b.len || Math.abs(rx * -s + ry * c) > b.width + e.radius[j]!) continue;
        this.hurtEnemy(j, b.dmg, 'heatvision', { angle: b.angle, knock: 0.6, ambush: b.ambush });
        this.burnEnemy(j, b.dmg * 0.8, 1.6);
      }
    }
  }
  cast(p: OwnedPower, ambush: boolean): void {
    castPower(this, p, ambush);
  }

  // ---- space -------------------------------------------------------------

  private buildGrid(): void {
    const e = this.enemies;
    this.head.fill(-1);
    for (let i = 0; i < e.n; i++) {
      const c = cellOf(e.x[i]!, e.y[i]!);
      this.nextIn[i] = this.head[c]!;
      this.head[c] = i;
    }
  }
  /** Living enemies whose body overlaps the circle. The result buffer is reused after a dozen more calls. */
  query(x: number, y: number, r: number): { readonly n: number; readonly at: Int32Array } {
    const out = this.bufs[(this.bufAt = (this.bufAt + 1) % this.bufs.length)]!;
    const e = this.enemies;
    const pad = r + 1.2;
    let n = 0;
    if (pad > 14) {
      for (let i = 0; i < e.n; i++) {
        const rr = r + e.radius[i]!;
        if (!e.dead[i] && dist2(e.x[i]!, e.y[i]!, x, y) < rr * rr) out[n++] = i;
      }
      return { n, at: out };
    }
    const x0 = Math.floor((x - pad) / GRID_CELL);
    const x1 = Math.floor((x + pad) / GRID_CELL);
    const y0 = Math.floor((y - pad) / GRID_CELL);
    const y1 = Math.floor((y + pad) / GRID_CELL);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        let i = this.head[(cx & (GRID - 1)) + (cy & (GRID - 1)) * GRID]!;
        while (i >= 0) {
          if (i < e.n && !e.dead[i]) {
            const rr = r + e.radius[i]!;
            if (dist2(e.x[i]!, e.y[i]!, x, y) < rr * rr) out[n++] = i;
          }
          i = this.nextIn[i]!;
        }
      }
    }
    return { n, at: out };
  }
  countNear(x: number, y: number, r: number): number {
    return this.query(x, y, r).n;
  }
  nearest(x: number, y: number, r: number, skip?: ReadonlySet<number>): number {
    const f = this.query(x, y, r);
    let best = -1;
    let bd = Infinity;
    for (let k = 0; k < f.n; k++) {
      const i = f.at[k]!;
      if (skip?.has(this.enemies.uid[i]!) || this.enemies.age[i]! < 0.3) continue;
      const d = dist2(this.enemies.x[i]!, this.enemies.y[i]!, x, y);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  /** Head of the grid bucket for (x, y) and the chain after it, for crowd separation. */
  bucket(x: number, y: number): number {
    return this.head[cellOf(x, y)]!;
  }
  after(i: number): number {
    return this.nextIn[i]!;
  }
  clamp(x: number, y: number, r: number): { x: number; y: number } {
    const { halfW, halfH } = this.stage;
    return {
      x: halfW === null ? x : Math.max(-halfW + r, Math.min(halfW - r, x)),
      y: halfH === null ? y : Math.max(-halfH + r, Math.min(halfH - r, y)),
    };
  }
  private readonly hitPos = { x: 0, y: 0, hit: false, nx: 0, ny: 0 };
  /** Pushes a circle out of scenery and keeps it inside the district. The returned object is reused. */
  collide(x: number, y: number, r: number): { x: number; y: number; hit: boolean; nx: number; ny: number } {
    const o = this.hitPos;
    o.hit = false; o.nx = 0; o.ny = 0;
    const { halfW, halfH } = this.stage;
    if (halfW !== null && Math.abs(x) > halfW - r) { o.nx = -Math.sign(x); x = Math.sign(x) * (halfW - r); o.hit = true; }
    if (halfH !== null && Math.abs(y) > halfH - r) { o.ny = -Math.sign(y); y = Math.sign(y) * (halfH - r); o.hit = true; }
    const cx = Math.round(x / CELL);
    const cy = Math.round(y / CELL);
    for (let j = cy - 1; j <= cy + 1; j++) {
      for (let i = cx - 1; i <= cx + 1; i++) {
        const list = this.props.get(`${i},${j}`);
        if (!list) continue;
        for (const p of list) {
          const dx = x - p.x;
          const dy = y - p.y;
          const ox = p.hw + r - Math.abs(dx);
          const oy = p.hh + r - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          o.hit = true;
          if (ox < oy) { const s = dx < 0 ? -1 : 1; x += s * ox; o.nx = s; }
          else { const s = dy < 0 ? -1 : 1; y += s * oy; o.ny = s; }
        }
      }
    }
    o.x = x; o.y = y;
    return o;
  }

  // ---- scenery -----------------------------------------------------------

  private streamProps(): void {
    const cx = Math.round(this.hero.x / CELL);
    const cy = Math.round(this.hero.y / CELL);
    if (cx === this.propCx && cy === this.propCy) return;
    this.propCx = cx; this.propCy = cy;
    this.propsVersion++;
    const keep = new Set<string>();
    const found: PropPlacement[] = [];
    for (let j = cy - 3; j <= cy + 3; j++) {
      for (let i = cx - 4; i <= cx + 4; i++) {
        const key = `${i},${j}`;
        keep.add(key);
        if (this.props.has(key)) continue;
        found.length = 0;
        propsInCell(this.stage, this.cfg.seed, i, j, found);
        const live: LiveProp[] = [];
        for (const p of found) {
          const spec = PROPS[p.prop];
          if (spec.flat || this.broken.has(`${key}:${p.key}`)) continue;
          const side = p.rot % 2 === 1;
          live.push({ ...p, hp: spec.hp ?? Infinity, hw: (side ? spec.d : spec.w) / 2, hh: (side ? spec.w : spec.d) / 2, shake: 0 });
        }
        this.props.set(key, live);
      }
    }
    for (const key of this.props.keys()) if (!keep.has(key)) this.props.delete(key);
  }
  /** Every standing prop near the hero. */
  *liveProps(): Generator<LiveProp> {
    for (const list of this.props.values()) yield* list;
  }
  breakPropsNear(x: number, y: number, r: number, dmg: number): void {
    const cx = Math.round(x / CELL);
    const cy = Math.round(y / CELL);
    for (let j = cy - 1; j <= cy + 1; j++) {
      for (let i = cx - 1; i <= cx + 1; i++) {
        const key = `${i},${j}`;
        const list = this.props.get(key);
        if (!list) continue;
        for (let k = list.length - 1; k >= 0; k--) {
          const p = list[k]!;
          if (p.hp === Infinity) continue;
          const dx = Math.max(0, Math.abs(x - p.x) - p.hw);
          const dy = Math.max(0, Math.abs(y - p.y) - p.hh);
          if (dx * dx + dy * dy > r * r) continue;
          p.hp -= dmg;
          p.shake = 1;
          if (p.hp <= 0) this.breakProp(key, list, k);
        }
      }
    }
  }
  private breakProp(cell: string, list: LiveProp[], k: number): void {
    const p = list[k]!;
    list.splice(k, 1);
    this.broken.add(`${cell}:${p.key}`);
    this.propsVersion++;
    this.tally.propsBroken++;
    this.emit({ t: 'propBreak', x: p.x, y: p.y, prop: p.prop as PropId });
    if (PROPS[p.prop].explodes) {
      this.blasts.push({ x: p.x, y: p.y, r: 3.4, dmg: 45 + this.minutes * 9, src: 'prop', delay: 0.18, knock: 12, freeze: 0, ambush: false });
      return;
    }
    const roll = this.rng.next() / this.stats.luck;
    if (roll < 0.045) this.addPickup('magnet', p.x, p.y, 1);
    else if (roll < 0.075) this.addPickup('coffee', p.x, p.y, 1);
    else if (roll < (this.has('potluck') ? 0.325 : 0.2)) this.addPickup('food', p.x, p.y, 25);
    else if (roll < 0.7) this.addPickup('coin', p.x, p.y, 2);
  }

  /** Removes everything marked dead. Runs once per step so indices stay valid during it. */
  private sweep(): void {
    for (let i = this.enemies.n - 1; i >= 0; i--) if (this.enemies.dead[i]) this.enemies.remove(i);
    for (let i = this.shots.n - 1; i >= 0; i--) if (this.shots.dead[i]) this.shots.remove(i);
    for (let i = this.zones.n - 1; i >= 0; i--) if (this.zones.dead[i]) this.zones.remove(i);
  }
}

import { FAVOURS } from './data/favours';
import { SHOT_KINDS } from './types';
const SHOT_INDEX = Object.fromEntries(SHOT_KINDS.map((k, i) => [k, i])) as Record<string, number>;
const NONE: StatMods = {};
const FAVOUR_MODS = (f: FavourId): StatMods => FAVOURS[f].mods ?? NONE;

/** Enemy health over the night, in minutes. Boss health divides this back out. */
export const hpCurve = (m: number): number => 1 + 0.1 * m + 0.054 * m * m;

export function xpFor(level: number): number {
  if (level < 20) return 1 + level * 5 + Math.min(3, level - 1);
  if (level < 40) return 106 + (level - 20) * 14;
  return 386 + (level - 40) * 26;
}
export const dist2 = (ax: number, ay: number, bx: number, by: number): number => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const cellOf = (x: number, y: number): number => (Math.floor(x / GRID_CELL) & (GRID - 1)) + (Math.floor(y / GRID_CELL) & (GRID - 1)) * GRID;
/** Turns `from` towards `to` by at most `max` radians, the short way round. */
export function turn(from: number, to: number, max: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + Math.max(-max, Math.min(max, d));
}
/** Formats a run clock as the time of night, 9:00 pm onwards. */
export function clockText(clock: number): string {
  const mins = Math.floor((clock / HOUR) * 60) + 21 * 60;
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${m < 10 ? '0' : ''}${m} ${h < 12 ? 'am' : 'pm'}`;
}
export { CALLS };
export { EState };
