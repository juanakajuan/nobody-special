/**
 * Shows one district with the game's camera. Open /stage.html?stage=lantern|interchange|towers|pier
 * Options: &clock=0..900  &x=0 &z=0  &q=low|medium|high  &seed=7  &t=seconds (freeze time)  &walk=1 (keeps walking; with &t it is a still)
 *          &run=1 (a whole night in 60 s)  &dist=1 (camera distance factor)  &figs=0 (no figures)  &menu=1 (no World, title-screen camera)  &info=1
 *          &manual=1 (draws only when window.show(x, z, t) is called, for tests)
 */
import '@fontsource-variable/overpass';
import { LinearSRGBColorSpace, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { atmosphere } from '../src/render/atmosphere';
import { enemyLooks } from '../src/render/models/enemies';
import { heroLooks } from '../src/render/models/heroes';
import { StageView } from '../src/render/stage';
import { UnitBatch, type UnitLook } from '../src/render/units';
import { STAGES } from '../src/sim/data/stages';
import { GEAR_IDS, POWER_IDS, type StageId } from '../src/sim/types';
import { World } from '../src/sim/world';

const q = new URLSearchParams(location.search);
const num = (key: string, or: number): number => (q.has(key) ? Number(q.get(key)) : or);
const isStage = (s: string): s is StageId => s in STAGES;
const wanted = q.get('stage') ?? 'lantern';
const id: StageId = isStage(wanted) ? wanted : 'lantern';
const quality = q.get('q') === 'low' ? 'low' : q.get('q') === 'medium' ? 'medium' : 'high';
const stage = STAGES[id];

const r = new WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true });
r.outputColorSpace = LinearSRGBColorSpace;
r.setPixelRatio(num('dpr', 1));
r.setSize(innerWidth, innerHeight);
r.setClearColor('#1c1a33');
document.body.append(r.domElement);

const PITCH = (48 * Math.PI) / 180;
const FOV = 26;
const half = Math.tan((FOV * Math.PI) / 360);
const camera = new PerspectiveCamera(FOV, innerWidth / innerHeight, 4, 160);
// Same framing as src/render/view.ts.
const dist = Math.min(Math.max((17 * Math.sin(PITCH)) / 2 / half, 15.5 / 2 / (half * camera.aspect)), Math.max(33, 15.5) / 2 / (half * camera.aspect)) * num('dist', 1);

const scene = new Scene();
const view = new StageView(stage, quality);
scene.add(view.group);
const world = q.get('menu') === '1' ? null : new World({ hero: 'courier', stage: id, seed: num('seed', 7), rank: 0, meta: {}, powers: POWER_IDS, gear: GEAR_IDS, daily: false });

// A few figures, to judge whether people stand out from the ground.
const looks: Readonly<Record<string, UnitLook>> = enemyLooks();
const types = stage.waves.flatMap((w) => w.mix.map(([e]) => e)).filter((e, i, a) => a.indexOf(e) === i && looks[e] !== undefined).slice(0, 5);
const figures = q.get('figs') === '0' ? [] : [new UnitBatch(heroLooks()['courier:masked'], 1), ...types.map((e) => new UnitBatch(looks[e], 6))];
for (const b of figures) scene.add(b.group);

const x0 = num('x', 0);
const z0 = num('z', 0);
const still = q.has('t') || !(q.has('walk') || q.has('run') || q.has('live'));
const speed = q.get('walk') === '1' ? 5 : 0;
let last = 0;
let frames = 0;

function frame(now: number): void {
  const t = still ? num('t', 3) : now / 1000;
  const gone = speed * t;
  draw(x0 + (stage.halfW === null ? gone : 0), z0 - (stage.halfW !== null && stage.halfH === null ? gone : 0), t);
  frames++;
  if (still && frames > 3) document.title = 'ready';
  else { if (!still && frames > 20) document.title = 'ready'; requestAnimationFrame(frame); }
}
/** The camera can be held still while the hero moves, to catch anything that appears or goes when a cell boundary is crossed. */
function draw(x: number, z: number, t: number, eyeX = x, eyeZ = z): void {
  const dt = Math.min(0.05, t - last);
  last = t;
  const clock = q.has('run') ? (t * 15) % 900 : num('clock', 0);
  if (world) {
    world.hero.x = x; world.hero.y = z;
    world.phase = 'play';
    world.step({ mx: 0, my: 0, mask: false });
    world.hero.hp = world.stats.maxHp;
    world.events.length = 0;
  }
  atmosphere.uTime.value = t;
  atmosphere.uFogAt.value.set(eyeX, eyeZ - 1, 21, 40);
  view.update(world, x, z, clock, dt);
  figures.forEach((b, i) => {
    b.begin();
    if (i === 0) b.push(x, 0, z, 0.9, t * 3, 0.8, 0, 1);
    else for (let n = 0; n < 5; n++) {
      const a = n * 2.4 + i * 1.3; const d = 3.4 + ((n * 3 + i) % 5) * 1.1;
      const ex = x + Math.cos(a) * d * 1.2; const ez = z + Math.sin(a) * d;
      const at = world?.clamp(ex, ez, 0.5) ?? { x: ex, y: ez };
      b.push(at.x, 0, at.y, Math.atan2(z - at.y, x - at.x), t * 2 + n, 0.7, 0, 1);
    }
    b.end();
  });
  camera.position.set(eyeX, 0.4 + Math.sin(PITCH) * dist, eyeZ + Math.cos(PITCH) * dist);
  camera.lookAt(eyeX, 0.4, eyeZ);
  if (!world && !q.has('manual')) {
    // The title screen, as in drawMenu of src/render/view.ts.
    const tall = innerWidth < innerHeight;
    const d = tall ? 15 : 11.5; const lift = tall ? 1.9 : 0.95; const shift = tall ? 0 : camera.aspect * 1.25;
    camera.position.set(eyeX - shift, lift + Math.sin(0.42) * d, eyeZ + Math.cos(0.42) * d);
    camera.lookAt(eyeX - shift, lift, eyeZ);
    atmosphere.uFogAt.value.set(eyeX, eyeZ - 4, 19, 42);
  }
  r.info.reset();
  r.render(scene, camera);
  if (q.has('info')) document.getElementById('l')!.textContent = `${id} ${clock.toFixed(0)}  calls ${r.info.render.calls - figures.length * 2}  triangles ${r.info.render.triangles}`;
}
await document.fonts.load('800 50px "Overpass Variable"');
r.info.autoReset = false;
declare global { interface Window { show?: typeof draw } }
if (q.has('manual')) { window.show = draw; document.title = 'ready'; } else requestAnimationFrame(frame);
