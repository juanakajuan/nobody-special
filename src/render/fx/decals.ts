import { DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, type Color, type IUniform } from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import { Instances } from './instances';
import { CREAM } from './palette';

/** Flat shapes on the ground, cut like paper. `a`, `b`, `c` mean something different for each; see the shader. */
export const Decal = {
  /** a: hole, 0 to 1. */
  Disc: 0,
  /** a: radius in metres, b: thickness, c: number of dashes (0 is solid). */
  Ring: 1,
  /** Telegraphs. a: progress, b: line weight, c: half arc or inner radius. */
  TeleCircle: 2, TeleLine: 3, TeleCone: 4, TeleRing: 5,
  /** a: progress, b: thickness. */
  Progress: 6,
  /** a: spikes, b: hole 0 to 1, c: outline share. */
  Burst: 7,
  /** a: progress. */
  Slash: 8, Claw: 9,
  /** a: progress, c: half arc. */
  Sound: 10, Ice: 11, Punch: 12,
  /** a: growth, b: 1 when evolved. */
  Vines: 13, Shadow: 14, Fire: 15, Pool: 16, Vortex: 17, Chalk: 18, Glue: 19,
  /** a: 0 calm to 1 hot, c: half arc. */
  Torch: 20,
  /** a: radius, b: thickness. */
  Pulse: 21,
  /** a: progress. */
  Swirl: 22,
  /** a: radius, b: thickness, c: 1 when it can absorb a hit. */
  Field: 23,
  Crack: 24, Crosswalk: 25,
  /** a: progress, 1 to 0 closes in. */
  Chevrons: 26,
  /** A ragged stripe along the angle. Half width in the second half size. */
  Scorch: 27,
} as const;
export type DecalId = (typeof Decal)[keyof typeof Decal];

