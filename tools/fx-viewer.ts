/**
 * Effects viewer: a real World, the game camera, a plain floor. Everything below is a query parameter of /fx.html.
 *
 *   power=arcflash,claws   powers to own (default none)      level=1..7 (default 7)   evolved=1
 *   boss=landlord          start this boss                   move=Foundations  only this attack   phase=0|1|2
 *   call=bomb              start this call                   progress=0..1  hold it there
 *   mask=ambush|blown|cover  costume off at 1 s, back on at 1 s + `cover` seconds (default 2.6), or left to be blown
 *   zone=vines             lay this zone 3 m to the right    pickups=1  one of each kind   allies=1  one of each
 *   shots=1                one of every hostile shot
 *   say=evolve,revive      fire these events at 0.5 s, straight at the effects (levelUp evolve bossIn bossDown revive end heal; final=1)
 *   hero=courier stage=lantern seed=7 minutes=0 crowd=40 types=bailiff,mover hp=1 (multiplies enemy health) bot=1 (hero moves by itself)
 *
 * Time. Without any of these it plays live.
 *   t=6                    freeze at 6 s
 *   strip=5,5.1,5.2        several moments side by side      cols=4
 *   on=cast nth=3          measure t and strip from the third event of that type instead of from the start
 *   sheet=powers           one tile per power (add evolved=1, and t or on)
 *
 *   game=1                 the finished game view with the bot playing: t, on, nth, power, boss, minutes, mask=1, perf=1, leak=1 (counts GPU objects over six restarts)
 *
 * Look: zoom=1 mood=dusk|night|dawn quality=low|medium|high numbers=0 reduce=1 contrast=1 perf=1 (prints timings and draw calls)
 */
import '@fontsource-variable/overpass';
import { BoxGeometry, LinearSRGBColorSpace, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from 'three';
import { STAGES } from '../src/sim/data/stages';
import { ENEMIES } from '../src/sim/data/enemies';
import { startBoss } from '../src/sim/bosses';
import { updateCalls } from '../src/sim/calls';
import {
  CALL_IDS, ENEMY_IDS, HERO_IDS, PICKUP_KINDS, POWER_IDS, SHOT_KINDS, STAGE_IDS, ZONE_KINDS, type EnemyId, type PowerId,
} from '../src/sim/types';
import { STEP, World } from '../src/sim/world';
import { ATMOSPHERE_GLSL, atmosphere, setMood, type Mood } from '../src/render/atmosphere';
import { FxView } from '../src/render/fx';
import { dummyLook } from '../src/render/fx/bodies';
import { districtInk, reseed } from '../src/render/fx/palette';
import { bossLooks } from '../src/render/models/bosses';
import { enemyLooks } from '../src/render/models/enemies';
import { heroLooks } from '../src/render/models/heroes';
import { noFlash, UnitBatch, type UnitLook } from '../src/render/units';
import { think } from './bot';

const q = new URLSearchParams(location.search);
const num = (k: string, d: number): number => (q.has(k) ? Number(q.get(k)) : d);
function pick<T extends string>(all: readonly T[], v: string | null, d: T): T {
  return all.find((x) => x === v) ?? d;
}
function pickAll<T extends string>(all: readonly T[], v: string | null): T[] {
  return (v ?? '').split(',').flatMap((s) => all.filter((x) => x === s));
}

const moods: Record<string, Mood> = {
  dusk: { light: '#ffe0b8', shade: '#9a70a4', rim: '#ff9a5c', fog: '#5b3f63', cast: 0.6, dir: [0.6, -0.62, -0.42] },
  night: { light: '#d3dcff', shade: '#6a68b4', rim: '#8fb4ff', fog: '#1d1d3d', cast: 0.65, dir: [0.42, -0.8, -0.4] },
  dawn: { light: '#fff0d0', shade: '#8a6f9a', rim: '#ffd9a0', fog: '#e7a58a', cast: 0.5, dir: [-0.7, -0.5, -0.35] },
};
const grounds: Record<string, string> = { dusk: '#a07c70', night: '#454d78', dawn: '#d0b098' };
const mood = q.get('mood') ?? 'night';
setMood(moods[mood], moods[mood], 0);

const looks: { hero: Record<string, UnitLook>; enemy: Record<string, UnitLook> } = { hero: heroLooks(), enemy: { ...enemyLooks(), ...bossLooks() } };
for (const id of ENEMY_IDS) looks.enemy[id] ??= dummyLook(districtInk(id), ENEMIES[id].height, ENEMIES[id].radius);

const r = new WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true });
r.outputColorSpace = LinearSRGBColorSpace;
r.setPixelRatio(1);
r.setSize(innerWidth, innerHeight);
r.setClearColor('#1c1a33');
document.body.append(r.domElement);
const label = document.getElementById('l')!;
const hex = (s: string): number[] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

