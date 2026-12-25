import { BoxGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import type { Hours } from './moods';
import { NOISE_GLSL } from './noise';

export interface CityOptions {
  /** Street level, metres below the play area. */
  readonly base: number;
  /** Size of a block. */
  readonly block: number;
  /** Roof heights: lowest and highest. */
  readonly low: number;
  readonly high: number;
  /** No building stands inside this (half sizes), and none south of it rises above `south`. Infinity for an endless side. */
  readonly keep: readonly [number, number];
  readonly south: number;
  /** Draw the tower we are standing on, with these half sizes. */
  readonly own?: readonly [number, number];
}

const COLS = 15;
const ROWS = 15;

const VS = /* glsl */ `
precision highp int;
${ATMOSPHERE_GLSL}
${NOISE_GLSL}
attribute vec3 iCell; // column, row, kind: 0 building, 1 street, 2 our own tower
uniform vec3 uCentre;
uniform vec4 uCity;  // base, block, low, high
uniform vec4 uKeep;  // half width, half depth, highest roof to the south, 0
uniform vec4 uOwn;
varying vec3 vW;
varying vec3 vN;
varying vec4 vId;  // random per building, kind, half width, half depth
varying vec2 vRel;
void main() {
  vN = normal;
  vec3 p = position; // -0.5 .. 0.5, y 0 .. 1
  float block = uCity.y;
  if (iCell.z > 1.5) {
    vW = vec3(p.x * 2.0 * uOwn.x, mix(uCity.x, -0.02, p.y), p.z * 2.0 * uOwn.y);
    vId = vec4(0.37, 2.0, uOwn.x, uOwn.y);
    vRel = p.xz * 2.0 * uOwn.xy;
  } else if (iCell.z > 0.5) {
    vW = vec3(uCentre.x + p.x * 420.0, uCity.x + p.y - 1.0, uCentre.z - 60.0 + p.z * 420.0);
    vId = vec4(0.0, 1.0, 1.0, 1.0);
    vRel = p.xz;
  } else {
    ivec2 cell = ivec2(floor(uCentre.xz / block)) + ivec2(iCell.xy);
    vec2 h = hash2(cell + 640);
    vec2 g = hash2(cell + 9100);
    vec2 at = (vec2(cell) + 0.5 + (h - 0.5) * 0.12) * block;
    vec2 half2 = block * (0.23 + 0.11 * g);
    float far = max(abs(at.x) - uKeep.x, abs(at.y) - uKeep.y);
    float tall = pow(hash(cell + 31), 1.6);
    float top = mix(uCity.z, uCity.w, tall);
    if (at.y > uKeep.y - 4.0) top = min(top, uKeep.z - 8.0 * h.x);
    if (max(abs(at.x) - half2.x - uKeep.x, abs(at.y) - half2.y - uKeep.y) < 0.8) top = uCity.x - 1.0; // nothing here
    vW = vec3(at.x + p.x * 2.0 * half2.x, mix(uCity.x, top, p.y), at.y + p.z * 2.0 * half2.y);
    vId = vec4(h.x, 0.0, half2);
    vRel = p.xz * 2.0 * half2;
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  // The far plane never cuts the city, and the street is always behind everything that stands on it.
  float back = gl_Position.w * 0.99999;
  gl_Position.z = iCell.z > 0.5 && iCell.z < 1.5 ? back : min(gl_Position.z, back - 0.00002 * gl_Position.w);
}`;

const FS = /* glsl */ `
precision highp float;
precision highp int;
${ATMOSPHERE_GLSL}
${NOISE_GLSL}
uniform vec3 uCentre, uScene, uDeep, uSky;
uniform vec4 uCity;
uniform float uWindows;
varying vec3 vW;
varying vec3 vN;
varying vec4 vId;
varying vec2 vRel;
void main() {
  float base = uCity.x;
  float day = smoothstep(0.45, 0.85, dot(uScene, vec3(0.333)));
  vec3 sodium = vec3(1.0, 0.60, 0.26);
  vec3 c;
  float glow = 0.0;
  if (vId.y > 0.5 && vId.y < 1.5) {
    // Streets between the blocks: pools of lamp light and traffic that never stops.
    float block = uCity.y;
    vec2 q = vec2(every(vW.x, block), every(vW.z, block));
    float road = min(abs(q.x), abs(q.y));
    float px = max(fwidth(vW.x), fwidth(vW.z));
    c = mix(uDeep * 1.1, uScene * vec3(0.42, 0.42, 0.46), 0.5);
    float lz = every(abs(q.x) < abs(q.y) ? vW.z : vW.x, block * 0.25);
    float lr = length(vec2(lz, road - block * 0.07));
    float lampRow = exp(-lr * lr * 0.35);
    float bulb = inside(lr - 0.34, px);
    c += sodium * ((0.26 + 0.62 * lampRow) * smoothstep(block * 0.26, 0.0, road) + 0.06) * (1.0 - 0.8 * day);
    c = mix(c, vec3(1.0, 0.86, 0.58), bulb * (1.0 - day)); glow = 0.8 * bulb * (1.0 - day);
    bool ns = abs(q.x) < abs(q.y);
    float along = ns ? vW.z : vW.x, across = ns ? q.x : q.y;
    float id = floor((ns ? vW.x : vW.z) / block + 0.5);
    float dirn = across > 0.0 ? 1.0 : -1.0;
    float s = along * 0.16 + dirn * uTime * (0.55 + 0.35 * hash(id * 3.0 + dirn)) + hash(id) * 9.0;
    float car = step(0.45, hash(floor(s) + id * 31.0)) * smoothstep(0.18, 0.10, abs(fract(s) - 0.5)) * stripe(abs(across) - block * 0.045, 0.45, px);
    c = mix(c, dirn > 0.0 ? vec3(1.0, 0.93, 0.74) : vec3(1.0, 0.42, 0.20), car * (0.9 - 0.4 * day)); glow = max(glow, car);
  } else if (vN.y > 0.5) {
    // Roofs: a parapet, plant, a painted number of vents.
    vec2 a = abs(vRel);
    float px = max(fwidth(vRel.x), fwidth(vRel.y));
    float rim = max(a.x - vId.z, a.y - vId.w);
    c = mix(vec3(0.40, 0.45, 0.50), vec3(0.54, 0.48, 0.47), vId.x) * uScene;
    c *= mix(0.72, 1.0, inside(rim + 0.7, px));
    c = mix(c, c * 1.35, stripe(rim + 0.35, 0.3, px));
    vec2 u = vRel - (hash2(ivec2(int(vId.x * 900.0), 4)) - 0.5) * vId.zw;
    float plant = boxDist(u, vec2(1.7, 1.1));
    c = mix(c, c * 0.6, inside(boxDist(u - vec2(0.7, -0.5), vec2(1.7, 1.1)), px));
    c = mix(c, c * 1.5, inside(plant, px));
    // Some roofs have a skylight or a sign.
    vec2 sk = vRel + vec2(-0.4, 0.45) * vId.zw;
    float glass2 = inside(boxDist(sk, vec2(1.5, 0.8)), px) * step(0.45, fract(vId.x * 11.0)) * (1.0 - 0.7 * day);
    c = mix(c, vec3(1.0, 0.80, 0.46) * (1.0 - 0.45 * stripe(every(sk.x, 0.75), 0.06, px)), glass2);
    float red = inside(length(vRel - vec2(vId.z, -vId.w) * 0.72) - 0.3, px) * step(0.6, vId.x);
    float beat = 0.35 + 0.65 * max(0.0, sin(uTime * 1.7 + vId.x * 40.0));
    c = mix(c, vec3(1.0, 0.45, 0.24), red * beat); glow = max(red, glass2);
  } else {
    float u = abs(vN.x) > 0.5 ? vRel.y : vRel.x;
    float lit = smoothstep(-0.02, 0.14, dot(vN, -uDir));
    vec3 wall = mix(vec3(0.44, 0.50, 0.57), vec3(0.62, 0.50, 0.46), step(0.55, vId.x)) * (0.85 + 0.3 * fract(vId.x * 7.0));
    c = wall * uScene * mix(uShade, vec3(1.0), lit);
    vec2 size = vId.y > 1.5 ? vec2(2.0, 1.7) : mix(vec2(1.5, 1.9), vec2(2.6, 1.5), step(0.5, fract(vId.x * 5.0)));
    vec2 q = vec2(u, vW.y) / size;
    vec2 px = fwidth(q);
    vec2 f = abs(fract(q) - 0.5);
    ivec2 w = ivec2(floor(q));
    float pane = clamp((0.36 - f.x) / px.x + 0.5, 0.0, 1.0) * clamp((0.32 - f.y) / px.y + 0.5, 0.0, 1.0);
    float h = hash(w + ivec2(int(vId.x * 4000.0), abs(vN.x) > 0.5 ? 71 : 13));
    // Whole floors stay lit when the cleaners are in.
    float level = hash(ivec2(w.y, int(vId.x * 999.0)));
    float on = step(1.0 - uWindows * (level > 0.8 ? 1.0 : 0.72), h);
    vec3 warm = h > 0.86 ? vec3(0.72, 0.96, 0.88) : mix(vec3(1.0, 0.74, 0.38), vec3(1.0, 0.88, 0.60), fract(h * 17.0));
    vec3 glass = mix(uDeep, uSky, 0.4);
    c = mix(c, mix(glass, warm, on * mix(0.95, 0.6, day)), pane);
    glow = pane * on;
  }
  // Street light climbs the walls; haze fills the canyon.
  float up = vW.y - base;
  c += sodium * 0.42 * exp(-up / 8.0) * (1.0 - day) * (vN.y > 0.5 ? 0.0 : 1.0);
  float depth = clamp(-vW.y / -base, 0.0, 1.0);
  vec3 haze = mix(uFog, sodium * 0.5, 0.16 * (1.0 - day));
  float away = length((vW.xz - uCentre.xz) * vec2(1.0, 0.8));
  c = mix(c, haze, (0.10 + 0.24 * depth) * (1.0 - glow * 0.6));
  c = mix(c, uFog, smoothstep(45.0, 104.0, away) * (1.0 - glow * 0.25));
  gl_FragColor = vec4(c, 1.0);
}`;

/** The rest of the city, far below. Blocks are chosen on the graphics card from their grid position, so it is endless and costs one draw call. */
export class City {
  readonly mesh: Mesh;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly centre = new Vector3();

  constructor(o: CityOptions, hours: Hours) {
    const box = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    this.geometry.index = box.index;
    for (const name of ['position', 'normal']) this.geometry.setAttribute(name, box.getAttribute(name));
    const cells: number[] = [0, 0, 1];
    if (o.own) cells.push(0, 0, 2);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push(c - (COLS - 1) / 2, r - (ROWS - 4), 0);
    this.geometry.setAttribute('iCell', new InstancedBufferAttribute(new Float32Array(cells), 3));
    this.geometry.instanceCount = cells.length / 3;
    const finite = (v: number): number => (Number.isFinite(v) ? v : 1e6);
    this.material = new ShaderMaterial({
      vertexShader: VS, fragmentShader: FS,
      uniforms: {
        ...atmosphere, uScene: hours.uScene, uDeep: hours.uDeep, uSky: hours.uSky, uWindows: hours.uWindows,
        uCentre: { value: this.centre }, uCity: { value: [o.base, o.block, o.low, o.high] },
        uKeep: { value: [finite(o.keep[0]), finite(o.keep[1]), o.south, 0] }, uOwn: { value: [...(o.own ?? [1, 1]), 0, 0] },
      },
    });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
  }
  follow(centre: Vector3): void {
    this.centre.copy(centre);
  }
  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
