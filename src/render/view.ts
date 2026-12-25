import { LinearSRGBColorSpace, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { ENEMIES } from '../sim/data/enemies';
import { HEROES } from '../sim/data/heroes';
import { EState } from '../sim/pools';
import { ENEMY_IDS, type EnemyId, type HeroId, type SimEvent, type StageId } from '../sim/types';
import { STAGES } from '../sim/data/stages';
import type { World } from '../sim/world';
import type { Settings } from '../meta/profile';
import { atmosphere } from './atmosphere';
import { FxView } from './fx';
import { bossLook, type BossId } from './models/bosses';
import { crowdLook } from './models/enemies';
import { heroLook, type HeroLookKey } from './models/heroes';
import { StageView, TITLE_SPOT } from './stage';
import { noFlash, UnitBatch, type UnitLook } from './units';

export type Tier = 'low' | 'medium' | 'high';
const FOV = 26;
const PITCH = (48 * Math.PI) / 180;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpAngle = (a: number, b: number, t: number): number => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

const isBoss = (id: EnemyId): id is BossId => ENEMIES[id].boss !== undefined;
export const enemyLook = (id: EnemyId): UnitLook => (isBoss(id) ? bossLook(id) : crowdLook(id));

/** Draws the game. Reads the world, never writes to it. */
export class GameView {
  readonly renderer: WebGLRenderer;
  readonly camera = new PerspectiveCamera(FOV, 1, 4, 160);
  private readonly scene = new Scene();
  private stage: StageView | null = null;
  private stageId: StageId | null = null;
  private fx: FxView;
  private readonly enemies = new Map<number, UnitBatch>();
  private heroBatch: UnitBatch | null = null;
  private coverBatch: UnitBatch | null = null;
  private doubles: UnitBatch | null = null;
  private heroKey = '';
  private tier: Tier;
  private width = 1;
  private height = 1;
  private readonly focus = new Vector3();
  private readonly look = new Vector3();
  private dist = 38;
  private punch = 0;
  private settings: Settings;
  /** 0 to 1. How far the scene has moved from the title framing to the play framing. */
  private zoom = 1;
  private face = Math.PI / 2;
  /** Multiplies the pixel ratio. Lowered automatically when frames run long. */
  dynamicScale = 1;

  constructor(canvas: HTMLCanvasElement, settings: Settings, tier: Tier) {
    this.settings = settings;
    this.tier = tier;
    this.renderer = new WebGLRenderer({ canvas, antialias: tier !== 'low', stencil: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.setClearColor('#1c1a33');
    this.renderer.sortObjects = true;
    this.fx = new FxView(tier, enemyLook);
    this.scene.add(this.fx.group);
    this.apply(settings);
  }
  apply(s: Settings): void {
    this.settings = s;
    noFlash.value = s.reduceFlashes ? 1 : 0;
    this.fx.setOptions({ damageNumbers: s.damageNumbers, reduceFlashes: s.reduceFlashes, highContrast: s.highContrast });
    this.resize(this.width, this.height);
  }
  setTier(t: Tier): void {
    if (t === this.tier) return;
    this.tier = t;
    this.scene.remove(this.fx.group);
    this.fx.dispose();
    this.fx = new FxView(t, enemyLook);
    this.scene.add(this.fx.group);
    for (const b of [...this.enemies.values(), this.heroBatch, this.coverBatch, this.doubles]) b?.setShadows(t !== 'low');
    const id = this.stageId;
    this.stageId = null;
    if (id) this.setStage(id);
    this.apply(this.settings);
  }
  resize(w: number, h: number): void {
    this.width = Math.max(1, w); this.height = Math.max(1, h);
    const cap = this.tier === 'high' ? 2 : this.tier === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.max(0.5, Math.min(devicePixelRatio, cap) * (this.settings.resolution / 100) * this.dynamicScale));
    this.renderer.setSize(this.width, this.height, false);
    const aspect = this.width / this.height;
    this.camera.aspect = aspect;
    // Show the same amount of street on every screen: 17 m tall when wide, 16 m across when tall.
    const half = Math.tan((FOV * Math.PI) / 360);
    const tall = 17 * Math.sin(PITCH);
    const byHeight = tall / 2 / half;
    const byWidth = 15.5 / 2 / (half * aspect);
    const maxWidth = 33 / 2 / (half * aspect);
    this.dist = Math.min(Math.max(byHeight, byWidth), Math.max(maxWidth, byWidth));
    this.camera.updateProjectionMatrix();
  }

  /** How far the hero can see over the street, in metres: to either side at the far edge, up the screen and down it. */
  sight(): { x: number; up: number; down: number } {
    const half = (FOV * Math.PI) / 360;
    const high = this.dist * Math.sin(PITCH);
    const back = this.dist * Math.cos(PITCH);
    const far = (high / Math.sin(PITCH - half)) * Math.cos(half);
    return { x: far * Math.tan(half) * this.camera.aspect, up: high / Math.tan(PITCH - half) - back, down: back - high / Math.tan(PITCH + half) };
  }
  setStage(id: StageId): void {
    if (this.stageId === id) return;
    if (this.stage) { this.scene.remove(this.stage.group); this.stage.dispose(); }
    this.stage = new StageView(STAGES[id], this.tier);
    this.scene.add(this.stage.group);
    this.stageId = id;
  }
  setHero(id: HeroId): void {
    if (this.heroKey === id) return;
    this.heroKey = id;
    for (const b of [this.heroBatch, this.coverBatch, this.doubles]) if (b) { this.scene.remove(b.group); b.dispose(); }
    const make = (key: HeroLookKey, n: number, xray?: string): UnitBatch => {
      const b = new UnitBatch(heroLook(key), n, { shadow: this.tier !== 'low', ...(xray ? { xray } : {}) });
      this.scene.add(b.group);
      return b;
    };
    this.heroBatch = make(`${id}:masked`, 2, id === 'courier' ? '#ffd23f' : HEROES[id].color); // their own orange is lost against a striped awning
    this.coverBatch = make(`${id}:cover`, 2, '#f4ecd8');
    this.doubles = make(`${id}:masked`, 14);
  }
  /** New run: forget everything that belonged to the last one. */
  reset(w: World): void {
    this.setStage(w.cfg.stage);
    this.setHero(w.cfg.hero);
    this.scene.remove(this.fx.group);
    this.fx.dispose();
    this.fx = new FxView(this.tier, enemyLook);
    this.scene.add(this.fx.group);
    this.apply(this.settings);
    this.focus.set(0, 0, 0);
    this.look.set(0, 0, 0);
    this.face = w.hero.face;
    this.zoom = 0;
    this.punch = 0;
  }

  handle(e: SimEvent, w: World): void {
    this.fx.handle(e, w);
    if (e.t === 'mask' && e.to === 'masked' && !e.blown) this.punch = Math.min(1, 0.45 + e.banked * 0.03);
    if (e.t === 'mask' && e.to === 'cover') this.punch = -0.5;
    if (e.t === 'bossIn' || (e.t === 'bossDown' && e.final)) this.punch = -1;
  }

  private batchFor(type: number): UnitBatch {
    const have = this.enemies.get(type);
    if (have) return have;
    const id = ENEMY_IDS[type]!;
    const b = new UnitBatch(enemyLook(id), ENEMIES[id].boss ? 4 : 420, { shadow: this.tier !== 'low' });
    this.enemies.set(type, b);
    this.scene.add(b.group);
    return b;
  }

  /** Draws one frame of a run. `alpha` is how far we are between the last two simulation steps. */
  draw(w: World, alpha: number, dt: number, time: number): void {
    atmosphere.uTime.value = time;
    const h = w.hero;
    const hx = lerp(h.px, h.x, alpha);
    const hz = lerp(h.py, h.y, alpha);
    this.face = lerpAngle(this.face, h.face, 1 - Math.exp(-dt * 20));
    this.drawHero(w, hx, hz);
    this.drawEnemies(w, alpha);
    this.moveCamera(w, hx, hz, dt, time);
    atmosphere.uFogAt.value.set(this.look.x, this.look.z - 1, 21, 40);
    const cover = h.identity === 'cover';
    const glow = cover ? 0.06 : 0.3 + Math.max(0, 1 - h.sinceMask * 2.2) * 1.1;
    atmosphere.uLampAt.value[0]!.set(hx, hz, cover ? 4 : 6.5 + Math.max(0, 1 - h.sinceMask * 2) * 6, glow);
    atmosphere.uLampColor.value[0]!.set(cover ? '#a9c4d6' : h.def.accent);
    this.stage?.update(w, hx, hz, Math.min(900, w.clock), dt);
    this.fx.draw(w, alpha, dt);
    this.renderer.render(this.scene, this.camera);
  }

  private drawHero(w: World, x: number, z: number): void {
    const h = w.hero;
    const speed = Math.min(1, Math.hypot(h.vx, h.vy) / 5);
    const down = w.phase === 'lost';
    const cover = h.identity === 'cover';
    // The change itself: one outfit squashes away while the other springs up.
    const swap = Math.min(1, h.sinceMask / 0.22);
    const act = !cover && h.sinceMask < 0.45 ? 1 - h.sinceMask / 0.45 : 0;
    const blink = h.invuln > 0 && h.hurtFlash <= 0 && h.sinceMask > 1 && Math.floor(h.invuln * 14) % 2 === 0 ? 0.6 : 0;
    this.heroBatch?.begin(); this.coverBatch?.begin(); this.doubles?.begin();
    const b = cover ? this.coverBatch : this.heroBatch;
    b?.push(x, 0, z, this.face, h.walked, speed, act, 1, h.hurtFlash * 0.8, 0, down ? 0.35 : 0.4 + swap * 0.6, blink);
    for (const a of w.allies) {
      if (a.kind !== 'substitute' && a.kind !== 'understudy' && a.kind !== 'decoy') continue;
      const hit = a.sinceAttack < 0.25 ? 1 - a.sinceAttack / 0.25 : 0;
      const fade = Math.min(1, a.t * 5, (a.life - a.t) * 4);
      this.doubles?.push(a.x, 0, a.y, a.face, a.walked, a.kind === 'decoy' ? 0 : 0.8, hit, 0.96, 0, 0, Math.max(0.05, fade), 0.75);
    }
    this.heroBatch?.end(); this.coverBatch?.end(); this.doubles?.end();
  }

  private drawEnemies(w: World, alpha: number): void {
    for (const b of this.enemies.values()) b.begin();
    const e = w.enemies;
    const reach = this.dist * 0.75 + 6;
    for (let i = 0; i < e.n; i++) {
      const x = lerp(e.px[i]!, e.x[i]!, alpha);
      const z = lerp(e.py[i]!, e.y[i]!, alpha);
      if (Math.abs(x - this.look.x) > reach || Math.abs(z - this.look.z) > reach) continue;
      const moving = Math.hypot(e.x[i]! - e.px[i]!, e.y[i]! - e.py[i]!) * 60;
      const st = e.state[i] as EState;
      const act = st === EState.Windup ? -1 : st === EState.Act || st === EState.Air ? 1 : 0;
      const frozen = e.freezeT[i]! > 0 ? 1 : e.slow[i]! > 0.4 ? 0.3 : 0;
      this.batchFor(e.type[i]!).push(
        x, e.z[i]!, z, e.face[i]!, e.walked[i]!, frozen === 1 ? 0 : Math.min(1, moving / 2.6), act, e.scale[i]!,
        Math.max(0, e.flash[i]!) * (ENEMIES[ENEMY_IDS[e.type[i]!]!].boss ? 0.5 : 1), frozen, Math.min(1, e.age[i]! / 0.4), 0,
      );
    }
    for (const b of this.enemies.values()) b.end();
  }

  private moveCamera(w: World, x: number, z: number, dt: number, time: number): void {
    const h = w.hero;
    this.zoom = Math.min(1, this.zoom + dt * 1.1);
    this.punch *= Math.exp(-dt * 5);
    const k = 1 - Math.exp(-dt * 7);
    this.focus.x += (x + h.vx * 0.16 - this.focus.x) * k;
    this.focus.z += (z + h.vy * 0.13 - this.focus.z) * k;
    const s = this.fx.shake * this.settings.shake;
    const boss = w.bosses.length > 0 ? 1.1 : 1;
    this.look.set(this.focus.x + Math.sin(time * 61) * s * 0.42, 0.4, this.focus.z + Math.cos(time * 53) * s * 0.36);
    const ease = 1 - (1 - this.zoom) ** 3;
    const cover = h.identity === 'cover' ? 0.955 : 1;
    this.place(this.dist * boss * cover * (1 - this.punch * 0.035) * lerp(0.62, 1, ease));
  }
  private camDist = 0;
  private place(d: number): void {
    this.camDist = this.camDist === 0 ? d : this.camDist + (d - this.camDist) * 0.18;
    const c = this.camera;
    c.position.set(this.look.x, this.look.y + Math.sin(PITCH) * this.camDist, this.look.z + Math.cos(PITCH) * this.camDist);
    c.lookAt(this.look);
  }

  /** The street behind the menus, with the chosen hero waiting in it. `title` leaves room for the logo and the door panel. */
  drawMenu(hero: HeroId, stage: StageId, masked: boolean, clock: number, dt: number, time: number, title: boolean, /** Laid out like a phone on its side. */ flat: boolean): void {
    this.setStage(stage);
    this.setHero(hero);
    atmosphere.uTime.value = time;
    for (const b of this.enemies.values()) { b.begin(); b.end(); }
    const { x, z } = TITLE_SPOT[stage];
    const portrait = this.width < this.height;
    const small = portrait ? this.width < 700 : flat;
    // Where the hero stands on the screen, as fractions of it, and how far the camera is.
    const [across, down, d] = portrait ? [0.5, 0.41, 13] : small ? [0.25, 0.68, 8.6] : [title ? 0.73 : 0.86, 0.55, 9.6];
    this.heroBatch?.begin(); this.coverBatch?.begin(); this.doubles?.begin();
    // Behind a full-screen menu on a phone only a slice of them would show.
    if (title || !small) (masked ? this.heroBatch : this.coverBatch)?.push(x, 0, z, 1.25 + Math.sin(time * 0.5) * 0.12, time * 0.2, 0.06 + Math.sin(time * 0.8) * 0.03, 0, 1);
    this.heroBatch?.end(); this.coverBatch?.end(); this.doubles?.end();
    atmosphere.uFogAt.value.set(x, z - 4, 19, 42);
    atmosphere.uLampAt.value[0]!.set(x + 0.6, z + 0.8, 7, 0.45);
    atmosphere.uLampColor.value[0]!.set('#ffc83d');
    atmosphere.uLampAt.value[1]!.w = 0;
    this.stage?.update(null, x, z, clock, dt);
    this.fx.group.visible = false;
    const pitch = 0.3;
    const c = this.camera;
    c.position.set(x, 0.9 + Math.sin(pitch) * d, z + Math.cos(pitch) * d);
    c.lookAt(x, 0.9, z);
    c.setViewOffset(this.width, this.height, (0.5 - across) * this.width, (0.5 - down) * this.height, this.width, this.height);
    this.camDist = 0;
    this.renderer.render(this.scene, c);
    c.clearViewOffset();
    this.fx.group.visible = true;
  }
  /** Compiles shaders and uploads geometry before the run starts, so the first wave does not stutter. */
  warm(w: World): void {
    for (const [id] of w.stage.waves.flatMap((r) => r.mix)) this.batchFor(ENEMY_IDS.indexOf(id));
    for (const id of ['enforcer', 'thief', 'bomber', 'spotter', w.stage.lieutenant, w.stage.villain] as const) this.batchFor(ENEMY_IDS.indexOf(id));
    for (const b of this.enemies.values()) { b.begin(); b.push(0, -50, 0, 0, 0, 0, 0, 0.01); b.end(); }
    this.renderer.compile(this.scene, this.camera);
  }
  dispose(): void {
    this.renderer.dispose();
  }
}