const VS = /* glsl */ `
attribute vec4 iA; // x, z, half width, half height
attribute vec4 iB; // angle, shape, a, b
attribute vec4 iC; // colour, alpha
attribute vec4 iD; // second colour, c
attribute vec4 iE; // height, seed
varying vec2 vQ;
varying vec4 vB, vC, vD;
varying vec2 vHalf;
varying float vSeed;
varying vec3 vWorld;
void main() {
  vec2 q = position.xy * 2.0 * iA.zw;
  float c = cos(iB.x), s = sin(iB.x);
  vWorld = vec3(iA.x + c * q.x - s * q.y, iE.x, iA.y + s * q.x + c * q.y);
  vQ = q; vB = iB; vC = iC; vD = iD; vHalf = iA.zw; vSeed = iE.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;

const FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
uniform float uNow;
varying vec2 vQ;
varying vec4 vB, vC, vD;
varying vec2 vHalf;
varying float vSeed;
varying vec3 vWorld;
const float PI = 3.14159265;
float px;
float hash(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
float cut(float d) { return clamp(0.5 - d / px, 0.0, 1.0); }
float capsule(vec2 p, vec2 a, vec2 b, float r) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }
/** Signed distance to one straight edge of a star. phi is measured from the tip's axis, h is half a sector. */
float spike(float len, float phi, float h, float tip, float valley) {
  vec2 p = len * vec2(cos(phi), sin(phi)) - vec2(tip, 0.0);
  vec2 e = valley * vec2(cos(h), sin(h)) - vec2(tip, 0.0);
  return (p.x * e.y - p.y * e.x) / length(e);
}
float ecg(float a) {
  float f = fract(a * 5.0 / (2.0 * PI)) - 0.5;
  return max(0.0, 1.0 - abs(f + 0.05) * 22.0) - 0.6 * max(0.0, 1.0 - abs(f - 0.04) * 22.0);
}
void main() {
  vec2 q = vQ;
  px = max(1e-4, length(fwidth(q)) * 0.75);
  int shape = int(vB.y + 0.5);
  float a = vB.z, b = vB.w, c = vD.w;
  float R = vHalf.x;
  float len = length(q);
  float ang = atan(q.y, q.x);
  vec3 col = vC.rgb;
  vec3 col2 = vD.rgb;
  float al = 0.0;

  if (shape == 0) {
    al = cut(max(len - R, a * R - len));
  } else if (shape == 1) {
    float d = abs(len - a) - b * 0.5;
    if (c > 0.5) d = max(d, (abs(fract(ang / (2.0 * PI) * c + uNow * 0.05) - 0.5) - 0.3) * 2.0 * PI * len / c);
    al = cut(d);
  } else if (shape <= 5) {
    // Hostile telegraphs. An outer line you cannot miss, a quiet floor, and a hard-edged fill that arrives exactly on time.
    float edge; float fill;
    float w = b;
    if (shape == 2) { edge = len - R; fill = len - R * a; }
    else if (shape == 3) {
      vec2 h = abs(q) - vHalf;
      edge = max(h.x, h.y); fill = max(h.x, abs(q.y) - vHalf.y * a);
    } else if (shape == 4) {
      float side = (abs(ang) - c) * len;
      edge = max(len - R, side); fill = max(len - R * a, side);
    } else {
      edge = max(len - R, c - len); fill = max(len - mix(c, R, a), c - len);
    }
    float inside = cut(edge);
    float line = inside * cut(-edge - w);
    float full = cut(fill) * inside;
    float lead = full * cut(-fill - 0.07);
    float stripes = step(0.5, fract((vWorld.x + vWorld.z) * 0.55 - uNow * 0.5));
    al = inside * (0.17 + stripes * 0.07);
    al = mix(al, 0.55, full);
    col = mix(col, col2, lead * 0.75);
    al = max(al, lead * 0.85);
    col = mix(col, vC.rgb, line);
    al = max(al, line);
  } else if (shape == 6) {
    float turn = fract(ang / (2.0 * PI) + 0.25);
    float ring = abs(len - (R - b)) - b * 0.5;
    float done = step(turn, a);
    float dash = (abs(fract(turn * 28.0) - 0.5) - 0.28) * 2.0 * PI * len / 28.0;
    al = max(cut(ring) * done, cut(max(ring + b * 0.3, dash)) * 0.6);
    col = mix(col2, col, done);
    al = max(al, cut(len - (R - b * 1.5)) * 0.10);
  } else if (shape == 7) {
    float n = a;
    float t = ang / (2.0 * PI) * n + vSeed;
    float i = mod(floor(t), n);
    float h = PI / n;
    float tip = R * (n < 6.0 ? 1.0 : mix(0.68, 1.0, hash(i + floor(vSeed * 9.0))));
    float d = spike(len, abs(fract(t) - 0.5) * 2.0 * h, h, tip, R * (n < 6.0 ? 0.44 : 0.56));
    al = cut(max(d, b * R - len));
    col = mix(col, col2, cut(-d - c * R));
  } else if (shape == 8) {
    float d = max(len - R, R * 0.86 - length(q + vec2(R * 0.42, 0.0)));
    float sweep = mix(-1.5, 1.9, a);
    d = max(d, max(ang - sweep, sweep - 1.9 - ang) * len);
    al = cut(d);
    col = mix(col, col2, cut(len - R * 0.93));
  } else if (shape == 9) {
    float head = mix(-1.0, 1.35, min(1.0, a * 2.6)) * R;
    float tail = mix(-1.0, 1.0, max(0.0, a * 1.7 - 0.7)) * R;
    float d = 1e3;
    for (int k = -1; k <= 1; k++) {
      float fk = float(k);
      float x = q.x + fk * R * 0.12;
      float u = x / R;
      float y = q.y - fk * R * 0.42 + u * u * R * 0.22;
      d = min(d, abs(y) - R * 0.15 * max(0.0, 1.0 - u * u));
    }
    d = max(d, max(q.x - head, tail - q.x));
    al = cut(d);
    col = mix(col2, col, cut(d + R * 0.045));
  } else if (shape == 10) {
    float front = R * a;
    float side = (abs(ang) - c) * len;
    if (c > 3.1) side = -1.0;
    float d = 1e3; float gold = 0.0;
    for (int k = 0; k < 4; k++) {
      float fk = float(k);
      float w = 0.2 - fk * 0.045;
      float dk = abs(len - (front - fk * 0.52)) - w;
      if (k == 1) gold = cut(dk);
      d = min(d, dk);
    }
    d = max(d, max(side + 0.12, 0.45 - len));
    float fade = 1.0 - smoothstep(0.72, 1.0, a);
    al = cut(d) * fade;
    col = mix(col, col2, gold);
    al = max(al, cut(max(len - front, side)) * 0.16 * fade);
  } else if (shape == 11) {
    float n = floor(5.0 + c * 7.0);
    float t = (ang + c) / (2.0 * c) * n;
    float i = floor(t);
    float f = fract(t) - 0.5;
    float reach = R * mix(0.62, 1.0, hash(i + vSeed)) * min(1.0, a * 3.2);
    float w = 0.5 * (1.0 - smoothstep(0.15, 1.0, len / max(reach, 0.01)) * 1.0);
    float d = max((abs(f) - w) * len * 2.0 * c / n, max(len - reach, 0.55 + a * R * 0.55 * step(0.5, a) - len));
    d = max(d, (abs(ang) - c) * len);
    al = cut(d) * 0.92;
    col = mix(col, col2, step(0.0, f));
  } else if (shape == 12) {
    float n = 7.0;
    float t = (ang + c) / (2.0 * c) * n;
    float i = floor(t);
    float f = abs(fract(t) - 0.5);
    float grow = 1.0 - pow(1.0 - min(1.0, a * 1.6), 3.0);
    float far = R * mix(0.8, 1.08, hash(i + vSeed)) * grow;
    float near = R * mix(0.25, 1.02, smoothstep(0.25, 1.0, a));
    float w = 0.40 * clamp((len - near * 0.4) / max(0.05, far - near * 0.4), 0.0, 1.0);
    float d = max((f - w) * len * 2.0 * c / n, max(len - far, near - len));
    d = max(d, (abs(ang) - c) * len);
    al = cut(d);
    col = mix(col, col2, step(0.5, mod(i, 2.0)));
  } else if (shape == 13) {
    float reach = R * a;
    float bend = ang - 0.42 * sin(len * 2.6 + vSeed) - len * 0.12;
    float cell = 2.0 * PI / 6.0;
    float side = mod(bend, cell) - cell * 0.5;
    float arm = floor(bend / cell);
    float da = side * len;
    float stem = max(abs(da) - mix(0.10, 0.045, clamp(len / R, 0.0, 1.0)), len - reach);
    float at = len * 1.7 + hash(arm + vSeed) + step(0.0, da) * 0.5;
    vec2 lf = vec2((fract(at) - 0.5) / 1.7, abs(da) - 0.2);
    lf = vec2(lf.x * 0.8 + lf.y * 0.6, -lf.x * 0.6 + lf.y * 0.8);
    float leaf = max(max(length(lf - vec2(0.0, 0.12)), length(lf + vec2(0.0, 0.12))) - 0.23, len - reach);
    float bed = len - reach * (0.93 + 0.06 * sin(ang * 9.0 + vSeed));
    al = cut(bed) * 0.34;
    vec3 k = col * 0.42;
    float s = cut(stem);
    float l = cut(leaf);
    k = mix(k, col * 0.78, s);
    k = mix(k, mix(col, col * 1.25, step(0.0, lf.y)), l);
    al = max(al, max(s, l) * 0.95);
    if (b > 0.5) {
      for (int j = 0; j < 4; j++) {
        float fj = float(j);
        float fa = fj * 1.7 + vSeed;
        vec2 p = q - vec2(cos(fa), sin(fa)) * R * (j == 0 ? 0.0 : 0.58);
        float pr = 0.20 + 0.09 * abs(cos(atan(p.y, p.x) * 2.5));
        float open = clamp(a * 3.0 - 1.6, 0.0, 1.0);
        float fl = length(p) - pr * open;
        k = mix(k, vec3(1.0, 0.97, 0.88), cut(fl));
        k = mix(k, col2, cut(length(p) - 0.09 * open));
        al = max(al, cut(fl));
      }
    }
    col = k;
  } else if (shape == 14) {
    float teeth = abs(fract(ang * 14.0 / (2.0 * PI) + uNow * 0.12) - 0.5) * 0.24;
    float rim = R * a * (0.92 + 0.06 * sin(ang * 3.0 + vSeed)) - teeth;
    al = cut(len - rim) * 0.74;
    col = mix(col, col * 1.6, cut(-(len - rim) - 0.08) * 0.35);
    float blink = step(0.12, fract(uNow * 0.37 + vSeed));
    vec2 e = vec2(abs(q.x) - 0.17, q.y + 0.05);
    float eye = cut(length(e * vec2(1.0, mix(8.0, 1.5, blink))) - 0.085) * step(0.35, hash(vSeed)) * step(0.7, a);
    col = mix(col, col2, eye);
    al = max(al, eye * 0.95);
  } else if (shape == 15) {
    float t = floor(uNow * 9.0);
    float wob = 0.05 * sin(ang * 7.0 + t * 2.1 + vSeed) + 0.05 * sin(ang * 11.0 - t * 1.3);
    float d = len / (R * a) + wob;
    float u = px / max(R * a, 0.05);
    float o = clamp(0.5 - (d - 0.93) / u, 0.0, 1.0);
    float m = clamp(0.5 - (d - 0.68 - wob) / u, 0.0, 1.0);
    float core = len / (R * a) + 0.03 * sin(ang * 3.0 - t * 1.7 + vSeed) + 0.02 * sin(ang * 5.0 + t);
    float i = clamp(0.5 - (core - 0.3) / u, 0.0, 1.0);
    al = o * 0.5;
    col = mix(vC.rgb * 0.55, vC.rgb, m);
    al = mix(al, 0.62, m);
    col = mix(col, col2, i);
    al = mix(al, 0.85, i);
  } else if (shape == 16) {
    float rim = R * a * (0.88 + 0.09 * sin(ang * 3.0 + vSeed) + 0.05 * sin(ang * 5.0 - vSeed));
    float d = len - rim;
    al = cut(d) * 0.36;
    float edge = cut(abs(d + 0.05) - 0.035);
    al = max(al, edge * 0.7);
    float t = floor(uNow * 11.0) + floor(vSeed * 13.0);
    float th = hash(t) * PI;
    vec2 p = vec2(cos(th) * q.x + sin(th) * q.y, -sin(th) * q.x + cos(th) * q.y);
    float zig = (abs(fract(p.x * 1.4 + hash(t + 3.0)) - 0.5) - 0.25) * 0.75;
    float bolt = cut(max(abs(p.y - zig) - 0.055, len - rim * 0.86)) * step(0.18, hash(t + 7.0));
    col = mix(col, col2, bolt);
    al = max(al, bolt);
  } else if (shape == 17) {
    float r = max(len, 0.05);
    float phase = ang * 3.0 + log(r) * 4.2 + uNow * 8.0;
    float arm = sin(phase) * r / 5.2;
    float rim = len - R * a;
    float inside = cut(rim);
    al = inside * 0.2;
    float s = cut(arm + r * 0.1) * inside;
    al = mix(al, 0.46, s);
    col = mix(col * 0.5, mix(col, col2, step(0.5, fract(phase / (4.0 * PI)))), s);
    float dash = (abs(fract(ang / (2.0 * PI) * 16.0 + uNow * 1.1) - 0.5) - 0.3) * 2.0 * PI * len / 16.0;
    float hoop = cut(max(abs(rim + 0.08) - 0.06, dash));
    al = max(al, hoop * 0.8);
    col = mix(col, vD.rgb, hoop);
    col = mix(col, vec3(0.11, 0.10, 0.20), cut(len - 0.32 * a));
    al = max(al, cut(len - 0.32 * a) * 0.9);
  } else if (shape == 18) {
    // A chalk outline, cape and all.
    vec2 p = q * 1.05;
    float d = length(p - vec2(0.0, -0.78)) - 0.25;
    d = min(d, capsule(p, vec2(0.0, -0.4), vec2(0.0, 0.08), 0.2));
    d = min(d, capsule(p, vec2(-0.12, -0.42), vec2(-0.62, -0.68), 0.085));
    d = min(d, capsule(p, vec2(0.12, -0.42), vec2(0.6, -0.1), 0.085));
    d = min(d, capsule(p, vec2(-0.08, 0.1), vec2(-0.3, 0.74), 0.1));
    d = min(d, capsule(p, vec2(0.08, 0.1), vec2(0.34, 0.52), 0.1));
    float cape = max(max(abs(p.x - 0.02) - (0.2 + (p.y + 0.45) * 0.42), -(p.y + 0.45)), p.y - 0.5 - 0.07 * sin(p.x * 13.0));
    float line = cut(abs(d) - 0.035);
    float c2 = cut(abs(cape) - 0.022) * step(0.035, d);
    float grain = step(0.2, hash(floor(p.x * 24.0) + floor(p.y * 24.0) * 57.0));
    al = max(line, c2 * 0.8) * mix(0.5, 1.0, grain);
    float fillc = cut(d);
    al = max(al, fillc * 0.10);
  } else if (shape == 19) {
    float rim = R * a * (0.9 + 0.07 * sin(ang * 4.0 + vSeed) + 0.04 * sin(ang * 7.0));
    float d = len - rim;
    al = cut(d) * 0.6;
    vec2 g = q - vec2(-0.3, -0.35) * R;
    col = mix(col, col * 1.3, cut(length(g * vec2(1.0, 1.8)) - 0.26 * R));
    float e = cut(abs(d + 0.05) - 0.05);
    col = mix(col, col2, e);
    al = max(al, e * 0.95);
  } else if (shape == 20) {
    float side = (abs(ang) - c) * len;
    float d = max(max(len - R, side), 0.5 - len);
    float inside = cut(d);
    al = inside * mix(0.15, 0.34, a);
    al += inside * cut(len - R * 0.62) * mix(0.09, 0.14, a);
    al = max(al, inside * cut(-d - mix(0.05, 0.12, a)) * mix(0.42, 1.0, a));
  } else if (shape == 21) {
    float amp = 0.10 * a + 0.22;
    float rim = a + ecg(ang) * amp;
    float slope = (ecg(ang + 0.01) - ecg(ang - 0.01)) * amp / 0.02 / max(len, 0.2);
    float d = (abs(len - rim) - b * 0.5) / 1.0;
    d = abs(len - rim) / sqrt(1.0 + slope * slope) - b * 0.5;
    al = cut(d);
    float inner = abs(len - a * 0.78) - b * 0.18;
    float i = cut(inner);
    col = mix(col, col2, i);
    al = max(al, i * 0.8);
  } else if (shape == 22) {
    float k = 1.0 - a;
    float r = max(len, 0.04);
    float phase = ang * 3.0 - r * 5.0 / R + a * 9.0;
    float d = (sin(phase) + 0.15) * r / 4.5;
    d = max(d, max(len - R * k, 0.1 - len));
    al = cut(d);
    col = mix(col, col2, step(0.0, cos(phase)));
  } else if (shape == 23) {
    float t = ang + uNow * 0.25;
    float seg = PI / 3.0;
    float w = mod(t, seg) - seg * 0.5;
    float hexr = len * cos(w) / 0.94;
    float d = abs(hexr - a) - b * 0.5;
    float gap = (abs(abs(w) - seg * 0.5) * len);
    d = max(d, 0.13 - gap);
    al = cut(hexr - a) * 0.10;
    al = max(al, cut(d) * 0.85);
    float inner = cut(abs(hexr - a * 0.88) - 0.035) * c;
    col = mix(col, col2, inner);
    al = max(al, inner * 0.9);
  } else if (shape == 24) {
    float bend = ang + 0.16 * (abs(fract(len * 1.3 + vSeed) - 0.5) * 4.0 - 1.0) / max(0.7, len);
    float cell = 2.0 * PI / a;
    float i = floor(bend / cell);
    float da = (mod(bend, cell) - cell * (0.3 + 0.4 * hash(i + vSeed))) * len;
    float reach = R * mix(0.55, 1.0, hash(i * 3.0 + vSeed));
    al = cut(max(abs(da) - b * max(0.0, 1.0 - len / reach), len - reach));
  } else if (shape == 25) {
    al = cut(max(len - R, (abs(fract(q.x * 0.8) - 0.5) - 0.28) / 0.8)) * 0.5;
  } else if (shape == 26) {
    float n = 24.0;
    float t = fract(ang / (2.0 * PI) * n) - 0.5;
    float w = 2.0 * PI * len / n;
    float at = R * mix(0.55, 0.95, a);
    float d = abs(len - at - abs(t) * w * 0.9) - 0.14;
    al = cut(max(d, (abs(t) - 0.36) * w));
  } else if (shape == 27) {
    float rag = 0.12 * sin(q.x * 6.0 + uNow * 9.0) + 0.08 * sin(q.x * 13.0 - uNow * 14.0);
    float d = max(abs(q.y) - vHalf.y * (0.72 + rag), abs(q.x) - vHalf.x + abs(q.y));
    al = cut(d) * 0.55;
    float inner = cut(d + vHalf.y * 0.4);
    col = mix(col, col2, inner);
  }
  al *= vC.a;
  if (al < 0.004) discard;
  gl_FragColor = vec4(applyFog(col, vWorld), al);
}`;

