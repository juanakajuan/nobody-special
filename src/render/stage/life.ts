import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import { COVER_GLSL } from './ground';
import type { Hours } from './moods';
import { NOISE_GLSL } from './noise';

/** How many of each small moving thing a district has. */
export interface LifeCounts {
  readonly paper?: number;
  readonly moths?: number;
  readonly steam?: boolean;
  readonly rain?: number;
  readonly gulls?: number;
  readonly traffic?: number;
}
const KIND = { paper: 0, moth: 1, steam: 2, rain: 3, gull: 4, traffic: 5 } as const;
const PUFFS = 4;

const VS = /* glsl */ `
precision highp int;
${ATMOSPHERE_GLSL}
${NOISE_GLSL}
${COVER_GLSL}
attribute vec4 iSeed;
attribute float iKind;
uniform vec3 uCentre, uScene;
uniform float uRain;
varying vec2 vUv;
varying vec4 vTint;
varying float vKind;
varying vec3 vW;

vec2 around(vec2 p, vec2 box) { return mod(p - uCentre.xz + box * 0.5, box) - box * 0.5; }
void main() {
  vUv = position.xy * 2.0;
  vKind = iKind;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 at = vec3(0.0);
  vec3 off = vec3(0.0);
  vTint = vec4(1.0);
  float t = uTime;
  if (iKind < 0.5) { // paper on the wind
    vec2 box = vec2(64.0, 58.0);
    float gust = 0.55 + 0.45 * sin(t * 0.31 + iSeed.x * 6.0);
    vec2 home = iSeed.xy * box + vec2(0.9, 0.24) * (t + sin(t * 0.31 + iSeed.x * 6.0) * 1.3) + vec2(0.0, sin(t * 0.8 + iSeed.z * 6.3) * 0.5);
    vec2 rel = around(home, box);
    float hop = abs(sin(t * (0.5 + iSeed.z * 0.4) + iSeed.w * 6.3));
    at = vec3(uCentre.x + rel.x, 0.05 + hop * hop * 0.9 * gust, uCentre.z + rel.y);
    float a = t * (0.8 + iSeed.z) + iSeed.w * 6.3, b = hop * 2.4;
    vec2 q = position.xy * mix(vec2(0.13, 0.17), vec2(0.22, 0.28), step(0.8, iSeed.w));
    off = vec3(q.x * cos(a) - q.y * cos(b) * sin(a), q.y * sin(b), q.x * sin(a) + q.y * cos(b) * cos(a));
    vec3 paper = iSeed.z > 0.7 ? vec3(0.95, 0.62, 0.36) : vec3(0.98, 0.92, 0.80);
    vTint = vec4(paper * uLight * (0.82 + 0.18 * sin(b)), 1.0);
  } else if (iKind < 1.5) { // moths
    vec4 l = uLampAt[2 + int(iSeed.x * 5.99)];
    float s = t * (1.6 + iSeed.y * 1.5) + iSeed.z * 40.0;
    at = vec3(l.x, 2.6 + iSeed.w * 0.8, l.y) + vec3(sin(s) + 0.5 * sin(s * 2.7), 0.7 * sin(s * 1.9 + 1.0), cos(s * 1.3) + 0.4 * sin(s * 3.1)) * (0.35 + 0.45 * iSeed.y);
    float flap = 0.35 + 0.65 * abs(sin(t * 21.0 + iSeed.x * 50.0));
    off = (right * position.x * flap + up * position.y) * 0.13 * step(0.05, l.w) * step(3.0, l.z);
    vTint = vec4(1.0, 0.95, 0.82, 0.9 * smoothstep(0.05, 0.3, l.w));
  } else if (iKind < 2.5) { // steam from the drains
    vec2 corner = (floor(uCentre.xz / 8.0) + iSeed.xy) * 8.0 + 4.0;
    ivec2 cell; vec2 rel;
    bool here = coverAt(corner, cell, rel);
    float age = fract(t * 0.17 + iSeed.z + hash(cell + 5));
    vec2 hole = corner - rel;
    at = vec3(hole.x + 0.55 * age * age * 2.0 + 0.18 * sin(age * 7.0 + iSeed.z * 9.0), 0.15 + age * 2.3, hole.y - 0.1);
    off = (right * position.x + up * position.y) * (0.55 + 1.7 * age) * (here ? 1.0 : 0.0);
    vTint = vec4(mix(uScene, vec3(1.0), 0.42) * uLight, 0.30 * smoothstep(0.0, 0.12, age) * (1.0 - age) * (1.0 - age));
  } else if (iKind < 3.5) { // rain
    vec2 rel = around(iSeed.xy * vec2(46.0, 46.0), vec2(46.0));
    float y = 13.0 * (1.0 - fract(t * (1.05 + iSeed.z * 0.25) + iSeed.w));
    at = vec3(uCentre.x + rel.x + (y - 6.0) * 0.12, y, uCentre.z + rel.y);
    off = right * position.x * 0.03 + normalize(vec3(0.12, 1.0, 0.0)) * position.y * 0.95;
    vTint = vec4(mix(uScene, vec3(0.88, 0.97, 1.0), 0.65), 0.30 * uRain * step(iSeed.z, uRain));
  } else if (iKind < 4.5) { // gulls, always over the water
    float side = iSeed.y > 0.4 ? -1.0 : 1.0;
    float x = around(vec2(iSeed.x * 90.0 + t * 1.6 * (iSeed.z > 0.5 ? 1.0 : -1.0), 0.0), vec2(90.0, 1.0)).x;
    float s = t * (0.35 + 0.2 * iSeed.z) + iSeed.w * 6.3;
    at = vec3(uCentre.x + x + 3.2 * cos(s), 1.0 + iSeed.w * 2.2, side * (28.0 + 2.0 * iSeed.z) + 2.4 * sin(s));
    float beat = sin(t * 6.5 + iSeed.x * 30.0) * smoothstep(-0.2, 0.6, sin(t * 0.7 + iSeed.x * 20.0));
    float a = s + 1.57 * (iSeed.z > 0.5 ? 1.0 : -1.0);
    vec2 q = position.xy * vec2(1.7, 0.8);
    off = vec3(q.x * cos(a) - q.y * sin(a), abs(position.x) * (0.35 + 0.8 * beat), q.x * sin(a) + q.y * cos(a));
    vTint = vec4(mix(uScene, vec3(1.0), 0.35), 1.0);
  } else { // cars on the roads below
    float side = iSeed.x > 0.5 ? 1.0 : -1.0;
    float dir = iSeed.y > 0.5 ? 1.0 : -1.0;
    float z = around(vec2(0.0, iSeed.z * 150.0 + dir * t * (7.0 + 2.0 * floor(iSeed.w * 2.0))), vec2(1.0, 150.0)).y;
    at = vec3(side * 40.0 + dir * (1.1 + 1.7 * floor(iSeed.w * 2.0)), -13.3, uCentre.z + z);
    off = vec3(position.x * 1.5, 0.0, position.y * 3.0);
    vTint = dir > 0.0 ? vec4(1.0, 0.92, 0.70, 1.0) : vec4(1.0, 0.42, 0.20, 1.0);
  }
  vW = at + off;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;

const FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
varying vec2 vUv;
varying vec4 vTint;
varying float vKind;
varying vec3 vW;
void main() {
  float a = vTint.a;
  vec3 c = vTint.rgb;
  if (vKind < 0.5) { a *= 1.0; }
  else if (vKind < 1.5) a *= smoothstep(1.0, 0.7, length(vUv * vec2(1.0, 1.4)));
  else if (vKind < 2.5) { float r = length(vUv); a *= smoothstep(1.0, 0.35, r); }
  else if (vKind < 3.5) a *= 1.0 - abs(vUv.y);
  else if (vKind < 4.5) {
    float u = abs(vUv.x);
    float wing = 0.34 * (1.0 - u) + 0.10;
    float lead = 0.30 - 0.55 * (u - 0.35) * (u - 0.35);
    float d = max(vUv.y - lead, lead - wing - vUv.y);
    float body = length(vUv * vec2(7.0, 1.1)) - 0.9;
    d = min(d, body * 0.2);
    if (d > 0.0) discard;
    c *= u > 0.82 ? 0.45 : 1.0;
  } else {
    float lamps2 = length((vec2(abs(vUv.x), vUv.y) - vec2(0.5, 0.7)) * vec2(1.0, 2.0));
    a *= max(smoothstep(0.34, 0.2, lamps2), 0.30 * smoothstep(1.0, 0.0, length(vUv)));
  }
  gl_FragColor = vec4(applyFog(c, vW), a);
}`;

