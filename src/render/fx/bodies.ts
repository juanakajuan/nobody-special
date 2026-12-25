import { Group, Mesh, ShaderMaterial, type IUniform } from 'three';
import { ENEMY_IDS, type EnemyId } from '../../sim/types';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import { Kit, Part } from '../kit';
import { noFlash, STILL, type UnitLook } from '../units';
import { Instances } from './instances';
import { districtInk, inkFromModel, type BodyInk } from './palette';

const VS = /* glsl */ `
${ATMOSPHERE_GLSL}
attribute vec4 aColor;
attribute vec4 aPivot;
attribute vec4 iA; // x, height, z, birth
attribute vec4 iB; // direction, distance, hop, turns
attribute vec4 iC; // life, scale, middle, wobble
uniform float uNow;
varying vec3 vColor, vN, vWorld;
varying float vGlow, vFlash;
vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
void main() {
  float age = uNow - iA.w;
  float k = age / iC.x;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = position;
  vec3 n = normal;
  float part = aPivot.w;
  if (part > 0.5 && part < 4.5) { // limbs go loose
    float a = sin(age * 38.0 + part * 1.9) * 1.1 + (part > 2.5 ? 1.7 : 0.0);
    vec3 q = p - aPivot.xyz;
    q.xy = rot(q.xy, a); n.xy = rot(n.xy, a);
    p = q + aPivot.xyz;
  }
  float fly = 1.0 - pow(1.0 - k, 1.7);
  p.y -= iC.z;
  float a = fly * iB.w * 6.2832;
  p.xy = rot(p.xy, a); n.xy = rot(n.xy, a);
  p.z += p.y * iC.w * 0.3;
  p *= iC.y;
  float hit = max(0.0, 1.0 - age * 16.0);
  p.x *= 1.0 - hit * 0.35; p.y *= 1.0 + hit * 0.2;
  float land = smoothstep(0.80, 1.0, k); // flattens, and is gone while still wide
  p.y *= 1.0 - land * 0.75; p.xz *= 1.0 + land * 0.45;
  float c = -cos(iB.x), s = -sin(iB.x);
  p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
  n = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z);
  float h = 4.0 * iB.z * k * (1.0 - k);
  p += vec3(iA.x + cos(iB.x) * iB.y * fly, iA.y * (1.0 - k) + h + iC.z * iC.y * mix(1.0, 0.35, k), iA.z + sin(iB.x) * iB.y * fly);
  p.y = max(p.y, 0.03);
  vColor = aColor.rgb; vGlow = aColor.a; vN = n; vWorld = p;
  vFlash = step(age, 0.05);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
uniform float uNoFlash;
varying vec3 vColor, vN, vWorld;
varying float vGlow, vFlash;
void main() {
  vec3 n = normalize(vN);
  float lit = smoothstep(-0.02, 0.14, dot(n, -uDir));
  vec3 c = vColor * mix(uShade, uLight, lit) * (0.95 + 0.12 * n.y);
  c = mix(c, vColor, vGlow);
  c = mix(c, vec3(1.0, 0.96, 0.88), vFlash * mix(0.9, 0.25, uNoFlash));
  gl_FragColor = vec4(applyFog(c, vWorld), 1.0);
}`;

/** Stands in for any enemy whose model is missing: a stubby figure in its district's colours. */
export function dummyLook(ink: BodyInk, height: number, wide: number): UnitLook {
  const k = new Kit();
  const hex = (c: BodyInk['a']): string => `#${c.getHexString()}`;
  const h = height;
  const w = wide;
  k.mirror((s) => {
    k.capsule(w * 0.2, h * 0.12, hex(ink.b), { at: [0, h * 0.14, w * 0.38 * s], part: s < 0 ? Part.LegL : Part.LegR, pivot: [0, h * 0.3, w * 0.38 * s] });
    k.capsule(w * 0.17, h * 0.16, hex(ink.a), { at: [0, h * 0.45, w * 0.85 * s], part: s < 0 ? Part.ArmL : Part.ArmR, pivot: [0, h * 0.58, w * 0.8 * s] });
  });
  k.box(w * 1.1, h * 0.42, w * 1.5, hex(ink.a), { at: [0, h * 0.44, 0], r: w * 0.3 });
  k.box(w * 1.2, h * 0.32, w * 1.2, hex(ink.b), { at: [w * 0.05, h * 0.82, 0], r: w * 0.35 });
  k.box(w * 0.2, h * 0.07, w * 0.8, hex(ink.spark), { at: [w * 0.64, h * 0.84, 0], r: 0.02, glow: 1 });
  return { geometry: k.build(), gait: STILL };
}