export class DecalLayer {
  readonly mesh: Mesh;
  private readonly inst: Instances;
  private readonly mat: ShaderMaterial;

  constructor(capacity: number, renderOrder: number, bias: number, now: IUniform<number>, depthTest = true) {
    this.inst = new Instances(new PlaneGeometry(1, 1), ['iA', 'iB', 'iC', 'iD', 'iE'], capacity);
    this.mat = new ShaderMaterial({
      vertexShader: VS, fragmentShader: FS, uniforms: { ...atmosphere, uNow: now },
      transparent: true, depthWrite: false, depthTest, side: DoubleSide,
      polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -bias,
    });
    this.mesh = new Mesh(this.inst.geometry, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
  }
  begin(): void {
    this.inst.rewind();
  }
  push(shape: DecalId, x: number, z: number, hx: number, hz: number, angle: number, a: number, b: number, c: number, col: Color, col2: Color, alpha: number, seed = 0, height = 0.03): void {
    const o = this.inst.take();
    if (o < 0) return;
    const d = this.inst.data;
    d[o] = x; d[o + 1] = z; d[o + 2] = hx; d[o + 3] = hz;
    d[o + 4] = angle; d[o + 5] = shape; d[o + 6] = a; d[o + 7] = b;
    d[o + 8] = col.r; d[o + 9] = col.g; d[o + 10] = col.b; d[o + 11] = alpha;
    d[o + 12] = col2.r; d[o + 13] = col2.g; d[o + 14] = col2.b; d[o + 15] = c;
    d[o + 16] = height; d[o + 17] = seed;
  }
  end(): void {
    this.mesh.visible = this.inst.finish() > 0;
  }
  dispose(): void {
    this.inst.geometry.dispose();
    this.mat.dispose();
  }
}

/** A decal that plays by itself. Fields ending in 0 and 1 are its start and end values. */
export interface Stamp {
  hostile: boolean;
  shape: DecalId;
  x: number; z: number; angle: number;
  /** Negative while waiting to start. */
  t: number;
  life: number;
  r0: number; r1: number;
  /** 0 keeps it square. Otherwise the half height. */
  hz: number;
  a0: number; a1: number;
  b0: number; b1: number;
  c: number;
  col: Color; col2: Color;
  alpha: number;
  /** Share of its life before it starts to fade. 1 cuts off abruptly. */
  hold: number;
  /** Ease-out power for the radius. 1 is linear. */
  ease: number;
  /** Whether `a` is a radius that should follow r (rings), or its own value. */
  ringWeight: number;
  seed: number;
  height: number;
  on: boolean;
}

export class Stamps {
  private readonly all: Stamp[] = Array.from({ length: 170 }, () => ({
    hostile: false, shape: Decal.Disc, x: 0, z: 0, angle: 0, t: 0, life: 1, r0: 1, r1: 1, hz: 0, a0: 0, a1: 1, b0: 0, b1: 0, c: 0,
    col: CREAM, col2: CREAM, alpha: 1, hold: 0.5, ease: 3, ringWeight: 0, seed: 0, height: 0.03, on: false,
  }));
  private at = 0;