/** Paper, moths, steam, rain, gulls and distant traffic. All moved on the graphics card, one draw call. */
export class Life {
  readonly mesh: Mesh;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly centre = new Vector3();

  constructor(counts: LifeCounts, hours: Hours, uRain: { value: number }) {
    const quad = new PlaneGeometry(1, 1, 2, 1);
    this.geometry.index = quad.index;
    this.geometry.setAttribute('position', quad.getAttribute('position'));
    const seed: number[] = [];
    const kind: number[] = [];
    let s = 1;
    const r = (): number => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >> 8) / 0x7fffff; };
    const scatter = (n: number, k: number): void => { for (let i = 0; i < n; i++) { seed.push(r(), r(), r(), r()); kind.push(k); } };
    scatter(counts.paper ?? 0, KIND.paper);
    scatter(counts.moths ?? 0, KIND.moth);
    if (counts.steam) for (let i = -3; i <= 3; i++) for (let j = -4; j <= 2; j++) for (let p = 0; p < PUFFS; p++) { seed.push(i, j, p / PUFFS, 0); kind.push(KIND.steam); }
    scatter(counts.rain ?? 0, KIND.rain);
    scatter(counts.gulls ?? 0, KIND.gull);
    scatter(counts.traffic ?? 0, KIND.traffic);
    this.geometry.setAttribute('iSeed', new InstancedBufferAttribute(new Float32Array(seed), 4));
    this.geometry.setAttribute('iKind', new InstancedBufferAttribute(new Float32Array(kind), 1));
    this.geometry.instanceCount = kind.length;
    this.material = new ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: 2,
      uniforms: { ...atmosphere, uScene: hours.uScene, uCentre: { value: this.centre }, uRain },
    });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }
  follow(centre: Vector3): void {
    this.centre.copy(centre);
  }
  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
