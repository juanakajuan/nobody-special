import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector4, type Texture } from 'three';
import type { StageDef } from '../../sim/data/stages';
import type { StageId } from '../../sim/types';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import type { Hours } from './moods';
import { NOISE_GLSL } from './noise';
import { SIGNS_GLSL, wordIndex, type Word } from './signs';

export type Quality = 'low' | 'medium' | 'high';
export const POOLS: Readonly<Record<Quality, number>> = { low: 8, medium: 12, high: 16 };

/** How far the ground reaches in a direction with no limit. Fog has covered it long before. */
const REACH = 75;

const id = (w: Word): string => String(wordIndex(w));

/**
 * One function per district: `vec3 paint(vec2 p, out float wet, inout vec3 emit)` returns the paint colour at p (metres).
 * `wet` mixes in a reflection, `emit` is light of its own. gPx is the size of a pixel in metres, per axis.
 */
const PAINT: Readonly<Record<StageId, string>> = {
  lantern: /* glsl */ `
// Running-bond stones. Returns joint coverage; k is a random number per stone.
float stones(vec2 p, vec2 size, float joint, out float k) {
  float row = floor(p.y / size.y);
  float x = p.x + size.x * (0.5 * mod(row, 2.0) + 0.16 * hash(ivec2(int(row), 5)));
  float col = floor(x / size.x);
  k = hash(ivec2(int(col), int(row)));
  return max(stripe(every(x, size.x), joint, gPx.x), stripe(every(p.y, size.y), joint, gPx.y));
}
vec3 paint(vec2 p, out float wet, inout vec3 emit) {
  wet = 0.0;
  float worn = fbm(p * 0.16);
  float grime = fbm(p * vec2(0.5, 0.9) + 40.0);
  float az = abs(p.y);
  float k, j;
  vec3 c;
  float tram = min(abs(p.y - 3.1), abs(p.y + 3.1));
  if (p.y < -15.0) {
    j = stones(p, vec2(1.3, 1.0), 0.022, k);
    c = mix(vec3(0.68, 0.58, 0.54), vec3(0.74, 0.64, 0.58), k);
  } else if (p.y > 16.0) {
    j = stones(p, vec2(1.9, 0.95), 0.024, k);
    c = mix(vec3(0.60, 0.52, 0.50), vec3(0.68, 0.58, 0.53), k);
  } else if (tram < 1.3) {
    j = stones(p.yx, vec2(0.65, 0.42), 0.018, k);
    c = mix(vec3(0.53, 0.45, 0.48), vec3(0.58, 0.49, 0.50), k);
  } else {
    j = stones(p, vec2(0.74, 0.42), 0.02, k);
    c = mix(vec3(0.66, 0.53, 0.52), vec3(0.72, 0.58, 0.54), k);
    if (k > 0.94) c = mix(c, vec3(0.56, 0.51, 0.56), 0.6);
    if (k < 0.05) c = mix(c, vec3(0.74, 0.50, 0.44), 0.6);
  }
  c *= 0.90 + 0.22 * worn;
  c = mix(c, c * vec3(0.74, 0.70, 0.78), j * 0.62);
  c *= 1.0 - 0.10 * smoothstep(0.55, 0.8, grime);
  // Kerbs, with a shadow line on the low side.
  float kerb = min(abs(p.y + 15.0), abs(p.y - 16.0));
  float low = p.y < 0.0 ? p.y + 15.0 : 16.0 - p.y;
  c = mix(c, c * 0.62, smoothstep(0.42, 0.12, low) * step(0.0, low) * 0.8);
  c = mix(c, vec3(0.80, 0.69, 0.60), stripe(kerb, 0.13, gPx.y));
  c = mix(c, c * 0.7, stripe(kerb, 0.13, gPx.y) * stripe(every(p.x, 1.6), 0.02, gPx.x));
  // Tram rails: groove, then steel that catches the light.
  float rail = min(abs(tram - 0.72), 9.0);
  c = mix(c, vec3(0.26, 0.20, 0.27), stripe(rail, 0.11, gPx.y));
  float shine = 0.65 + 0.35 * sin(p.x * 0.35 + worn * 6.0);
  float steel = stripe(rail - 0.025, 0.038, gPx.y);
  c = mix(c, vec3(0.80, 0.74, 0.74), steel * shine);
  wet = steel * 0.5;
  c = mix(c, c * 0.72, stripe(abs(tram - 1.3), 0.04, gPx.y));
  // Market pitches: worn corner marks and a number of pips.
  vec2 bay = vec2(every(p.x, 5.5), az - 10.2);
  float edge = abs(boxDist(bay, vec2(2.2, 1.5)));
  float corner = step(1.55, abs(bay.x)) * step(0.85, abs(bay.y));
  float mark = stripe(edge, 0.05, max(gPx.x, gPx.y)) * corner * step(0.35, hash(ivec2(int(floor(p.x / 5.5 + 0.5)), p.y > 0.0 ? 1 : 2)));
  c = mix(c, vec3(0.93, 0.86, 0.74), mark * smoothstep(0.28, 0.5, grime) * 0.8);
  // Drain covers in the street and grates in the gutter.
  ivec2 cc; vec2 cp;
  if (coverAt(p, cc, cp)) {
    float r = length(cp); float px = max(gPx.x, gPx.y);
    vec3 iron = vec3(0.40, 0.34, 0.40);
    float bars = max(stripe(every(cp.x + cp.y, 0.16), 0.028, px), stripe(every(cp.x - cp.y, 0.16), 0.028, px));
    iron *= 1.0 - 0.35 * bars * inside(r - 0.36, px);
    iron *= 1.0 - 0.35 * stripe(r - 0.39, 0.025, px);
    c = mix(c, c * 0.65, inside(r - 0.56, 0.1));
    c = mix(c, iron, inside(r - 0.48, px));
  }
  vec2 g = vec2(every(p.x + 3.0, 16.0), low - 0.36);
  c = mix(c, vec3(0.20, 0.16, 0.23), inside(boxDist(g, vec2(0.42, 0.2)), gPx.y) * (1.0 - 0.75 * stripe(every(g.x, 0.14), 0.03, gPx.x)));
  // Strings of lanterns hang above the picture. Only their shadows come into it.
  float sx = every(p.x - 4.0, 22.0);
  float n = floor((p.x - 4.0) / 22.0 + 0.5);
  float cord = sx + 1.4 * sin(p.y * 0.16 + n) + 0.05 * sin(uTime * 0.7 + p.y * 0.3);
  float lan = length(vec2(cord + 0.28, every(p.y, 2.75)) * vec2(1.0, 1.0));
  float sh = max(stripe(cord, 0.025, gPx.x), inside(lan - 0.26, 0.05));
  c *= 1.0 - 0.32 * uCast * sh;
  c = mix(c, vec3(0.92, 0.84, 0.72), 0.55 * speck(p, 3.1, 0.05));
  c = mix(c, vec3(0.86, 0.46, 0.26), 0.6 * speck(p + 9.0, 4.7, 0.045));
  return c;
}`,

  interchange: /* glsl */ `
vec3 paint(vec2 p, out float wet, inout vec3 emit) {
  wet = 0.0;
  float ax = abs(p.x);
  float worn = fbm(p * vec2(0.35, 0.1));
  float grit = noise(p * 9.0);
  vec3 c = vec3(0.45, 0.52, 0.56) * (0.90 + 0.18 * worn) * (0.965 + 0.07 * grit);
  // Lanes: [1.3, 7], [7, 12.7], [12.7, 18.4]. Wheels polish two darker tracks into each.
  float lane = clamp(floor((ax - 1.3) / 5.7), 0.0, 2.0);
  float inLane = ax - 1.3 - lane * 5.7 - 2.85;
  c *= 1.0 - 0.09 * smoothstep(0.75, 0.1, abs(abs(inLane) - 1.05)) * step(1.3, ax);
  // Newer patches, sealed at the edges.
  ivec2 pc = ivec2(floor(p / vec2(9.0, 13.0)));
  vec2 pr = hash2(pc + 31);
  if (pr.x > 0.62) {
    vec2 q = p - (vec2(pc) + 0.5) * vec2(9.0, 13.0) - (hash2(pc + 77) - 0.5) * vec2(3.0, 4.0);
    float d = boxDist(q, vec2(0.9 + pr.y * 1.6, 1.4 + pr.y * 2.6));
    c = mix(c, c * mix(0.84, 1.10, step(0.5, pr.y)), inside(d, gPx.x));
    c = mix(c, vec3(0.27, 0.30, 0.34), stripe(d, 0.045, gPx.x) * 0.8);
  }
  // Sealed cracks wander across the lanes.
  float cz = every(p.y + 2.2 * noise(vec2(p.x * 0.4, 3.0)) + 0.5 * noise(vec2(p.x * 2.0, 8.0)), 17.0);
  c = mix(c, vec3(0.29, 0.31, 0.35), stripe(cz, 0.035, gPx.y) * 0.7 * step(0.5, noise(vec2(p.x * 0.21, floor(p.y / 17.0 + 0.5) * 7.0))));
  // Tyre marks: pairs of arcs, darkest where the brakes bit.
  for (int i = 0; i < 2; i++) {
    float cell = 26.0 + float(i) * 11.0;
    float n = floor(p.y / cell);
    vec2 h = hash2(ivec2(int(n), 40 + i));
    float v = p.y / cell - n;
    float side = (h.x * 2.0 - 1.0) * 14.0;
    float bend = side + (h.y - 0.5) * 9.0 * v * v;
    float t = min(abs(p.x - bend - 0.72), abs(p.x - bend + 0.72));
    float bite = smoothstep(0.0, 0.15, v) * smoothstep(0.92, 0.35, v);
    c *= 1.0 - 0.42 * bite * inside(t - 0.11, 0.07) * (0.7 + 0.3 * noise(vec2(p.x * 12.0, p.y * 0.7)));
  }
  // Oil under where cars have waited.
  vec2 oc = vec2(inLane, every(p.y, 6.5));
  float drip = hash(ivec2(int(lane) + (p.x < 0.0 ? 10 : 0), int(floor(p.y / 6.5 + 0.5))));
  c *= 1.0 - 0.26 * step(0.6, drip) * smoothstep(0.85, 0.2, length(oc * vec2(1.0, 0.7)) + 0.35 * noise(p * 3.0));

  // Paint.
  float wear = smoothstep(0.24, 0.42, noise(p * 3.7) * 0.5 + noise(p * 0.7) * 0.5);
  vec3 white = vec3(0.93, 0.92, 0.86);
  vec3 yellow = vec3(0.98, 0.74, 0.27);
  float m = 0.0;
  float dash = inside(abs(every(p.y, 8.0)) - 1.6, gPx.y);
  m = max(m, stripe(abs(ax - 7.0), 0.085, gPx.x) * dash);
  m = max(m, stripe(abs(ax - 12.7), 0.085, gPx.x) * dash);
  m = max(m, stripe(abs(ax - 18.4), 0.11, gPx.x));
  // Lane words and arrows.
  float cellZ = floor(p.y / 32.0);
  vec2 lp = vec2(p.x < 0.0 ? -inLane : inLane, p.y - (cellZ + 0.5) * 32.0);
  vec2 lh = hash2(ivec2(int(cellZ) * 7 + int(lane), p.x < 0.0 ? 3 : 4));
  if (ax > 1.3 && ax < 18.4) {
    vec2 s = vec2(11.5, 2.7);
    vec2 uv = lp / s + 0.5;
    uv.y = 1.0 - uv.y;
    int w = lh.x < 0.35 ? ${id('SLOW')} : -1;
    if (w >= 0) m = max(m, word(w, uv, dFdx(p) / s, dFdy(p) / s));
    if (lh.x > 0.62) {
      vec2 q = lp * vec2(1.0, 0.62);
      if (p.x > 0.0) q.y = -q.y;
      float stem = boxDist(q - vec2(0.0, 0.5), vec2(0.13, 1.0));
      float head = max(abs(q.x) * 1.0 - (q.y + 1.5) * 0.62, q.y + 0.45);
      m = max(m, inside(min(stem, head), gPx.x));
    }
  }
  c = mix(c, white, m * wear * 0.88);
  // Central reservation: amber hatching between double lines.
  float y = max(stripe(ax - 1.3, 0.08, gPx.x), stripe(ax - 1.02, 0.05, gPx.x));
  y = max(y, stripe(every(p.y + ax * 1.1, 2.6), 0.2, gPx.y) * inside(ax - 1.0, gPx.x));
  c = mix(c, yellow, y * mix(0.55, 0.9, wear));
  // Hard shoulder.
  c = mix(c, c * vec3(0.92, 0.9, 0.9), step(18.4, ax));
  c = mix(c, yellow, 0.75 * wear * stripe(every(p.y + p.x, 5.0), 0.12, gPx.y) * inside(abs(ax - 19.3) - 0.5, gPx.x));
  // Expansion joints: a steel comb every 36 m.
  float ez = every(p.y - 10.0, 36.0);
  c = mix(c, vec3(0.34, 0.37, 0.42), inside(abs(ez) - 0.42, gPx.y));
  float comb = stripe(every(p.x, 0.3), 0.075, gPx.x) * inside(abs(abs(ez) - 0.18) - 0.14, gPx.y);
  c = mix(c, vec3(0.70, 0.73, 0.75), comb * 0.85);
  c = mix(c, vec3(0.13, 0.15, 0.21), stripe(ez, 0.05, gPx.y));
  // Cat's eyes.
  float eye = min(abs(ax - 7.0), abs(ax - 12.7));
  float e = inside(length(vec2(eye, every(p.y - 4.0, 8.0))) - 0.075, max(gPx.x, gPx.y));
  float ey = inside(length(vec2(ax - 18.75, every(p.y, 4.0))) - 0.07, max(gPx.x, gPx.y));
  emit += vec3(0.95, 0.93, 0.80) * e * 0.75 + vec3(1.0, 0.62, 0.22) * ey * 0.85;
  c = mix(c, vec3(0.92, 0.85, 0.72), 0.5 * speck(p, 5.3, 0.05));
  return c;
}`,

  towers: /* glsl */ `
vec3 paint(vec2 p, out float wet, inout vec3 emit) {
  wet = 0.0;
  float px = max(gPx.x, gPx.y);
  float edge = 40.0 - max(abs(p.x), abs(p.y));
  float worn = fbm(p * 0.14 + 5.0);
  // Membrane in welded sheets.
  float row = floor(p.y / 2.4);
  float x = p.x + hash(ivec2(int(row), 8)) * 9.0;
  float k = hash(ivec2(int(floor(x / 9.0)), int(row)));
  vec3 c = mix(vec3(0.56, 0.66, 0.63), vec3(0.62, 0.71, 0.67), k) * (0.91 + 0.18 * worn);
  c *= 1.0 - 0.16 * smoothstep(0.22, 0.0, p.y - row * 2.4);
  c = mix(c, c * 1.13, stripe(p.y - row * 2.4 - 0.05, 0.035, gPx.y));
  c = mix(c, c * 0.82, stripe(every(x, 9.0), 0.03, gPx.x));
  c *= 0.975 + 0.05 * noise(p * 7.0);
  // Repairs, each a slightly different green from the last.
  ivec2 rc = ivec2(floor(p / 11.0));
  vec2 rh = hash2(rc + 900);
  if (rh.x > 0.55) {
    vec2 q = p - (vec2(rc) + 0.25 + 0.5 * hash2(rc + 400)) * 11.0;
    float d = boxDist(q, vec2(0.6 + rh.y, 0.5 + 0.6 * rh.x));
    c = mix(c, rh.y > 0.5 ? vec3(0.50, 0.62, 0.62) : vec3(0.68, 0.73, 0.66), inside(d, px) * 0.75);
    c = mix(c, c * 0.8, stripe(d, 0.03, px));
  }
  // Ballast round the edge.
  float peb = noise(p * 5.0) * 0.6 + noise(p * 11.0) * 0.4;
  c = mix(c, vec3(0.60, 0.63, 0.61) * (0.84 + 0.24 * peb), inside(edge - 1.6, px));
  c = mix(c, vec3(0.40, 0.48, 0.52), stripe(edge - 1.66, 0.07, px));
  // Walkways: a painted path from the pad to each side.
  vec2 a = abs(p);
  vec2 way = a.x > a.y ? vec2(p.y, a.x) : vec2(p.x, a.y);
  float inWay = step(9.6, way.y) * step(1.75, edge);
  float wear = smoothstep(0.22, 0.4, noise(p * 2.9) * 0.5 + noise(p * 0.6 + 3.0) * 0.5);
  vec3 yellow = vec3(1.0, 0.70, 0.24);
  float worded = 0.55 + 0.45 * wear;
  c = mix(c, c * vec3(0.88, 0.94, 0.95), inside(abs(way.x) - 1.1, px) * inWay);
  c = mix(c, yellow, stripe(abs(way.x) - 1.1, 0.07, px) * inWay * wear * 0.9);
  c = mix(c, yellow, inWay * wear * 0.9 * inside(abs(way.x) - 0.5, px) * stripe(every(way.y - abs(way.x) * 0.9, 4.0), 0.11, px) * 0.9);
  // Helipad.
  float r = length(p);
  c = mix(c, vec3(0.33, 0.50, 0.54) * (0.93 + 0.14 * worn), inside(r - 9.2, px));
  vec3 cream = vec3(0.95, 0.93, 0.84);
  c = mix(c, yellow, stripe(r - 8.55, 0.3, px) * mix(0.7, 0.96, wear));
  c = mix(c, cream, stripe(r - 6.4, 0.09, px) * step(0.12, abs(every(atan(p.y, p.x) * 6.0 / 3.14159, 1.0))) * wear * 0.8);
  float hd = min(boxDist(vec2(a.x - 1.7, p.y), vec2(0.42, 2.7)), boxDist(p, vec2(1.7, 0.42)));
  c = mix(c, cream, inside(hd, px) * mix(0.72, 0.96, wear));
  // Words.
  vec2 dx = dFdx(p), dy = dFdy(p);
  vec2 s = vec2(9.0, 1.2);
  vec2 u1 = (p - vec2(0.0, -11.2)) / s + 0.5; u1.y = 1.0 - u1.y;
  c = mix(c, cream, 0.9 * worded * word(${id('ROOF 61')}, u1, dx / s, dy / s));
  vec2 s2 = vec2(12.0, 1.5);
  vec2 q2 = vec2(every(p.x - 14.0, 28.0), p.y + 35.6);
  vec2 u2 = q2 / s2 + 0.5; u2.y = 1.0 - u2.y;
  worded *= step(a.x, 28.0);
  c = mix(c, yellow, worded * word(${id('MIND THE EDGE')}, u2, dx / s2, dy / s2));
  vec2 u3 = vec2(q2.x, p.y - 35.2) / s2 + 0.5; u3.y = 1.0 - u3.y;
  c = mix(c, yellow, worded * word(${id('NO SMOKING')}, u3, dx / s2, dy / s2));

  // Puddles hold the windows of the towers opposite, stretched and trembling.
  float pud = fbm(p * vec2(0.20, 0.30) + 11.0);
  float water = smoothstep(0.735, 0.748, pud) * step(1.8, edge);
  c = mix(c, c * 0.78, smoothstep(0.705, 0.735, pud) * step(1.8, edge));
  if (water > 0.0) {
    vec3 v = normalize(vec3(p.x, 0.0, p.y) - cameraPosition);
    vec2 q = p + v.xz / max(0.2, -v.y) * 7.0;
    float ring = 0.0;
    if (uRain > 0.0) {
      vec2 rp = p * 1.7; ivec2 ri = ivec2(floor(rp));
      vec2 h = hash2(ri + 71);
      float t = fract(uTime * 0.9 + h.x);
      ring = sin(clamp((length(fract(rp) - 0.25 - 0.5 * h) - t * 0.42) * 30.0, -3.14, 3.14)) * (1.0 - t) * uRain;
    }
    q.x += 0.10 * sin(q.y * 5.0 + uTime * 1.3) + ring * 0.10;
    q.y += 0.12 * sin(q.x * 3.0 - uTime * 0.9);
    vec2 w = vec2(1.15, 1.9);
    ivec2 wi = ivec2(floor(q / w));
    vec2 f = abs(fract(q / w) - 0.5);
    float pane = smoothstep(0.40, 0.34, f.x) * smoothstep(0.40, 0.28, f.y);
    float on = step(1.0 - uWindows * 0.62, hash(wi + 555));
    vec3 lit = hash(wi + 12) > 0.35 ? vec3(1.0, 0.82, 0.48) : vec3(0.66, 0.95, 0.86);
    vec3 mirror = mix(uDeep, uSky, 0.34) * 0.92;
    float dayness = smoothstep(0.62, 0.8, dot(uFloor, vec3(0.333)));
    float glowing = 1.0 - 0.7 * dayness;
    emit += water * (mirror * mix(0.72, 0.34, dayness) + lit * pane * on * 0.62 * glowing + vec3(0.12) * max(0.0, ring));
    c *= 1.0 - water * mix(0.86, 0.50, dayness);
    wet = water * 0.4;
  }
  return c;
}`,

  pier: /* glsl */ `
vec3 paint(vec2 p, out float wet, inout vec3 emit) {
  wet = 0.0;
  float px = max(gPx.x, gPx.y);
  // Boards run out to sea. Every board is its own piece of wood.
  float W = 0.44;
  float col = floor(p.x / W);
  float fx = p.x - (col + 0.5) * W;
  float len = 5.6;
  float z = p.y + hash(ivec2(int(col), 3)) * len;
  float rowZ = floor(z / len);
  vec2 k = hash2(ivec2(int(col), int(rowZ)));
  vec3 c = mix(vec3(0.65, 0.59, 0.53), vec3(0.74, 0.67, 0.59), k.x);
  if (k.y > 0.88) c = vec3(0.77, 0.67, 0.55);
  if (k.y < 0.14) c = vec3(0.61, 0.57, 0.54);
  float worn = fbm(p * 0.13 + 2.0);
  c *= 0.91 + 0.18 * worn;
  float grain = noise(vec2(p.x * 16.0 + k.x * 60.0, p.y * 0.8 + k.y * 40.0));
  c *= 0.95 + 0.10 * grain;

  // Paint: what is left of last summer's games. One per 26 m.
  float cell = floor(p.x / 26.0);
  float g = hash(ivec2(int(cell), 61));
  vec2 q = vec2(p.x - (cell + 0.5) * 26.0, p.y - (g > 0.5 ? 9.0 : -9.0));
  vec3 cream = vec3(0.93, 0.86, 0.72), coral = vec3(0.84, 0.42, 0.30), teal = vec3(0.27, 0.56, 0.55), gold = vec3(0.95, 0.72, 0.30);
  float wear = smoothstep(0.30, 0.52, 0.55 * noise(vec2(p.x * 5.0, p.y * 1.1)) + 0.45 * noise(p * 0.8)) * (k.x > 0.12 ? 1.0 : 0.25);
  float r = length(q);
  int game = int(g * 7.99) % 4;
  vec4 paintOn = vec4(0.0);
  if (game == 0) {            // target
    float ringNo = floor(r / 0.95);
    float on = inside(r - 4.75, px);
    paintOn = vec4(mod(ringNo, 2.0) < 0.5 ? coral : cream, on);
  } else if (game == 1) {     // hopscotch, going sideways
    vec2 b = vec2(q.x + 6.0, q.y);
    float n = floor(b.x / 1.4);
    bool twin = mod(n, 3.0) == 2.0;
    float d = twin ? abs(abs(b.y) - 0.7) - 0.7 : abs(b.y) - 0.7;
    float on = n >= 0.0 && n < 9.0 ? 1.0 : 0.0;
    vec2 e = vec2(every(b.x, 1.4), twin ? min(abs(abs(b.y) - 1.4), abs(b.y)) : abs(abs(b.y) - 0.7));
    float line = max(stripe(e.x, 0.06, px) * inside(d, px), stripe(e.y, 0.06, px));
    float fill = inside(d, px) * step(0.5, hash(ivec2(int(n), 9))) * 0.75;
    paintOn = vec4(fill > 0.3 ? mix(gold, cream, line) : cream, max(line, fill) * on);
  } else if (game == 2) {     // sunburst
    float a = atan(q.y, q.x);
    float ray = step(0.0, sin(a * 9.0));
    paintOn = vec4(ray > 0.5 ? teal : cream, inside(r - 4.6, px) * inside(1.5 - r, px));
    if (r < 1.5) paintOn = vec4(gold, inside(r - 1.2, px));
  } else {                    // bowling lanes
    float ln = floor((q.y + 3.6) / 1.8);
    float on = inside(abs(q.x) - 7.0, px) * inside(abs(q.y) - 3.6, px);
    paintOn = vec4(mod(ln, 2.0) < 0.5 ? teal : cream, on * 0.9);
    float arrow = abs(every(q.x, 3.5)) + abs(every(q.y - 0.9, 1.8)) * 1.2;
    paintOn.rgb = mix(paintOn.rgb, coral, inside(arrow - 0.42, px));
  }
  c = mix(c, paintOn.rgb * (0.93 + 0.1 * grain), paintOn.a * wear * 0.74);

  // Damp patches, darker along the grain.
  float damp = smoothstep(0.655, 0.685, fbm(p * vec2(0.36, 0.16) + 23.0) + 0.06 * (k.x - 0.5));
  c = mix(c, c * vec3(0.80, 0.81, 0.86), damp);
  wet = damp * 0.10 * (0.5 + grain);

  // Gaps show the sea: black, with a glint now and then.
  float gap = stripe(abs(fx) - W * 0.5, 0.022, gPx.x);
  float butt = stripe(every(z, len), 0.022, gPx.y);
  c = mix(c, c * 1.12, stripe(fx + W * 0.5 - 0.05, 0.02, gPx.x));
  c = mix(c, vec3(0.22, 0.18, 0.22), max(gap, butt) * 0.72);
  float glint = smoothstep(0.80, 0.95, noise(vec2(p.x * 1.3, p.y * 1.7 - uTime * 0.9)));
  emit += uSky * gap * glint * 0.55;
  // Two nails wherever a board crosses a joist.
  vec2 nail = vec2(abs(fx) - 0.12, every(p.y, 1.87));
  c = mix(c, vec3(0.30, 0.24, 0.27), inside(length(nail) - 0.03, px) * 0.8);
  // Kerb boards along both sides.
  float e = 23.0 - abs(p.y);
  if (e < 0.75) {
    c = mix(vec3(0.66, 0.52, 0.42), vec3(0.72, 0.58, 0.46), hash(ivec2(int(floor(p.x / 3.7)), 17))) * (0.94 + 0.1 * noise(vec2(p.x * 0.9, p.y * 15.0)));
    c = mix(c, vec3(0.18, 0.15, 0.2), max(stripe(e - 0.73, 0.03, gPx.y), stripe(every(p.x, 3.7), 0.025, gPx.x)));
    wet = 0.0;
  }
  c = mix(c, vec3(0.95, 0.88, 0.72), 0.6 * speck(p, 4.3, 0.05));
  return c;
}`,
};

