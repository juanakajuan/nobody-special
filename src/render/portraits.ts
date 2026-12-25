import { LinearSRGBColorSpace, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { atmosphere, setMood, type Mood } from './atmosphere';
import { UnitBatch, type UnitLook } from './units';

const STUDIO: Mood = { light: '#fff3df', shade: '#a183ad', rim: '#ffd9a8', fog: '#1c1a33', cast: 0, dir: [0.55, -0.6, -0.6] };
const cache = new Map<string, string>();
let studio: { r: WebGLRenderer; scene: Scene; cam: PerspectiveCamera } | null = null;

/** Renders one model on a transparent background and keeps the picture. */
export function portrait(key: string, look: UnitLook | undefined, big: boolean): string {
  const have = cache.get(key);
  if (have) return have;
  if (!look) return '';
  studio ??= (() => {
    const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.outputColorSpace = LinearSRGBColorSpace;
    r.setClearColor(0x000000, 0);
    return { r, scene: new Scene(), cam: new PerspectiveCamera(20, 1, 0.1, 100) };
  })();
  const { r, scene, cam } = studio;
  const px = big ? 640 : 224;
  r.setSize(px, px, false);
  // The world's lighting is shared, so borrow it and put it back.
  const u = atmosphere;
  const saved = {
    light: u.uLight.value.clone(), shade: u.uShade.value.clone(), rim: u.uRim.value.clone(), fog: u.uFog.value.clone(), cast: u.uCast.value,
    dir: u.uDir.value.clone(), at: u.uFogAt.value.clone(), time: u.uTime.value, lamps: u.uLampAt.value.map((l) => l.w),
  };
  setMood(STUDIO, STUDIO, 0);
  u.uFogAt.value.set(0, 0, 900, 1000);
  u.uTime.value = 0.6;
  for (const l of u.uLampAt.value) l.w = 0;
  const b = look.geometry.boundingBox!;
  const tall = b.max.y - Math.max(0, b.min.y);
  const wide = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
  const size = Math.max(tall * 1.12, wide * 1.05);
  const batch = new UnitBatch(look, 1, { shadow: false });
  batch.begin();
  batch.push(0, 0, 0, 1.02, 0, 0, 0, 1);
  batch.end();
  scene.add(batch.group);
  const d = size / 2 / Math.tan((10 * Math.PI) / 180) + wide / 2;
  const mid = tall * 0.5;
  cam.position.set(0, mid + d * 0.2, d);
  cam.lookAt(0, mid, 0);
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  scene.remove(batch.group);
  batch.dispose();
  u.uLight.value.copy(saved.light); u.uShade.value.copy(saved.shade); u.uRim.value.copy(saved.rim); u.uFog.value.copy(saved.fog);
  u.uCast.value = saved.cast; u.uDir.value.copy(saved.dir); u.uFogAt.value.copy(saved.at); u.uTime.value = saved.time;
  u.uLampAt.value.forEach((l, i) => { l.w = saved.lamps[i]!; });
  cache.set(key, url);
  return url;
}