  /** Claims a slot, replacing the oldest, with sane defaults. The caller adjusts the fields it cares about. */
  add(shape: DecalId, x: number, z: number, life: number, col: Color, col2: Color): Stamp {
    const s = this.all[this.at];
    this.at = (this.at + 1) % this.all.length;
    s.hostile = false; s.shape = shape; s.x = x; s.z = z; s.angle = 0; s.t = 0; s.life = life; s.r0 = 0; s.r1 = 1; s.hz = 0;
    s.a0 = 0; s.a1 = 1; s.b0 = 0; s.b1 = 0; s.c = 0; s.col = col; s.col2 = col2; s.alpha = 1; s.hold = 0.5; s.ease = 3;
    s.ringWeight = 0; s.seed = (x * 7.3 + z * 3.1) % 1; s.height = 0.03; s.on = true;
    return s;
  }
  /** An expanding hoop whose line thins from `w` to nothing. */
  hoop(x: number, z: number, r0: number, r1: number, w: number, life: number, col: Color, delay = 0): Stamp {
    const s = this.add(Decal.Ring, x, z, life, col, col);
    s.r0 = r0; s.r1 = r1; s.ringWeight = w; s.t = -delay; s.hold = 0.7;
    return s;
  }
  draw(friendly: DecalLayer, hostile: DecalLayer, dt: number): void {
    for (let i = 0; i < this.all.length; i++) {
      const s = this.all[i];
      if (!s.on) continue;
      s.t += dt;
      if (s.t < 0) continue;
      if (s.t >= s.life) { s.on = false; continue; }
      const k = s.t / s.life;
      const e = 1 - Math.pow(1 - k, s.ease);
      const r = s.r0 + (s.r1 - s.r0) * e;
      const alpha = s.alpha * (k > s.hold ? 1 - (k - s.hold) / (1 - s.hold) : 1);
      const layer = s.hostile ? hostile : friendly;
      if (s.ringWeight > 0) {
        const w = s.ringWeight * (1 - k * k);
        layer.push(s.shape, s.x, s.z, r + w + 0.6, r + w + 0.6, s.angle, r, w, s.c, s.col, s.col2, alpha, s.seed, s.height);
      } else {
        layer.push(s.shape, s.x, s.z, r, s.hz > 0 ? s.hz : r, s.angle, s.a0 + (s.a1 - s.a0) * k, s.b0 + (s.b1 - s.b0) * k, s.c, s.col, s.col2, alpha, s.seed, s.height);
      }
    }
  }
  clear(): void {
    for (const s of this.all) s.on = false;
  }
}
