import { Color, ColorManagement, Vector3, Vector4 } from 'three';

// Colours in this project are display colours: what you type is what lands on screen. No tone mapping.
ColorManagement.enabled = false;

/** One moment of the night. Everything drawn in the world is lit by this. */
export interface Mood {
  /** Multiplies surfaces facing the light. */
  light: string;
  /** Multiplies surfaces facing away. Never grey: shadows carry the colour of the place. */
  shade: string;
  /** Edge light from behind, the thing that lifts figures off the ground. */
  rim: string;
  fog: string;
  /** Darkness of cast shadows, 0 to 1. */
  cast: number;
  /** Direction the light travels, normalised on use. y must be negative. */
  dir: readonly [number, number, number];
}

export const MAX_LIGHTS = 8;

/** Shared by reference with every material, so changing the mood is one write. */
export const atmosphere = {
  uTime: { value: 0 },
  uLight: { value: new Color() },
  uShade: { value: new Color() },
  uRim: { value: new Color() },
  uFog: { value: new Color() },
  uCast: { value: 0.5 },
  uDir: { value: new Vector3(0.6, -0.62, -0.42).normalize() },
  /** Fog is measured on the ground from this point: x, z, start, end. */
  uFogAt: { value: new Vector4(0, 0, 17, 34) },
  /** Point lights: x, z, radius, strength. Unused ones have strength 0. */
  uLampAt: { value: Array.from({ length: MAX_LIGHTS }, () => new Vector4()) },
  uLampColor: { value: Array.from({ length: MAX_LIGHTS }, () => new Color()) },
};

const ca = new Color();
const cb = new Color();
const mixTo = (out: Color, a: string, b: string, t: number): void => { out.copy(ca.set(a)).lerp(cb.set(b), t); };

export function setMood(a: Mood, b: Mood, t: number): void {
  const u = atmosphere;
  mixTo(u.uLight.value, a.light, b.light, t);
  mixTo(u.uShade.value, a.shade, b.shade, t);
  mixTo(u.uRim.value, a.rim, b.rim, t);
  mixTo(u.uFog.value, a.fog, b.fog, t);
  u.uCast.value = a.cast + (b.cast - a.cast) * t;
  u.uDir.value.set(a.dir[0] + (b.dir[0] - a.dir[0]) * t, a.dir[1] + (b.dir[1] - a.dir[1]) * t, a.dir[2] + (b.dir[2] - a.dir[2]) * t).normalize();
}

/** GLSL shared by world materials. Call `shadeWorld` last; it applies light, lamps, rim and fog. */
export const ATMOSPHERE_GLSL = /* glsl */ `
uniform float uTime;
uniform vec3 uLight, uShade, uRim, uFog;
uniform float uCast;
uniform vec3 uDir;
uniform vec4 uFogAt;
uniform vec4 uLampAt[${MAX_LIGHTS}];
uniform vec3 uLampColor[${MAX_LIGHTS}];

vec3 lamps(vec3 world) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    vec4 l = uLampAt[i];
    float d = distance(world.xz, l.xy) / max(l.z, 0.001);
    float f = max(0.0, 1.0 - d);
    sum += uLampColor[i] * (l.w * f * f);
  }
  return sum;
}
vec3 applyFog(vec3 c, vec3 world) {
  float d = distance(world.xz, uFogAt.xy);
  return mix(c, uFog, smoothstep(uFogAt.z, uFogAt.w, d) * 0.92);
}
`;
