/**
 * Contact sheet for models. Open /viewer.html?set=heroes (or enemies, bosses, props, shots, pickups).
 * Options: &only=courier,nurse  &mood=dusk|night|dawn  &turn=0..6.28  &act=-1..1  &speed=0..1  &t=seconds  &zoom=1  &cols=6
 * The sheet uses the same camera angle and shader as the game, so what you see is what ships.
 */
import { BufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer, LinearSRGBColorSpace } from 'three';
import { ATMOSPHERE_GLSL, atmosphere, setMood, type Mood } from '../src/render/atmosphere';
import { UnitBatch, type UnitLook } from '../src/render/units';

const q = new URLSearchParams(location.search);
const moods: Record<string, Mood> = {
  dusk: { light: '#ffe0b8', shade: '#9a70a4', rim: '#ff9a5c', fog: '#5b3f63', cast: 0.6, dir: [0.6, -0.62, -0.42] },
  night: { light: '#d3dcff', shade: '#6a68b4', rim: '#8fb4ff', fog: '#1d1d3d', cast: 0.65, dir: [0.42, -0.8, -0.4] },
  dawn: { light: '#fff0d0', shade: '#8a6f9a', rim: '#ffd9a0', fog: '#e7a58a', cast: 0.5, dir: [-0.7, -0.5, -0.35] },
};
const grounds: Record<string, string> = { dusk: '#b98f7c', night: '#4d5684', dawn: '#d6b79b' };
const mood = q.get('mood') ?? 'dusk';
setMood(moods[mood]!, moods[mood]!, 0);

type Sets = Record<string, () => Promise<Record<string, UnitLook>>>;
const sets: Sets = {
  heroes: async () => (await import('../src/render/models/heroes')).heroLooks(),
  enemies: async () => (await import('../src/render/models/enemies')).enemyLooks(),
  bosses: async () => (await import('../src/render/models/bosses')).bossLooks(),
  props: async () => (await import('../src/render/models/props')).propLooks(),
  shots: async () => (await import('../src/render/models/shots')).shotLooks(),
  pickups: async () => (await import('../src/render/models/shots')).pickupLooks(),
  allies: async () => (await import('../src/render/models/shots')).allyLooks(),
};

const all = await sets[q.get('set') ?? 'heroes']!();
const only = q.get('only')?.split(',');
const names = Object.keys(all).filter((n) => !only || only.some((o) => n.startsWith(o)));
const r = new WebGLRenderer({ antialias: true, stencil: true, preserveDrawingBuffer: true });
r.outputColorSpace = LinearSRGBColorSpace;
r.setPixelRatio(1);
r.setSize(innerWidth, innerHeight);
document.body.append(r.domElement);
const scene = new Scene();
const floor = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2) as BufferGeometry, new ShaderMaterial({
  uniforms: { ...atmosphere, uC: { value: hex(grounds[mood]!) } },
  vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.0); }',
  fragmentShader: `precision highp float; ${ATMOSPHERE_GLSL} uniform vec3 uC; varying vec3 vW; void main(){ vec2 g = abs(fract(vW.xz) - 0.5); float l = step(0.485, max(g.x, g.y)); gl_FragColor = vec4(uC * (1.0 - l * 0.06), 1.0); }`,
}));
scene.add(floor);
function hex(s: string): number[] { return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255); }

let size = 1;
for (const n of names) { const b = all[n]!.geometry.boundingBox!; size = Math.max(size, b.max.x - b.min.x, b.max.z - b.min.z, (b.max.y - b.min.y) * 0.75); }
const cell = size * 1.3;
const cols = Number(q.get('cols') ?? Math.ceil(Math.sqrt(names.length * 1.7)));
const rows = Math.ceil(names.length / cols);
const batches = names.map((n) => { const b = new UnitBatch(all[n]!, 1, { side: 2 }); scene.add(b.group); return b; });
const zoom = Number(q.get('zoom') ?? 1);
const cam = new PerspectiveCamera(24, innerWidth / innerHeight, 1, 500);
const span = Math.max(rows * cell * 0.95, (cols * cell) / cam.aspect) / zoom;
const dist = span / 2 / Math.tan((24 * Math.PI) / 360) + size;
const pitch = Number(q.get('pitch') ?? 0.82);
const cx = ((cols - 1) * cell) / 2;
const cz = ((rows - 1) * cell) / 2 - size * 0.25;
cam.position.set(cx, Math.sin(pitch) * dist, cz + Math.cos(pitch) * dist);
cam.lookAt(cx, 0, cz);
atmosphere.uFogAt.value.set(cx, cz, 900, 1000);
const still = q.get('t');
function frame(now: number): void {
  const t = still !== null ? Number(still) : now / 1000;
  atmosphere.uTime.value = t;
  const speed = Number(q.get('speed') ?? 0);
  const turn = q.has('turn') ? Number(q.get('turn')) : 0.75;
  batches.forEach((b, i) => {
    b.begin();
    b.push((i % cols) * cell, 0, Math.floor(i / cols) * cell, turn, t * 4 * speed, speed, Number(q.get('act') ?? 0), 1);
    b.end();
  });
  r.render(scene, cam);
  if (still === null) requestAnimationFrame(frame);
  else document.title = 'ready';
}
document.getElementById('l')!.textContent = names.map((n, i) => `${i % cols === 0 ? '\n' : ''}${n} (${all[n]!.geometry.getAttribute('position').count / 3})`).join('  ').trim();
requestAnimationFrame(frame);
