import { BoxGeometry, DoubleSide, FrontSide, Mesh, PlaneGeometry, ShaderMaterial, type BufferGeometry, type Color, type IUniform } from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import { Instances } from './instances';

/** Flat paper shapes that face the camera. */
export const Sprite = {
  Star4: 0, Star5: 1, Streak: 2, Dot: 3, Ring: 4, Heart: 5, Plus: 6, Shard: 7, Sheet: 8, Drop: 9, Leaf: 10, Bolt: 11, Bang: 12, Flame: 13,
  Cloth: 14, Arrow: 15, Burst: 16, Flake: 17, Petal: 18,
} as const;
export type SpriteId = (typeof Sprite)[keyof typeof Sprite];
/** Lumps with volume, lit like the figures. */
export const Solid = { Chip: 0, Puff: 1, Spike: 2 } as const;
export type SolidId = (typeof Solid)[keyof typeof Solid];

const MOTION = /* glsl */ `
attribute vec4 iP; // birth place, birth time
attribute vec4 iV; // velocity, life
attribute vec4 iL; // shape, size, rotation, spin
attribute vec4 iM; // drag, gravity, stretch, mode
attribute vec4 iC; // colour, tone
uniform float uNow;
float gAge, gK;
vec3 gVel;
/** Closed-form flight, so nothing is stored between frames. Falls, bounces once, then lies still. */
vec3 fly() {
  gAge = uNow - iP.w;
  gK = gAge / iV.w;
  float drag = max(iM.x, 0.001);
  float e = exp(-drag * gAge);
  float f = (1.0 - e) / drag;
  vec3 p = iP.xyz + iV.xyz * f;
  gVel = iV.xyz * e;
  float g = iM.y;
  if (g > 0.0) {
    float v = iV.y;
    float t1 = (v + sqrt(max(0.0, v * v + 2.0 * g * iP.y))) / g;
    if (gAge < t1) { p.y = iP.y + v * gAge - 0.5 * g * gAge * gAge; gVel.y = v - g * gAge; }
    else {
      float v2 = (g * t1 - v) * 0.36;
      float t2 = gAge - t1;
      p.y = max(0.0, v2 * t2 - 0.5 * g * t2 * t2);
      gVel.y = 0.0;
    }
  }
  return p;
}`;