/** One world with its own scene. */
class Show {
  readonly world: World;
  readonly scene = new Scene();
  readonly fx: FxView;
  readonly seen: Record<string, number> = {};
  private readonly hero: UnitBatch;
  private readonly civ: UnitBatch;
  private readonly enemies = new Map<number, UnitBatch>();
  private readonly props: Mesh[] = [];
  private propsVersion = -1;
  private readonly mem = { a: 0, t: 0, x: 0, y: 0 };
  private acted = false;
  private look = { x: 0, z: 0 };
  steps = 0;
  cpu = 0;

  constructor(powers: readonly PowerId[]) {
    reseed(num('seed', 7) * 7919);
    const hero = pick(HERO_IDS, q.get('hero'), 'courier');
    const w = new World({ hero, stage: pick(STAGE_IDS, q.get('stage'), 'lantern'), seed: num('seed', 7), rank: 0, meta: {}, powers: POWER_IDS, gear: [], daily: false });
    this.world = w;
    w.powers.length = 0;
    for (const id of powers) {
      for (let i = 0; i < num('level', 7); i++) w.addPower(id);
      const own = w.powers.find((p) => p.id === id);
      if (own && q.get('evolved') === '1') w.evolve(own);
    }
    w.hero.xpNext = 1e9;
    w.nextCall = 1e9;
    w.time = w.clock = num('minutes', 0) * 60;
    w.director.nextSwarm = q.has('wave') ? w.time + 0.5 : 1e9;
    w.director.nextEnforcer = 1e9;
    const types = pickAll(ENEMY_IDS, q.get('types'));
    const mix: readonly EnemyId[] = types.length ? types : STAGES[w.cfg.stage].waves[4].mix.map(([id]) => id);
    const crowd = num('crowd', 40);
    for (let i = 0; i < crowd; i++) {
      const a = i * 2.399;
      const d = 2.6 + 7.5 * Math.sqrt((i + 0.5) / crowd);
      const e = w.spawnEnemy(mix[i % mix.length], Math.cos(a) * d, Math.sin(a) * d * 0.8, { hpMult: num('hp', 1), elite: q.get('elite') === '1' && i % 9 === 0 });
      if (e >= 0) w.enemies.age[e] = 0.5;
    }
    this.setup();
    w.events.length = 0;

    this.fx = new FxView(pick(['low', 'medium', 'high'] as const, q.get('quality'), 'high'), (id) => looks.enemy[id]);
    const reduce = q.get('reduce') === '1';
    noFlash.value = reduce ? 1 : 0;
    this.fx.setOptions({ damageNumbers: q.get('numbers') !== '0', reduceFlashes: reduce, highContrast: q.get('contrast') === '1' });
    this.hero = new UnitBatch(looks.hero[`${hero}:masked`] ?? looks.hero['courier:masked'], 16);
    this.civ = new UnitBatch(looks.hero[`${hero}:cover`] ?? looks.hero['courier:masked'], 2);
    this.scene.add(this.fx.group, this.hero.group, this.civ.group);
    const floor = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new ShaderMaterial({
      uniforms: { ...atmosphere, uC: { value: hex(q.get('ground') ?? grounds[mood]) } },
      vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.0); }',
      fragmentShader: `precision highp float; ${ATMOSPHERE_GLSL} uniform vec3 uC; varying vec3 vW; void main(){ vec2 g = abs(fract(vW.xz * 0.5) - 0.5); float l = step(0.49, max(g.x, g.y)); gl_FragColor = vec4(applyFog(uC * (1.0 - l * 0.07), vW), 1.0); }`,
    }));
    this.scene.add(floor);
  }

  private setup(): void {
    const w = this.world;
    if (q.get('pickups') === '1') PICKUP_KINDS.forEach((k, i) => w.addPickup(k, -6 + i * 1.5, 3, 1));
    if (q.get('allies') === '1') {
      w.addAlly('bodyguard', 2, 1, Infinity, 45, 1.9, 9);
      const d = w.addAlly('drone', -1.5, -1, Infinity, 0, 0, 0); d.z = 1.7;
      const t = w.addAlly('taxi', -9, -3, 99, 60, 1.6, 14); t.vx = 5; t.face = 0;
    }
    const boss = pickAll(ENEMY_IDS, q.get('boss'))[0];
    if (boss) startBoss(w, boss);
    if (q.has('call')) this.startCall();
  }
  /** Calls are drawn at random, so ask until the right one comes up. */
  private startCall(): void {
    const w = this.world;
    const want = pick(CALL_IDS, q.get('call'), 'bomb');
    for (let i = 0; i < 300 && w.call?.id !== want; i++) {
      w.call = null; w.allies.length = 0; w.zones.n = 0; w.nextCall = 0;
      updateCalls(w, 0);
    }
    if (!w.call) return;
    w.hero.x = w.hero.px = w.call.x - 1.2; w.hero.y = w.hero.py = w.call.y + 1.5;
    w.nextCall = 1e9;
  }

  step(): void {
    const w = this.world;
    const time = this.steps * STEP;
    w.hero.hp = w.stats.maxHp;
    let mask = false;
    const mode = q.get('mask');
    const back = 1 + num('cover', 2.6);
    if (mode) {
      w.hero.coverCd = 0;
      if (time >= 1 && !this.acted) { mask = true; this.acted = true; }
      if (mode === 'ambush' && time >= back && w.hero.identity === 'cover') mask = true;
      if (mode === 'blown' && w.hero.identity === 'cover' && time >= back) w.hero.suspicion = 1;
      if (mode === 'ambush' && w.hero.identity === 'cover') w.hero.suspicion = Math.min(w.hero.suspicion, num('suspicion', 0.9));
      if (mode === 'cover' && w.hero.identity === 'cover') w.hero.suspicion = num('suspicion', w.hero.suspicion);
    }
    if (this.steps === 6) this.late();
    const bot = q.get('bot') === '1' ? think(w, { mask: false, skill: 0.9 }, this.mem) : { mx: num('mx', 0), my: num('my', 0), mask: false };
    const phase = num('phase', -1);
    if (phase >= 0) for (const b of w.bosses) for (let i = 0; i < w.enemies.n; i++) if (w.enemies.uid[i] === b.uid) w.enemies.hp[i] = w.enemies.maxHp[i] * [0.9, 0.5, 0.2][phase];
    if (q.get('downed') === '1' && time > 1) for (const b of w.bosses) for (let i = 0; i < w.enemies.n; i++) if (w.enemies.uid[i] === b.uid) w.hurtEnemy(i, 1e9, 'call', { raw: true });
    if (w.call && q.has('progress')) w.call.progress = num('progress', 0.5);
    w.step({ mx: bot.mx, my: bot.my, mask: mask || bot.mask });
    if (w.phase === 'chest') w.closeChest();
    if (w.phase === 'favour') w.chooseFavour(0);
    if (w.phase === 'won') w.goEndless();
    if (this.steps === 30) this.say();
    const want = q.get('move');
    const t0 = performance.now();
    for (const e of w.events) {
      if (e.t === 'bossMove' && want && e.move !== want) {
        for (const b of w.bosses) { b.move = null; b.t = 0; }
        continue;
      }
      this.seen[e.t] = (this.seen[e.t] ?? 0) + 1;
      this.fx.handle(e, w);
    }
    w.events.length = 0;
    this.fx.draw(w, 1, STEP);
    this.cpu += performance.now() - t0;
    this.steps++;
  }
  private say(): void {
    const w = this.world;
    const { x, y } = w.hero;
    const enemy = pickAll(ENEMY_IDS, q.get('boss'))[0] ?? 'landlord';
    for (const what of (q.get('say') ?? '').split(',')) {
      if (what === 'levelUp') w.emit({ t: 'levelUp', level: 5 });
      if (what === 'evolve') w.emit({ t: 'evolve', power: w.powers[0]?.id ?? 'arcflash' });
      if (what === 'bossIn') w.emit({ t: 'bossIn', enemy, x: x + 4, y });
      if (what === 'bossDown') w.emit({ t: 'bossDown', enemy, x: x + 3, y, final: q.get('final') === '1' });
      if (what === 'revive') w.emit({ t: 'revive', x, y });
      if (what === 'end') w.emit({ t: 'end', won: q.get('final') === '1' });
      if (what === 'heal') w.emit({ t: 'heal', x, y, amount: 25 });
    }
  }
  private late(): void {
    const w = this.world;
    const kinds = pickAll(ZONE_KINDS, q.get('zone'));
    kinds.forEach((kind, i) => {
      const x = w.hero.x + (kinds.length > 1 ? (i % 5) * 5.4 - 10.8 : 3.4);
      const y = w.hero.y + (kinds.length > 1 ? Math.floor(i / 5) * 5 - 5 : 0);
      const z = w.addZone(kind, x, y, num('r', 2), num('life', 4), 1, null, q.get('evolved') === '1');
      if (z < 0) return;
      w.zones.len[z] = kind === 'w_line' ? 5 : kind === 'w_cone' ? 0.8 : kind === 'w_ring' ? 1 : 0;
      w.zones.progress[z] = 0.4;
      if (kind === 'w_line') w.zones.x[z] -= 2.5;
    });
    if (q.get('shots') === '1') SHOT_KINDS.filter((k) => k.startsWith('e_')).forEach((k, i) => { w.enemyShot(k, -8 + i * 2, 2.5, -Math.PI / 2, 1.2, 0, 0.32, 30); });
    if (q.has('storm')) for (let i = 0; i < num('storm', 200); i++) w.enemyShot(i % 2 ? 'e_paper' : 'e_ball', 0, 0, i * 0.7, 1 + (i % 9), 0, 0.32, 30);
    if (q.get('spotter') === '1') for (const x of [-6, 6]) { const e = w.spawnEnemy('spotter', x, -2); if (e >= 0) w.enemies.age[e] = 0.5; }
  }

  draw(x: number, y: number, width: number, height: number): void {
    const w = this.world;
    const h = w.hero;
    atmosphere.uTime.value = this.steps * STEP;
    const k = this.steps === 1 ? 1 : 0.12;
    this.look.x += (h.x - this.look.x) * k; this.look.z += (h.y - this.look.z) * k;
    if (q.has('strip') || q.has('t') || q.has('sheet')) { this.look.x = h.x; this.look.z = h.y; }
    if (q.get('eye') === 'boss' && w.bosses[0]) for (let i = 0; i < w.enemies.n; i++) if (w.enemies.uid[i] === w.bosses[0].uid) { this.look.x = w.enemies.x[i]; this.look.z = w.enemies.y[i]; }
    atmosphere.uFogAt.value.set(this.look.x, this.look.z - 1, 21, 40);
    this.hero.begin(); this.civ.begin();
    const cover = h.identity === 'cover';
    (cover ? this.civ : this.hero).push(h.x, 0, h.y, h.face, h.walked, Math.min(1, Math.hypot(h.vx, h.vy) / 5), 0, 1, h.hurtFlash * 0.8);
    for (const a of w.allies) if (a.kind === 'substitute' || a.kind === 'understudy' || a.kind === 'decoy') this.hero.push(a.x, 0, a.y, a.face, a.walked, 0.8, a.sinceAttack < 0.25 ? 1 : 0, 0.96, 0, 0, 1, 0.75);
    this.hero.end(); this.civ.end();
    for (const b of this.enemies.values()) b.begin();
    const e = w.enemies;
    for (let i = 0; i < e.n; i++) {
      const type = e.type[i];
      let b = this.enemies.get(type);
      if (!b) { b = new UnitBatch(looks.enemy[ENEMY_IDS[type]], 420); this.enemies.set(type, b); this.scene.add(b.group); }
      const moving = Math.hypot(e.x[i] - e.px[i], e.y[i] - e.py[i]) * 60;
      b.push(e.x[i], e.z[i], e.y[i], e.face[i], e.walked[i], Math.min(1, moving / 2.6), 0, e.scale[i], e.flash[i], e.freezeT[i] > 0 ? 1 : 0, Math.min(1, e.age[i] / 0.4));
    }
    for (const b of this.enemies.values()) b.end();
    if (this.propsVersion !== w.propsVersion) {
      this.propsVersion = w.propsVersion;
      for (const m of this.props) { this.scene.remove(m); m.geometry.dispose(); }
      this.props.length = 0;
      for (const p of w.liveProps()) {
        const m = new Mesh(new BoxGeometry(p.hw * 2, 0.8, p.hh * 2), stone);
        m.position.set(p.x, 0.4, p.y);
        this.props.push(m); this.scene.add(m);
      }
    }
    const cam = camera;
    cam.aspect = width / height;
    const half = Math.tan((26 * Math.PI) / 360);
    const pitch = (48 * Math.PI) / 180;
    const d = (17 * Math.sin(pitch)) / 2 / half / num('zoom', 1);
    const s = q.get('still') === '1' ? 0 : this.fx.shake;
    const lx = this.look.x + num('ox', 0) + Math.sin(this.steps * 1.7) * s * 0.42;
    const lz = this.look.z + num('oy', 0) + Math.cos(this.steps * 1.3) * s * 0.36;
    cam.position.set(lx, 0.4 + Math.sin(pitch) * d, lz + Math.cos(pitch) * d);
    cam.lookAt(lx, 0.4, lz);
    cam.updateProjectionMatrix();
    const top = innerHeight - y - height;
    r.setViewport(x, top, width, height);
    r.setScissor(x, top, width, height);
    r.setScissorTest(true);
    r.render(this.scene, cam);
  }
  dispose(): void {
    this.fx.dispose();
    for (const b of [this.hero, this.civ, ...this.enemies.values()]) b.dispose();
  }
}
const camera = new PerspectiveCamera(26, 1, 4, 160);
const stone = new ShaderMaterial({
  vertexShader: 'varying float vY; void main(){ vY = normal.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'precision highp float; varying float vY; void main(){ gl_FragColor = vec4(mix(vec3(0.20,0.21,0.36), vec3(0.33,0.36,0.55), step(0.5, vY)), 1.0); }',
});