const CAPACITY = 40;

class Body {
  readonly mesh: Mesh;
  readonly ink: BodyInk;
  readonly mid: number;
  readonly inst: Instances;
  until = 0;
  constructor(look: UnitLook, fallback: BodyInk, mat: ShaderMaterial) {
    this.inst = new Instances(look.geometry, ['iA', 'iB', 'iC'], CAPACITY);
    for (let i = 0; i < CAPACITY; i++) { this.inst.data[i * 12 + 3] = -1e6; this.inst.data[i * 12 + 8] = 1; }
    this.ink = inkFromModel(look.geometry, fallback);
    const box = look.geometry.boundingBox;
    this.mid = box ? (box.min.y + box.max.y) * 0.5 : 0.8;
    this.mesh = new Mesh(this.inst.geometry, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
  }
}

/** Finds the model to throw. Asked only when the first of its kind falls, so nothing is built before it is needed. */
export type LookOf = (id: EnemyId) => UnitLook | undefined;

/** The last third of a second of every enemy: knocked off its feet, tumbling, flat, gone. One draw call per type in the air. */
export class Bodies {
  readonly group = new Group();
  private readonly mat: ShaderMaterial;
  private readonly all: (Body | null)[] = ENEMY_IDS.map(() => null);

  constructor(private readonly look: LookOf, private readonly now: IUniform<number>, private readonly size: (id: EnemyId) => { height: number; radius: number }) {
    this.mat = new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...atmosphere, uNow: now, uNoFlash: noFlash } });
  }
  private of(id: EnemyId): Body {
    const i = ENEMY_IDS.indexOf(id);
    let b = this.all[i];
    if (!b) {
      const s = this.size(id);
      const fallback = districtInk(id);
      b = new Body(this.look(id) ?? dummyLook(fallback, s.height, s.radius), fallback, this.mat);
      this.all[i] = b;
      this.group.add(b.mesh);
    }
    return b;
  }
  ink(id: EnemyId): BodyInk {
    return this.of(id).ink;
  }
  throwBody(id: EnemyId, x: number, z: number, height: number, angle: number, distance: number, hop: number, turns: number, life: number, scale: number, wobble: number): void {
    const b = this.of(id);
    const o = b.inst.ring();
    const d = b.inst.data;
    d[o] = x; d[o + 1] = height; d[o + 2] = z; d[o + 3] = this.now.value;
    d[o + 4] = angle; d[o + 5] = distance; d[o + 6] = hop; d[o + 7] = turns;
    d[o + 8] = life; d[o + 9] = scale; d[o + 10] = b.mid; d[o + 11] = wobble;
    b.until = this.now.value + life;
  }
  flush(): void {
    for (let i = 0; i < this.all.length; i++) {
      const b = this.all[i];
      if (!b) continue;
      b.inst.flushRing();
      b.mesh.visible = this.now.value < b.until;
    }
  }
  dispose(): void {
    for (const b of this.all) {
      if (!b) continue;
      // The model's own buffers may be shared with the living crowd, so let go of them before disposing.
      const g = b.inst.geometry;
      for (const name of ['position', 'normal', 'aColor', 'aPivot']) g.deleteAttribute(name);
      g.dispose();
    }
    this.mat.dispose();
  }
}