/** Shared with the steam that rises from the same covers. */
export const COVER_GLSL = /* glsl */ `
// Is there a drain cover in this 8 m cell of the street, and where am I relative to it?
bool coverAt(vec2 p, out ivec2 cell, out vec2 rel) {
  cell = ivec2(floor(p / 8.0));
  vec2 h = hash2(cell + 1200);
  vec2 at = (vec2(cell) + 0.2 + 0.6 * h) * 8.0;
  rel = p - at;
  return hash(cell + 77) > 0.52 && abs(at.y) < 13.0 && abs(abs(at.y) - 3.1) > 1.8;
}
`;

const VS = /* glsl */ `
uniform vec4 uArea; // x, z, width, depth
varying vec3 vW;
void main() {
  vW = vec3(uArea.x + position.x * uArea.z, 0.0, uArea.y + position.z * uArea.w);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;

const fragment = (stage: StageId): string => /* glsl */ `
precision highp float;
precision highp int;
${ATMOSPHERE_GLSL}
${NOISE_GLSL}
${SIGNS_GLSL}
uniform vec3 uFloor, uDeep, uSky;
uniform float uWindows, uRain;
uniform vec4 uPoolAt[POOLS];
uniform vec3 uPoolColor[POOLS];
varying vec3 vW;
vec2 gPx;
// Scraps of paper, leaves, tickets: one small tilted square in some cells.
float speck(vec2 p, float size, float r) {
  ivec2 c = ivec2(floor(p / size));
  vec2 h = hash2(c + 3000);
  if (h.x > 0.7) return 0.0;
  vec2 q = p - (vec2(c) + 0.15 + 0.7 * hash2(c + 50)) * size;
  float a = h.y * 6.28; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  return inside(boxDist(q, vec2(r * 1.6, r)), max(gPx.x, gPx.y));
}
${COVER_GLSL}
${PAINT[stage]}
void main() {
  vec2 p = vW.xz;
  gPx = fwidth(p);
  vec3 emit = vec3(0.0);
  float wet;
  vec3 c = paint(p, wet, emit);
  // Light pools have a definite edge, like the flat tones on the figures.
  vec3 pool = vec3(0.0);
  for (int i = 0; i < POOLS; i++) {
    vec4 l = uPoolAt[i];
    float d = distance(p, l.xy) / max(l.z, 0.001);
    float f = max(0.0, 1.0 - d);
    pool += uPoolColor[i] * l.w * (f * f * 0.9 + 0.13 * smoothstep(0.30, 0.36, f) + 0.10 * smoothstep(0.62, 0.67, f));
  }
  for (int i = 0; i < 2; i++) {
    vec4 l = uLampAt[i];
    float f = max(0.0, 1.0 - distance(p, l.xy) / max(l.z, 0.001));
    pool += uLampColor[i] * l.w * f * f;
  }
  vec3 col = c * (uFloor + pool);
  col = mix(col, uSky * 0.8 + pool * 0.7, wet);
  col += emit;
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;

export class Ground {
  readonly mesh: Mesh;
  readonly poolAt: Vector4[];
  readonly poolColor: Color[];
  readonly uRain = { value: 0 };
  private readonly area = new Vector4();
  private readonly material: ShaderMaterial;

  constructor(private readonly stage: StageDef, quality: Quality, hours: Hours, signs: Texture) {
    const n = POOLS[quality];
    this.poolAt = Array.from({ length: n }, () => new Vector4());
    this.poolColor = Array.from({ length: n }, () => new Color());
    this.material = new ShaderMaterial({
      defines: { POOLS: n },
      vertexShader: VS, fragmentShader: fragment(stage.id),
      uniforms: {
        ...atmosphere, uFloor: hours.uFloor, uDeep: hours.uDeep, uSky: hours.uSky, uWindows: hours.uWindows, uRain: this.uRain,
        uArea: { value: this.area }, uSigns: { value: signs }, uPoolAt: { value: this.poolAt }, uPoolColor: { value: this.poolColor },
      },
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.material);
    this.mesh.frustumCulled = false;
  }
  follow(x: number, z: number): void {
    const { halfW, halfH } = this.stage;
    this.area.set(halfW === null ? x : 0, halfH === null ? z : 0, halfW === null ? REACH * 2 : halfW * 2 + 0.8, halfH === null ? REACH * 2 : halfH * 2 + 0.8);
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