/** Draw calls that belong to the effects alone. */
function fxCalls(s: Show): number {
  const hidden = s.scene.children.filter((c) => c !== s.fx.group && c.visible);
  for (const c of hidden) c.visible = false;
  r.render(s.scene, camera);
  const n = r.info.render.calls;
  for (const c of hidden) c.visible = true;
  r.render(s.scene, camera);
  return n;
}

const LIMIT = 60 * 90;
/** Advances until `t` seconds after the chosen event (or after the start). */
function runTo(s: Show, t: number, anchor: { at: number }): void {
  const on = q.get('on');
  while (on && anchor.at < 0 && s.steps < LIMIT) {
    s.step();
    if ((s.seen[on] ?? 0) >= num('nth', 1)) anchor.at = s.steps - 1;
  }
  const goal = Math.max(0, anchor.at) + Math.round(t / STEP);
  while (s.steps <= goal && s.steps < LIMIT) s.step();
}
function tag(text: string, x: number, y: number): void {
  const d = document.createElement('div');
  d.textContent = text;
  d.style.cssText = `position:fixed;left:${x + 6}px;top:${y + 4}px;color:#fff;font:12px monospace;text-shadow:0 1px 2px #000`;
  document.body.append(d);
}

/** The finished game view, played by the bot: the last word on how effects sit in a real street. */
async function playGame(powers: readonly PowerId[]): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100vw;height:100vh';
  r.domElement.replaceWith(canvas);
  const { GameView } = await import('../src/render/view');
  const { newProfile } = await import('../src/meta/profile');
  const settings = { ...newProfile().settings, reduceFlashes: q.get('reduce') === '1', highContrast: q.get('contrast') === '1' };
  await document.fonts.load('900 60px "Overpass Variable"', '0123456789+');
  const born = performance.now();
  const view = new GameView(canvas, settings, pick(['low', 'medium', 'high'] as const, q.get('quality'), 'high'));
  const built = performance.now() - born;
  view.resize(innerWidth, innerHeight);
  const w = new World({ hero: pick(HERO_IDS, q.get('hero'), 'courier'), stage: pick(STAGE_IDS, q.get('stage'), 'lantern'), seed: num('seed', 7), rank: 0, meta: {}, powers: POWER_IDS, gear: [], daily: false });
  for (const id of powers) for (let i = 0; i < num('level', 7); i++) w.addPower(id);
  w.time = w.clock = num('minutes', 0) * 60;
  const t0 = performance.now();
  view.reset(w);
  const reset = performance.now() - t0;
  view.warm(w);
  const boss = pickAll(ENEMY_IDS, q.get('boss'))[0];
  const mem = { a: 0, t: 0, x: 0, y: 0 };
  const on = q.get('on');
  let left = Math.round(num('t', 20) / STEP);
  let seen = 0;
  for (let i = 0; i < LIMIT && left > 0; i++) {
    if (boss && i === 60) startBoss(w, boss);
    w.hero.hp = w.stats.maxHp;
    w.step(think(w, { mask: q.has('mask'), skill: 0.9 }, mem));
    if (w.phase === 'draft') w.choose(0);
    if (w.phase === 'chest') w.closeChest();
    if (w.phase === 'favour') w.chooseFavour(0);
    for (const e of w.events) {
      if (e.t === on && (on !== 'mask' || (e.t === 'mask' && e.to === 'masked'))) seen++;
      view.handle(e, w);
    }
    w.events.length = 0;
    view.draw(w, 1, STEP, i * STEP);
    if (!on || seen >= num('nth', 1)) left--;
  }
  if (q.get('perf') === '1') label.textContent = `build ${built.toFixed(0)} ms  reset ${reset.toFixed(0)} ms  calls ${view.renderer.info.render.calls}  triangles ${view.renderer.info.render.triangles}  enemies ${w.enemies.n}`;
  if (q.get('leak') === '1') {
    const count = (): string => `${view.renderer.info.memory.geometries} geometries, ${view.renderer.info.memory.textures} textures, ${view.renderer.info.programs?.length ?? 0} programs`;
    const seenAt: string[] = [];
    for (let i = 0; i < 6; i++) { view.reset(w); view.draw(w, 1, STEP, i); seenAt.push(count()); }
    label.textContent = `after restarts:\n${seenAt.join('\n')}`;
  }
  document.title = 'ready';
}

