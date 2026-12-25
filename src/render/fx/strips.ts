import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, type Color, type IUniform } from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import { Instances } from './instances';

/** Bands stretched between two points in the air, turned to face the camera. */
export const Strip = {
  /** Tapers from the first width to the second. */
  Trail: 0,
  Lightning: 1,
  Rope: 2,
  Beam: 3,
  Towel: 4, Shirt: 5, Sock: 6,
} as const;
export type StripId = (typeof Strip)[keyof typeof Strip];

const VS = /* glsl */ `
attribute vec4 iA; // from, half width
attribute vec4 iB; // to, half width
attribute vec4 iC; // colour, style
attribute vec4 iD; // second colour, seed
varying vec2 vQ;   // metres along, -1..1 across
varying vec4 vC, vD;
varying float vLen, vHalf;
varying vec3 vWorld;
void main() {
  float u = position.x + 0.5;
  vec3 p = mix(iA.xyz, iB.xyz, u);
  float w = mix(iA.w, iB.w, u);
  vec3 dir = iB.xyz - iA.xyz;
  vLen = length(dir);
  vec3 side = normalize(cross(dir / max(vLen, 1e-4), normalize(cameraPosition - p)) + vec3(1e-5));
  p += side * position.y * 2.0 * w;
  vQ = vec2(u * vLen, position.y * 2.0);
  vHalf = w; vC = iC; vD = iD; vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
uniform float uNow;
varying vec2 vQ;
varying vec4 vC, vD;
varying float vLen, vHalf;
varying vec3 vWorld;
float hash(float n) { return fract(sin(n * 91.7 + 3.1) * 43758.5453); }
void main() {
  int s = int(vC.w + 0.5);
  float x = vQ.x;
  float y = vQ.y * vHalf;
  float px = max(1e-4, length(fwidth(vec2(vQ.x, y))) * 0.7);
  float d = 0.0;
  vec3 c = vC.rgb;
  if (s == 0) {
    d = abs(y) - vHalf * 0.94;
    if (abs(vQ.y) < 0.42) c = vD.rgb;
  } else if (s == 1) {
    // Hard zigzag, redrawn a dozen times a second.
    float t = floor(uNow * 16.0) + vD.w * 31.0;
    float n = max(2.0, floor(vLen * 1.7));
    float u = x / vLen * n;
    float i = floor(u);
    float h0 = i < 0.5 ? 0.0 : hash(i + t) - 0.5;
    float h1 = i > n - 1.5 ? 0.0 : hash(i + 1.0 + t) - 0.5;
    float mid = mix(h0, h1, fract(u)) * vHalf * 1.35;
    float slope = (h1 - h0) * vHalf * 1.35 * n / vLen;
    d = abs(y - mid) / sqrt(1.0 + slope * slope) - 0.135;
    if (d < -0.065) c = vD.rgb;
  } else if (s == 2) {
    d = abs(y) - vHalf;
    c = mix(vC.rgb, vD.rgb, step(0.55, fract(x * 3.0 + y * 6.0)));
  } else if (s == 3) {
    float wave = 0.10 * sin(x * 5.0 - uNow * 34.0) + 0.06 * sin(x * 11.0 - uNow * 51.0);
    d = abs(y) - vHalf * (0.86 + wave);
    if (abs(y) < vHalf * (0.42 + wave * 0.6)) c = vD.rgb;
    d = max(d, x - vLen + abs(y) * 1.3);
  } else {
    float u = x / vLen;
    float v = vQ.y;
    if (s == 4) d = abs(v) - 0.86;
    else if (s == 5) d = u < 0.42 ? abs(v) - 0.98 : abs(v) - 0.6;
    else d = u < 0.6 ? abs(v + 0.35) - 0.42 : max(-v - 0.77, max(v - 0.85, 0.0));
    if (s == 5 && u < 0.14 && abs(v) < 0.22) d = 1.0;
    d *= vHalf;
    if (s == 4 && abs(u - 0.75) < 0.09) c = vD.rgb;
    if (s == 6 && u < 0.2) c = vD.rgb;
    c *= v > 0.45 ? 0.82 : 1.0;
  }
  float a = clamp(0.5 - d / px, 0.0, 1.0);
  if (a < 0.02) discard;
  gl_FragColor = vec4(applyFog(c, vWorld), a);
}`;

export class Strips {
  readonly mesh: Mesh;
  private readonly inst: Instances;
  private readonly mat: ShaderMaterial;
  constructor(capacity: number, now: IUniform<number>) {
    this.inst = new Instances(new PlaneGeometry(1, 1), ['iA', 'iB', 'iC', 'iD'], capacity);
    this.mat = new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...atmosphere, uNow: now }, transparent: true, depthWrite: false, side: DoubleSide });
    this.mesh = new Mesh(this.inst.geometry, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }
  begin(): void {
    this.inst.rewind();
  }
  push(style: StripId, ax: number, ay: number, az: number, bx: number, by: number, bz: number, wa: number, wb: number, col: Color, col2: Color, seed = 0): void {
    const o = this.inst.take();
    if (o < 0) return;
    const d = this.inst.data;
    d[o] = ax; d[o + 1] = ay; d[o + 2] = az; d[o + 3] = wa;
    d[o + 4] = bx; d[o + 5] = by; d[o + 6] = bz; d[o + 7] = wb;
    d[o + 8] = col.r; d[o + 9] = col.g; d[o + 10] = col.b; d[o + 11] = style;
    d[o + 12] = col2.r; d[o + 13] = col2.g; d[o + 14] = col2.b; d[o + 15] = seed;
  }
  end(): void {
    this.mesh.visible = this.inst.finish() > 0;
  }
  dispose(): void {
    this.inst.geometry.dispose();
    this.mat.dispose();
  }
}

/** Lightning links that outlive the event that made them by a few frames. */
export class Bolts {
  private readonly d = new Float32Array(160 * 7);
  private at = 0;
  constructor(private readonly main: Color, private readonly edge: Color) {}
  /** `t` starts negative so a chain arrives link by link. */
  add(ax: number, az: number, bx: number, bz: number, delay: number, life: number, half: number): void {
    const o = this.at * 7;
    this.at = (this.at + 1) % 160;
    const d = this.d;
    d[o] = ax; d[o + 1] = az; d[o + 2] = bx; d[o + 3] = bz; d[o + 4] = life + delay; d[o + 5] = life; d[o + 6] = half;
  }
  draw(strips: Strips, dt: number): void {
    const d = this.d;
    for (let i = 0; i < 160; i++) {
      const o = i * 7;
      if (d[o + 4] <= 0) continue;
      d[o + 4] -= dt;
      const left = d[o + 4];
      if (left <= 0 || left > d[o + 5]) continue;
      const w = d[o + 6];
      strips.push(Strip.Lightning, d[o], 1.1, d[o + 1], d[o + 2], 1.0, d[o + 3], w, w, this.edge, this.main, i * 0.137);
    }
  }
}