const SPRITE_VS = /* glsl */ `
${ATMOSPHERE_GLSL}
${MOTION}
varying vec2 vQ;
varying vec4 vC;
varying float vShape, vK;
varying vec3 vWorld;
void main() {
  vec3 p = fly();
  vQ = position.xy * 2.0;
  vC = iC; vShape = iL.x; vK = gK; vWorld = p;
  if (gK < 0.0 || gK >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float s = iL.y * min(1.0, gK * 9.0 + 0.35) * (1.0 - pow(gK, 3.0));
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 to = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float a = iL.z + iL.w * gAge;
  vec2 q = vQ * s;
  if (iM.w > 0.5) { // along its own motion
    vec2 d = vec2(dot(gVel, right), dot(gVel, up));
    a = atan(d.y, d.x);
    q.x *= iM.z;
  } else {
    q.x *= iM.z;
    if (iM.z < 0.99) q.y *= mix(1.0, cos(gAge * 9.0 + iL.z * 5.0), 0.75); // flutters
  }
  float c = cos(a), n = sin(a);
  p += right * (c * q.x - n * q.y) + up * (n * q.x + c * q.y) + to * 0.7;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const SPRITE_FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
varying vec2 vQ;
varying vec4 vC;
varying float vShape, vK;
varying vec3 vWorld;
const float PI = 3.14159265;
float star(vec2 p, float n, float inner) {
  float h = PI / n;
  float phi = abs(fract(atan(p.x, p.y) / (2.0 * PI) * n) - 0.5) * 2.0 * h;
  vec2 q = length(p) * vec2(cos(phi), sin(phi)) - vec2(0.97, 0.0);
  vec2 e = inner * vec2(cos(h), sin(h)) - vec2(0.97, 0.0);
  return (q.x * e.y - q.y * e.x) / length(e);
}
float shapeAt(vec2 p, int s) {
  float r = length(p);
  if (s == 0) return sqrt(abs(p.x)) + sqrt(abs(p.y)) - 0.98;
  if (s == 1) return star(p, 5.0, 0.5);
  if (s == 2) return abs(p.y) - 0.9 * (1.0 - p.x) * 0.5 * smoothstep(-1.0, 0.4, p.x) * 1.4 + max(0.0, abs(p.x) - 0.98);
  if (s == 3) return r - 0.95;
  if (s == 4) return abs(r - 0.74) - 0.2;
  if (s == 5) { vec2 h = vec2(abs(p.x), p.y + 0.12); float up = length(h - vec2(0.44, 0.38)) - 0.5; return min(up, max(dot(h, vec2(0.76, -0.65)) - 0.66, h.y - 0.42)); }
  if (s == 6) return max(min(abs(p.x), abs(p.y)) - 0.27, max(abs(p.x), abs(p.y)) - 0.9);
  if (s == 7) return max(max(-p.y - 0.75, p.y * 0.5 + p.x * 0.9 - 0.42), p.y * 0.5 - p.x * 0.8 - 0.42);
  if (s == 8) return max(abs(p.x) - 0.92, abs(p.y) - 0.68);
  if (s == 9) return r > 0.0 ? length(p * vec2(1.0 + max(0.0, p.x) * 1.4, 1.0) - vec2(-0.25, 0.0)) - 0.62 : -1.0;
  if (s == 10) return max(length(p - vec2(0.0, 0.62)) - 1.08, length(p + vec2(0.0, 0.62)) - 1.08);
  if (s == 11) { float z = (abs(fract(p.x * 0.75 + 0.1) - 0.5) - 0.25) * 2.0; return max(abs(p.y - z) - 0.24 * (1.0 - p.x * p.x * 0.6), abs(p.x) - 0.96); }
  if (s == 12) return min(max(abs(p.x) - mix(0.15, 0.3, clamp(p.y, 0.0, 1.0)), max(-p.y - 0.25, p.y - 0.95)), length(p + vec2(0.0, 0.68)) - 0.24);
  if (s == 13) { float w = 0.62 * (1.0 - smoothstep(-0.3, 0.98, p.y)); return max(abs(p.x - 0.14 * sin(p.y * 3.4)) - w * smoothstep(-1.05, -0.45, p.y), -p.y - 0.94); }
  if (s == 14) return max(abs(p.y - 0.34 * sin(p.x * 3.4)) - 0.36 * (1.0 - 0.6 * abs(p.x)), abs(p.x) - 0.95);
  if (s == 15) return max(abs(p.x + abs(p.y) * 0.8 - 0.3) - 0.3, abs(p.y) - 0.85);
  if (s == 16) return star(p, 11.0, 0.6);
  if (s == 17) { float a = mod(atan(p.y, p.x), PI / 3.0) - PI / 6.0; vec2 h = r * vec2(cos(a), abs(sin(a))); return min(max(h.y - 0.1, h.x - 0.94), max(abs(h.y - 0.45 * (h.x - 0.4) ) - 0.08, abs(h.x - 0.6) - 0.16)); }
  return length(p * vec2(1.0, 1.55)) - 0.9;
}
void main() {
  int s = int(vShape + 0.5);
  float d = shapeAt(vQ, s);
  float px = max(1e-4, length(fwidth(vQ)) * 0.7);
  if (d > px * 0.5) discard;
  // A second flat tone along the lower right, like a cut-out catching light.
  float shade = shapeAt(vQ + vec2(0.16, -0.18), s);
  vec3 c = vC.rgb * (shade > 0.0 ? mix(0.74, 1.0, vC.a) : 1.0);
  if (s == 8) c *= step(0.32, abs(fract(vQ.y * 2.6) - 0.5) * 2.0) * 0.3 + 0.7;
  gl_FragColor = vec4(applyFog(c, vWorld), clamp(0.5 - d / px, 0.0, 1.0));
}`;