const powers = pickAll(POWER_IDS, q.get('power'));
await document.fonts.ready;
if (q.get('game') === '1') {
  await playGame(powers);
} else if (q.get('sheet') === 'powers') {
  const list = powers.length ? powers : POWER_IDS;
  const cols = num('cols', 6);
  const rows = Math.ceil(list.length / cols);
  const tw = Math.floor(innerWidth / cols);
  const th = Math.floor(innerHeight / rows);
  list.forEach((id, i) => {
    const s = new Show([id]);
    runTo(s, num('t', 2), { at: q.has('on') ? -1 : 0 });
    const x = (i % cols) * tw;
    const y = Math.floor(i / cols) * th;
    s.draw(x, y, tw - 2, th - 2);
    tag(id, x, y);
    s.dispose();
  });
  setTimeout(() => { document.title = 'ready'; }, 60);
} else if (q.has('strip') || q.has('t')) {
  const times = (q.get('strip') ?? q.get('t') ?? '0').split(',').map(Number);
  const cols = num('cols', Math.min(times.length, 4));
  const rows = Math.ceil(times.length / cols);
  const tw = Math.floor(innerWidth / cols);
  const th = Math.floor(innerHeight / rows);
  const s = new Show(powers);
  s.fx.draw(s.world, 1, 0);
  // Let the number font arrive before anything is drawn with it.
  await document.fonts.load('900 60px "Overpass Variable"', '0123456789+');
  await new Promise((done) => setTimeout(done, 30));
  const anchor = { at: q.has('on') ? -1 : 0 };
  times.forEach((t, i) => {
    runTo(s, t, anchor);
    const x = (i % cols) * tw;
    const y = Math.floor(i / cols) * th;
    s.draw(x, y, tw - (times.length > 1 ? 2 : 0), th - (times.length > 1 ? 2 : 0));
    if (times.length > 1) tag(`${t}s`, x, y);
  });
  if (q.get('perf') === '1') label.textContent = `\n\nfx calls ${fxCalls(s)}  all calls ${r.info.render.calls}  triangles ${r.info.render.triangles}  fx cpu ${(s.cpu / s.steps).toFixed(3)} ms/frame  enemies ${s.world.enemies.n} shots ${s.world.shots.n} zones ${s.world.zones.n}`;
  setTimeout(() => { document.title = 'ready'; }, 60);
} else {
  const s = new Show(powers);
  let last = performance.now();
  let acc = 0;
  const frame = (now: number): void => {
    acc += Math.min(0.1, (now - last) / 1000) * num('slow', 1);
    last = now;
    while (acc >= STEP) { s.step(); acc -= STEP; }
    s.draw(0, 0, innerWidth, innerHeight);
    label.textContent = `calls ${r.info.render.calls}  fx cpu ${(s.cpu / Math.max(1, s.steps)).toFixed(3)} ms`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.title = 'ready';
}
