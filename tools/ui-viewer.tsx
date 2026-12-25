/**
 * The interface on its own, with a fake App: a real World played by the bot, and a well-used save.
 *
 *   /ui.html?screen=title|select|flat|milestones|codex|records|settings|credits|run
 *   /ui.html?screen=run&state=play|cover|ready|call|boss|draft|draft4|favour|chest|loot|evolve|won|outcome|lost|pause|hint
 *   &device=keyboard|gamepad|touch  &save=rich|new  &hero=nurse  &stage=pier  &scale=1  &left=1  &tab=<n>
 *   &live=1 keeps the night running after the state is reached. &me=1 lets you play instead of the bot.
 *
 * Sets document.title to 'ready' when there is something to look at.
 */
import { signal } from '@preact/signals';
import { LinearSRGBColorSpace, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import type { App, Device, Nav, RunOutcome, Screen, Selection } from '../src/app/api';
import { MILESTONE_IDS } from '../src/meta/milestones';
import { exportCode, importCode, newProfile, type Profile } from '../src/meta/profile';
import { dailyConfig, dayKey, recordRun, runConfig } from '../src/meta/record';
import { SHOP, shopPrice } from '../src/meta/shop';
import { atmosphere, setMood, type Mood } from '../src/render/atmosphere';
import { enemyLooks } from '../src/render/models/enemies';
import { bossLooks } from '../src/render/models/bosses';
import { heroLooks } from '../src/render/models/heroes';
import { UnitBatch, type UnitLook } from '../src/render/units';
import { FAVOUR_IDS } from '../src/sim/data/favours';
import { ENEMY_IDS, GEAR_IDS, HERO_IDS, POWER_IDS, STAGE_IDS, type EnemyId } from '../src/sim/types';
import { STEP, World } from '../src/sim/world';
import { mountUi } from '../src/ui/index';
import { NAV_KEYS } from '../src/ui/words';
import { think } from './bot';

const q = new URLSearchParams(location.search);
const pick = <T extends string>(v: string | null, all: readonly T[], d: T): T => all.find((x) => x === v) ?? d;
const SCREENS = ['title', 'select', 'flat', 'milestones', 'codex', 'records', 'settings', 'credits', 'run'] as const satisfies readonly Screen[];
const STATES = ['play', 'cover', 'ready', 'call', 'boss', 'draft', 'draft4', 'favour', 'chest', 'loot', 'evolve', 'won', 'outcome', 'lost', 'pause', 'hint'] as const;
const state = pick(q.get('state'), STATES, 'play');
const heroId = pick(q.get('hero'), HERO_IDS, 'courier');
const stageId = pick(q.get('stage'), STAGE_IDS, 'lantern');
const DAY = 86_400_000;

// ---- a save with some history ----
function richProfile(): Profile {
  const p = newProfile();
  p.wages = 612;
  p.shop = { dumbbells: 3, kettle: 2, mattress: 4, plasters: 1, wardrobe: 1, trainers: 2, hoover: 4, jar: 2, mirror: 1, curtains: 2, answerphone: 2, calendar: 1, shredder: 1 };
  p.milestones = MILESTONE_IDS.filter((_, i) => i < 9 || i % 3 === 0 || i === 13 || i === 14).filter((id) => id !== 'cat' && id !== 'dawn4' && !['rank6', 'rank10', 'millionaire', 'endless'].includes(id));
  p.fresh = p.milestones.slice(-3);
  p.mastery = { courier: 5200, electrician: 1900, crossing: 700, nurse: 320, florist: 90 };
  p.beaten = { lantern: 4, interchange: 1, towers: 0 };
  p.winners = ['courier', 'electrician', 'nurse'];
  p.cats = 1;
  p.seen = { enemies: Object.fromEntries(ENEMY_IDS.filter((_, i) => i < 22 || i === 24 || i === 25 || i === 26).map((id, i) => [id, Math.round(4200 / (i + 1))])), powers: POWER_IDS.filter((_, i) => i % 5 !== 3), evolved: ['slipstream', 'arcflash', 'orbit', 'discs'], gear: GEAR_IDS.filter((_, i) => i % 6 !== 4), favours: FAVOUR_IDS.filter((_, i) => i % 3 !== 1) };
  p.totals = { runs: 34, wins: 9, kills: 41_208, time: 21_640, wages: 7930, ambushes: 402, ambushKills: 5211, blown: 37, calls: 61, evolutions: 22, bosses: 41, chests: 118, props: 760, coverTime: 1710, bestAmbush: 18_402, longest: 1031 };
  const now = Date.now();
  p.history = Array.from({ length: 9 }, (_, i) => ({
    hero: HERO_IDS[(i * 3) % 5] ?? 'courier', stage: STAGE_IDS[i % 3] ?? 'lantern', rank: (i * 2) % 5, won: i % 3 === 0, daily: i === 2, time: i % 3 === 0 ? 934 : 260 + i * 63, level: 14 + ((i * 7) % 23), kills: 900 + i * 337, wages: 180 + i * 41, at: now - i * DAY * 0.7,
    powers: POWER_IDS.slice(i, i + 5).map((id, k) => ({ id, level: 7 - k, evolved: k === 0 && i % 2 === 0, dealt: 40_000 / (k + 1) })), gear: GEAR_IDS.slice(i, i + 4).map((id, k) => ({ id, level: 1 + (k % 5) })), favours: FAVOUR_IDS.slice(i, i + 2),
  }));
  for (let i = 0; i < 4; i++) p.daily[dayKey(now - i * DAY)] = { kills: 1400 + i * 211 - (i % 2) * 600, time: 500 + i * 140, won: i === 3 };
  p.tutorial = { moved: true, masked: true, revealed: true };
  return p;
}
const saved = q.get('save') === 'new' || state === 'hint' ? newProfile() : richProfile();
saved.settings.uiScale = Number(q.get('scale') ?? 1);
saved.settings.leftHanded = q.has('left');
saved.settings.showFps = q.has('fps');

// ---- portraits and a rough street behind the interface ----
const looks: Record<string, UnitLook> = { ...enemyLooks(), ...bossLooks(), ...heroLooks() };
const spare = looks['courier:masked'];
if (!spare) throw new Error('No courier model');
const lookOf = (key: string): UnitLook => looks[key] ?? spare;
const DUSK: Mood = { light: '#ffe0b8', shade: '#9a70a4', rim: '#ff9a5c', fog: '#5b3f63', cast: 0.6, dir: [0.6, -0.62, -0.42] };
const NIGHT_MOOD: Mood = { light: '#d3dcff', shade: '#6a68b4', rim: '#8fb4ff', fog: '#1d1d3d', cast: 0.65, dir: [0.42, -0.8, -0.4] };

const shotCanvas = document.createElement('canvas');
const shot = new WebGLRenderer({ canvas: shotCanvas, antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true });
shot.outputColorSpace = LinearSRGBColorSpace;
shot.setSize(640, 720, false);
const portraits = new Map<string, string>();
function portrait(kind: 'hero' | 'cover' | 'enemy', id: string): string {
  const key = kind === 'enemy' ? id : `${id}:${kind === 'hero' ? 'masked' : 'cover'}`;
  const old = portraits.get(key);
  if (old) return old;
  const look = lookOf(key);
  const batch = new UnitBatch(look, 1, { shadow: false, side: 2 });
  const s = new Scene();
  s.add(batch.group);
  setMood(DUSK, DUSK, 0);
  atmosphere.uFogAt.value.set(0, 0, 900, 1000);
  look.geometry.computeBoundingBox();
  const b = look.geometry.boundingBox;
  const tall = b ? Math.max(b.max.y, (b.max.z - b.min.z) * 1.15, (b.max.x - b.min.x) * 1.1) : 2;
  const cam = new PerspectiveCamera(20, 320 / 360, 0.1, 100);
  const far = (tall * 1.12) / 2 / Math.tan((10 * Math.PI) / 180);
  cam.position.set(0, tall * 0.5 + far * 0.2, far);
  cam.lookAt(0, (b?.max.y ?? 2) * 0.5, 0);
  batch.begin(); batch.push(0, 0, 0, Math.PI / 2 - 0.4, 0, 0, 0, 1); batch.end();
  shot.setClearColor(0, 0);
  shot.render(s, cam);
  const url = shotCanvas.toDataURL('image/png');
  portraits.set(key, url);
  batch.dispose();
  return url;
}

const street = document.getElementById('street');
if (!(street instanceof HTMLCanvasElement)) throw new Error('No canvas');
const gl = new WebGLRenderer({ canvas: street, antialias: true, stencil: true });
gl.outputColorSpace = LinearSRGBColorSpace;
const scene = new Scene();
const ground = new Mesh(new PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#b98f7c' }));
scene.add(ground);
const stripes = new Mesh(new PlaneGeometry(300, 0.5).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#a57c6b' }));
stripes.position.set(0, 0.01, -4);
scene.add(stripes);
const cam = new PerspectiveCamera(26, 1, 1, 400);
const batches = new Map<string, UnitBatch>();
const batchFor = (key: string): UnitBatch => {
  let b = batches.get(key);
  if (!b) { b = new UnitBatch(lookOf(key), 600); batches.set(key, b); scene.add(b.group); }
  return b;
};
function draw(t: number): void {
  const w = world.value;
  gl.setSize(innerWidth, innerHeight, false);
  gl.setPixelRatio(1);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  atmosphere.uTime.value = t / 1000;
  const playing = w !== null && screen.value === 'run';
  const mood = playing && w.clock > 150 ? NIGHT_MOOD : DUSK;
  setMood(mood, mood, 0);
  ground.material.color.set(mood === DUSK ? '#b98f7c' : '#4d5684');
  stripes.material.color.set(mood === DUSK ? '#a57c6b' : '#434b75');
  for (const b of batches.values()) b.begin();
  const at = playing ? w.hero : { x: 0, y: 0 };
  const dist = playing ? (cam.aspect < 1 ? 38 : 32) : 9;
  const side = playing || cam.aspect < 1 ? 0 : innerHeight < 540 ? 1.9 : -1.9;
  ground.position.set(at.x, 0, at.y);
  stripes.position.set(at.x, 0.01, Math.round(at.y / 12) * 12 - 4);
  cam.position.set(at.x + side, playing ? dist * 0.74 : 3.4, at.y + (playing ? dist * 0.67 : dist));
  cam.lookAt(at.x + side, playing ? 0.6 : cam.aspect < 1 ? 0.2 : 0.95, at.y);
  atmosphere.uFogAt.value.set(at.x, at.y, 24, 44);
  if (playing) {
    const h = w.hero;
    batchFor(`${h.def.id}:${h.identity === 'masked' ? 'masked' : 'cover'}`).push(h.x, 0, h.y, h.face, h.walked, 1, 0, 1);
    for (let i = 0; i < w.enemies.n; i++) batchFor(ENEMY_IDS[w.enemies.type[i] ?? 0] ?? 'bailiff').push(w.enemies.x[i] ?? 0, w.enemies.z[i] ?? 0, w.enemies.y[i] ?? 0, w.enemies.face[i] ?? 0, w.enemies.walked[i] ?? 0, 1, 0, w.enemies.scale[i] ?? 1);
  } else batchFor(`${selection.value.hero}:masked`).push(0, 0, 0, Math.PI / 2 - 0.35, 0, 0, 0, 1);
  for (const b of batches.values()) b.end();
  gl.render(scene, cam);
}

// ---- the fake app ----
const first = pick(q.get('screen'), SCREENS, 'title');
const screen = signal<Screen>(first);
const profile = signal<Profile>(saved);
const selection = signal<Selection>({ hero: heroId, stage: stageId, rank: saved.beaten[stageId] === undefined ? 0 : 3 });
const device = signal<Device>(pick(q.get('device'), ['keyboard', 'gamepad', 'touch'] as const, matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard'));
const world = signal<World | null>(null);
const beat = signal(0);
const paused = signal(false);
const outcome = signal<RunOutcome | null>(null);
const fps = signal(60);
const mem = { a: 0.4, t: 0, x: 0, y: 0 };
const input = { x: 0, y: 0, mask: false };
const listeners = new Set<(n: Nav) => void>();
const emit = (n: Nav): void => { for (const f of [...listeners]) f(n); };
let mine = q.has('me') || device.value === 'touch' && q.has('live');
let running = q.has('live') || q.has('me');

const change = (f: (p: Profile) => void): void => {
  const next = structuredClone(profile.value);
  f(next);
  profile.value = next;
};
function begin(w: World): void {
  world.value = w;
  outcome.value = null;
  paused.value = false;
  screen.value = 'run';
  beat.value++;
}
const finish = (won: boolean): void => {
  const w = world.value;
  if (!w) return;
  change((p) => { outcome.value = { world: w, won, wonOnce: won || w.endless, reward: recordRun(p, w, won || w.endless, 0, Date.now()) }; });
  beat.value++;
};
const start = (): void => {
  const s = selection.value;
  running = true;
  begin(new World(runConfig(profile.value, s.hero, s.stage, s.rank, Date.now() | 0)));
};
const app: App = {
  screen, profile, selection, device, world, beat, paused, dawn: signal(true), outcome, fps,
  canSave: signal(!q.has('nosave')),
  startRun: start,
  startDaily: () => { running = true; begin(new World(dailyConfig(Date.now()))); },
  keepGoing: () => { world.value?.goEndless(); running = true; beat.value++; },
  endRun: () => finish(world.value?.phase === 'won'),
  leaveRun: (to) => { world.value = null; outcome.value = null; screen.value = to; },
  retry: start,
  touched: () => { beat.value++; },
  buy: (id) => {
    const have = profile.value.shop[id] ?? 0;
    const price = shopPrice(SHOP[id], have);
    if (have >= SHOP[id].max || profile.value.wages < price) return false;
    change((p) => { p.wages -= price; p.shop[id] = have + 1; });
    return true;
  },
  refund: () => change((p) => {
    for (const [id, n] of Object.entries(p.shop)) { const item = Object.values(SHOP).find((s) => s.id === id); if (item) for (let i = 0; i < n; i++) p.wages += shopPrice(item, i); }
    p.shop = {};
  }),
  clearFresh: () => { if (profile.value.fresh.length > 0) change((p) => { p.fresh = []; }); },
  setSettings: (patch) => change((p) => { p.settings = { ...p.settings, ...patch }; }),
  rebind: (action, code) => change((p) => {
    for (const a of ['up', 'down', 'left', 'right', 'mask', 'pause'] as const) p.settings.keys[a] = p.settings.keys[a].filter((k) => k !== code);
    p.settings.keys[action] = [code, ...p.settings.keys[action]].slice(0, 2);
  }),
  exportSave: () => exportCode(profile.value),
  importSave: (code) => { const p = importCode(code); if (p) profile.value = p; return p !== null; },
  resetSave: () => { profile.value = newProfile(); },
  portrait,
  sound: (name) => { if (q.has('log')) console.log('sound', name); },
  onNav: (f) => { listeners.add(f); return () => listeners.delete(f); },
  toggleFullscreen: () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen(); },
  touchMove: (x, y) => { input.x = x; input.y = y; },
  touchMask: () => { input.mask = true; },
};

// ---- keyboard and pad ----
const held = new Set<string>();
addEventListener('keydown', (e) => {
  held.add(e.code);
  if (!device.peek().startsWith('k')) device.value = 'keyboard';
  const keys = profile.value.settings.keys;
  const live = screen.value === 'run' && !paused.value && !outcome.value && world.value?.phase === 'play';
  if (live) {
    if (e.repeat) return;
    if (keys.pause.includes(e.code)) { paused.value = true; return; }
    if (keys.mask.includes(e.code)) input.mask = true;
    return;
  }
  for (const n of Object.keys(NAV_KEYS) as Nav[]) if (NAV_KEYS[n].includes(e.code) && !(e.repeat && !['up', 'down', 'left', 'right'].includes(n))) { emit(n); return; }
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('pointerdown', (e) => { device.value = e.pointerType === 'touch' ? 'touch' : 'keyboard'; });
const PAD_BUTTONS: readonly (readonly [number, Nav])[] = [[0, 'ok'], [1, 'back'], [2, 'alt2'], [3, 'alt1'], [4, 'tabLeft'], [5, 'tabRight'], [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']];
const padWas = new Set<number>();
function readPad(): void {
  const pad = navigator.getGamepads().find((g) => g !== null);
  if (!pad) return;
  for (const [i, n] of PAD_BUTTONS) {
    const on = pad.buttons[i]?.pressed ?? false;
    if (on && !padWas.has(i)) { device.value = 'gamepad'; if (world.value?.phase === 'play' && !paused.value && !outcome.value && screen.value === 'run') { if (i === 0) input.mask = true; } else emit(n); }
    if (on) padWas.add(i); else padWas.delete(i);
  }
}

// ---- getting a night into the state asked for ----
const bot = { mask: true, skill: 0.95 };
function step(w: World, own: boolean): void {
  if (w.phase !== 'play') return;
  const down = (a: 'up' | 'down' | 'left' | 'right'): number => (profile.value.settings.keys[a].some((k) => held.has(k)) ? 1 : 0);
  w.step(own ? { mx: down('right') - down('left') + input.x, my: down('down') - down('up') + input.y, mask: input.mask } : think(w, bot, mem));
  input.mask = false;
  w.events.length = 0;
}
/** Plays on without a screen, answering every choice with the first card, until `done`. */
function skipTo(w: World, done: () => boolean, limit = 30_000): void {
  for (let i = 0; i < limit && !done(); i++) {
    if (w.phase === 'draft') w.choose(0);
    else if (w.phase === 'favour') w.chooseFavour(0);
    else if (w.phase === 'chest') w.closeChest();
    else if (w.phase === 'play') { w.hero.hp = Math.max(w.hero.hp, w.stats.maxHp * 0.62); step(w, false); }
    else return;
  }
}
function prepare(w: World): void {
  if (state === 'hint') { skipTo(w, () => w.time > Number(q.get('at') ?? 0.2)); return; }
  skipTo(w, () => w.time > 40);
  for (const id of ['arcflash', 'orbit', 'cartoss', 'discs'] as const) w.addPower(id);
  for (const id of ['sneakers', 'gym', 'thermos'] as const) w.addGear(id);
  const own = w.powers[0];
  if (own) while (own.level < 7) w.addPower(own.id);
  for (let i = 0; i < 3; i++) w.addPower('arcflash');
  w.addPower('orbit'); w.addGear('gym'); w.addGear('gym');
  skipTo(w, () => w.time > 62 && w.phase === 'play');
  w.tally.wages += 83;
  const jump = (t: number): void => { w.time = t; w.clock = t; w.nextCall = Math.max(w.nextCall, t + 60); };
  const open = (p: World['phase']): void => { for (let i = 0; i < 400 && w.phase !== p; i++) { if (w.phase === 'play') step(w, false); else if (w.phase === 'draft') w.choose(0); else if (w.phase === 'favour') w.chooseFavour(0); else if (w.phase === 'chest') w.closeChest(); } };
  switch (state) {
    case 'draft': case 'draft4':
      jump(230);
      w.rerolls = 3; w.banishes = 1; w.skips = 0;
      w.pendingLevels = 1; open('draft');
      if (state === 'draft4') w.draft = [{ type: 'power', id: 'slipstream', level: 6, pair: false }, { type: 'gear', id: 'cord', level: 1, pair: true }, { type: 'power', id: 'forcefield', level: 1, pair: false }, { type: 'cash', amount: 25 }];
      break;
    case 'favour': jump(320); w.director.bossesSent = 1; w.pendingFavours = 1; open('favour'); break;
    case 'chest': case 'loot': w.pendingChests = 1; { const o = w.powers[0]; if (o) o.evolved = true; } open('chest');
      if (state === 'loot') w.chest = { prizes: [{ type: 'power', id: 'orbit', level: 4 }, { type: 'gear', id: 'gym', level: 3 }, { type: 'power', id: 'arcflash', level: 5 }, { type: 'cash', amount: 25 }, { type: 'power', id: 'discs', level: 2 }], cash: 41 };
      break;
    case 'evolve': w.pendingChests = 1; open('chest'); break;
    case 'boss': jump(299); w.nextCall = 9999; skipTo(w, () => w.bosses.length > 0 && w.clock > 302); break;
    case 'call': w.nextCall = w.time; skipTo(w, () => w.call !== null && Math.hypot(w.call.x - w.hero.x, w.call.y - w.hero.y) > 13); break;
    case 'cover': jump(410); w.director.bossesSent = 1; skipTo(w, () => w.time > 425 && w.hero.identity === 'cover' && w.hero.suspicion > 0.4 && w.powers.reduce((n, p) => n + Math.floor(p.bank), 0) >= 9); break;
    case 'ready': jump(410); w.director.bossesSent = 1; skipTo(w, () => w.time > 425 && w.hero.identity === 'masked' && w.hero.coverCd <= 0); break;
    case 'pause': jump(410); w.director.bossesSent = 1; { const o = w.powers[0]; if (o) w.evolve(o); } w.addFavour('encore'); w.addFavour('potluck'); skipTo(w, () => w.time > 470 && w.phase === 'play'); break;
    case 'won': case 'outcome': case 'lost': jump(450); w.director.bossesSent = 1; { const o = w.powers[0]; if (o) w.evolve(o); } skipTo(w, () => w.time > 520 && w.phase === 'play');
      if (state === 'lost') { w.phase = 'lost'; break; }
      jump(900); w.phase = 'won'; w.tally.bossKills = 3; break;
    default: jump(150); skipTo(w, () => w.time > 170 && w.hero.identity === 'masked' && w.hero.coverCd > 1 && w.phase === 'play'); break;
  }
}

let last = performance.now();
let debt = 0;
let wasPhase = '';
function frame(now: number): void {
  requestAnimationFrame(frame);
  readPad();
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  fps.value = Math.round(0.9 * fps.value + 0.1 / Math.max(0.001, dt));
  const w = world.value;
  if (w && running && !paused.value && !outcome.value) {
    debt += dt;
    while (debt > STEP) { debt -= STEP; step(w, mine); }
    if (w.phase === 'lost') finish(false);
    if (w.phase !== wasPhase) beat.value++;
    wasPhase = w.phase;
  }
  draw(now);
}

if (first === 'run') {
  const cfg = runConfig(profile.value, heroId, stageId, selection.value.rank, 11);
  const w = new World(cfg);
  prepare(w);
  begin(w);
  wasPhase = w.phase;
  if (state === 'pause') paused.value = true;
  if (state === 'outcome') finish(true);
  if (state === 'lost') finish(false);
}
const root = document.getElementById('ui');
if (!root) throw new Error('No #ui');
mountUi(root, app);
addEventListener('pointerdown', () => { if (q.has('me')) mine = true; });
requestAnimationFrame(frame);
const tab = Number(q.get('tab') ?? 0);
void document.fonts.ready.then(() => {
  for (let i = 0; i < tab; i++) setTimeout(() => emit('tabRight'), i * 60);
  setTimeout(() => { document.title = 'ready'; }, Number(q.get('wait') ?? 900));
});
/** For poking at the interface from a test. */
declare global { interface Window { viewer: { app: App; emit: (n: Nav) => void; enemy: (id: EnemyId) => string } } }
window.viewer = { app, emit, enemy: (id) => portrait('enemy', id) };