const SOLID_VS = /* glsl */ `
${ATMOSPHERE_GLSL}
${MOTION}
varying vec3 vN, vWorld, vColor;
mat3 turn(vec3 k, float a) {
  float c = cos(a), s = sin(a), t = 1.0 - c;
  return mat3(t*k.x*k.x+c, t*k.x*k.y+s*k.z, t*k.x*k.z-s*k.y, t*k.x*k.y-s*k.z, t*k.y*k.y+c, t*k.y*k.z+s*k.x, t*k.x*k.z+s*k.y, t*k.y*k.z-s*k.x, t*k.z*k.z+c);
}
void main() {
  vec3 at = fly();
  vColor = iC.rgb;
  if (gK < 0.0 || gK >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vN = vec3(0.0); vWorld = at; return; }
  vec3 p = position * 2.0;
  vec3 ball = normalize(p);
  vec3 n = normal;
  float grow;
  if (iL.x > 1.5) { // spike
    float w = 1.0 - abs(p.x);
    p.yz *= w; n = normalize(vec3(sign(p.x) * 0.3, n.yz + ball.yz * 0.01));
    p.x *= iM.z;
    grow = 1.0 - pow(gK, 6.0);
  } else if (iL.x > 0.5) { // toy smoke: swells fast, then eats itself. It never fades.
    p = ball * (1.0 + 0.10 * sin(ball.x * 5.0 + iL.z * 9.0) + 0.10 * sin(ball.z * 6.0 + iL.z * 5.0));
    n = ball;
    grow = min(1.0, 0.45 + gK * 5.0) * (1.0 - pow(gK, 2.4));
  } else {
    p = mix(p, ball * 1.15, 0.24);
    n = normalize(mix(n, ball, 0.35));
    p.x *= iM.z;
    grow = 1.0 - pow(gK, 5.0);
  }
  float a = iL.z * 6.2832 + iL.w * min(gAge, 0.9);
  vec3 axis = normalize(vec3(sin(iL.z * 17.0), 0.35, cos(iL.z * 23.0)));
  mat3 m = turn(axis, a);
  if (iM.w > 0.5) { // points along its motion
    vec3 f = normalize(iV.xyz + vec3(1e-4));
    vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.01)));
    m = mat3(f, cross(r, f), r);
  }
  float s = iL.y * 0.5 * grow;
  p = m * p * s; n = m * n;
  p += at; p.y = max(p.y + (iL.x > 0.5 && iL.x < 1.5 ? 0.0 : s * 0.6), 0.02);
  vN = n; vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const SOLID_FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
varying vec3 vN, vWorld, vColor;
void main() {
  vec3 n = normalize(vN);
  float lit = smoothstep(-0.02, 0.10, dot(n, -uDir));
  vec3 c = vColor * mix(uShade, uLight, lit) * (0.95 + 0.12 * n.y);
  gl_FragColor = vec4(applyFog(c + lamps(vWorld) * vColor * 0.5, vWorld), 1.0);
}`;

/** Write-once particles drawn in a single call. */
class Particles {
  readonly mesh: Mesh;
  private readonly inst: Instances;
  private readonly mat: ShaderMaterial;
  private until = 0;

  constructor(base: BufferGeometry, vs: string, fs: string, capacity: number, private readonly now: IUniform<number>, renderOrder: number, solid: boolean) {
    this.inst = new Instances(base, ['iP', 'iV', 'iL', 'iM', 'iC'], capacity);
    // Slots that were never used must not appear at time zero.
    for (let i = 0; i < capacity; i++) { this.inst.data[i * 20 + 3] = -1e6; this.inst.data[i * 20 + 7] = 1; }
    this.mat = new ShaderMaterial({
      vertexShader: vs, fragmentShader: fs, uniforms: { ...atmosphere, uNow: now },
      transparent: !solid, depthWrite: solid, side: solid ? FrontSide : DoubleSide,
    });
    this.mesh = new Mesh(this.inst.geometry, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
    this.mesh.visible = false;
  }
  add(
    shape: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, col: Color,
    drag = 3, gravity = 0, rot = 0, spin = 0, stretch = 1, mode = 0, delay = 0, tone = 0,
  ): void {
    const o = this.inst.ring();
    const d = this.inst.data;
    const born = this.now.value + delay;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = born;
    d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life;
    d[o + 8] = shape; d[o + 9] = size; d[o + 10] = rot; d[o + 11] = spin;
    d[o + 12] = drag; d[o + 13] = gravity; d[o + 14] = stretch; d[o + 15] = mode;
    d[o + 16] = col.r; d[o + 17] = col.g; d[o + 18] = col.b; d[o + 19] = tone;
    this.until = Math.max(this.until, born + life);
  }
  flush(): void {
    this.inst.flushRing();
    this.mesh.visible = this.now.value < this.until;
  }
  dispose(): void {
    this.inst.geometry.dispose();
    this.mat.dispose();
  }
}

export const makeSprites = (capacity: number, now: IUniform<number>, renderOrder: number): Particles =>
  new Particles(new PlaneGeometry(1, 1), SPRITE_VS, SPRITE_FS, capacity, now, renderOrder, false);
export const makeSolids = (capacity: number, now: IUniform<number>): Particles =>
  new Particles(new BoxGeometry(1, 1, 1, 3, 3, 3), SOLID_VS, SOLID_FS, capacity, now, 2, true);
export type { Particles };
