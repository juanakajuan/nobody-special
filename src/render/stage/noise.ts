/** Hashes and anti-aliased shapes used by the stage's shaders. Integer hashes, so far-away tiles look the same as near ones. */
export const NOISE_GLSL = /* glsl */ `
uint hashU(ivec2 p) {
  uint h = uint(p.x) * 374761393u ^ uint(p.y) * 668265263u ^ 0x9e3779b9u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return h ^ (h >> 16);
}
float hash(ivec2 p) { return float(hashU(p) & 0xffffu) / 65535.0; }
vec2 hash2(ivec2 p) { uint h = hashU(p); return vec2(float(h & 0xffffu), float(h >> 16)) / 65535.0; }
float hash(float x) { return hash(ivec2(int(floor(x)), 91)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  ivec2 c = ivec2(i);
  return mix(mix(hash(c), hash(c + ivec2(1, 0)), f.x), mix(hash(c + ivec2(0, 1)), hash(c + ivec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.6 + noise(p * 2.3 + 17.0) * 0.4; }

// Coverage of a stripe of half-width w centred where d = 0. px is the size of a pixel in the same units.
// Thin stripes fade instead of breaking up.
float stripe(float d, float w, float px) {
  float e = max(px, 1e-4);
  return clamp((w - abs(d)) / e + 0.5, 0.0, 1.0) * min(1.0, 2.0 * w / e);
}
// 1 inside (d < 0), 0 outside, one pixel soft.
float inside(float d, float px) { return clamp(0.5 - d / max(px, 1e-4), 0.0, 1.0); }
float boxDist(vec2 p, vec2 b) { vec2 q = abs(p) - b; return max(q.x, q.y); }
// Distance to the nearest repeat of 0 along a line.
float every(float x, float size) { return x - size * floor(x / size + 0.5); }
`;
