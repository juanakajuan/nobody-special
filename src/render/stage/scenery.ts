import { Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3, Vector4, type BufferGeometry, type Texture } from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import { Part, type PartId } from '../kit';
import type { Hours } from './moods';
import { NOISE_GLSL } from './noise';
import { SIGNS_GLSL, wordIndex, type Word } from './signs';
import type { Toy } from './toy';

/**
 * Scenery is built with the same kit as characters but has its own moving parts, so the kit's part numbers mean something else here.
 * The pivot carries whatever the part needs.
 */
export const Act = {
  /** Lit or dark depending on the hour. pivot.x is any number that is different per window. */
  Window: Part.Jaw,
  /** Cloth hanging from pivot, swaying towards and away from the camera. */
  Sway: Part.Cloth,
  /** Turns slowly around the z axis through the pivot. */
  Wheel: Part.Wheel,
  /** Carried around the rim of the wheel but stays upright. Model it at the hub; pivot.z is its angle. */
  Gondola: Part.Float,
  /** Turns slowly around the vertical axis through the pivot. */
  Turn: Part.Spin,
  /** Bulbs that light one after another. pivot.x is the place in the queue. */
  Chase: Part.Head,
  /** A painted word. Made by `sign`. */
  Word: Part.ArmL,
  /** Afloat: bobs and rolls around the pivot. */
  Afloat: Part.ArmR,
} as const satisfies Record<string, PartId>;

/** A flat board with a word on it, `w` wide and an eighth as tall, facing +z. `ink` picks dark or light letters. */
export function sign(k: Toy, word: Word, w: number, at: readonly [number, number, number], board: string, o: { glow?: number; ink?: 'dark' | 'light' } = {}): void {
  const h = w / 8;
  const row = wordIndex(word) + (o.ink === 'dark' ? 100 : 0);
  // The width travels as a fraction next to the word's number. No sign is wider than 32 m.
  k.pane(w, h, board, { at, glow: o.glow ?? 0, part: Act.Word, pivot: [at[0] - w / 2, at[1] - h / 2, row + w / 32] });
}

const VS = /* glsl */ `
precision highp int;
${ATMOSPHERE_GLSL}
${NOISE_GLSL}
attribute vec4 aColor;
attribute vec4 aPivot;
attribute float iTile;
uniform vec4 uTile; // step x, step z, first tile, unused
uniform float uWindows;
varying vec3 vColor;
varying vec3 vN;
varying vec3 vW;
varying vec3 vWord; // u, v, word number (or -1)
varying float vGlow;
varying float vGlass;

vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
void main() {
  vec3 p = position;
  vec3 n = normal;
  float part = aPivot.w;
  float tile = uTile.z + iTile;
  vColor = aColor.rgb;
  vGlow = aColor.a;
  vGlass = 0.0;
  vWord = vec3(0.0, 0.0, -1.0);
  if (part > 9.5) {
    float h = hash(ivec2(int(floor(aPivot.x * 13.7)), int(floor(aPivot.y * 7.3)) + int(tile) * 57));
    float on = smoothstep(h - 0.02, h + 0.02, uWindows);
    vGlass = 1.0 - on;
    vGlow *= on;
  } else if (part > 8.5) {
    // Modelled hanging from the hub. The turning wheel carries it to its place on the rim (pivot.z is the angle).
    float a = uTime * 0.11 + aPivot.z;
    p.xy += HUB_R * vec2(cos(a), sin(a));
  } else if (part > 7.5) {
    vec3 q = p - aPivot.xyz;
    float hangs = max(0.0, -q.y);
    float a = (0.10 + 0.10 * sin(uTime * 1.7 + aPivot.x * 0.8 + tile)) * min(hangs, 1.4) + 0.05 * sin(uTime * 3.9 + q.x * 3.0 + aPivot.x) * hangs;
    q.yz = turn(q.yz, -a); n.yz = turn(n.yz, -a);
    p = aPivot.xyz + q;
  } else if (part > 6.5) {
    float a = uTime * 0.11;
    p.xy = aPivot.xy + turn(p.xy - aPivot.xy, a); n.xy = turn(n.xy, a);
  } else if (part > 5.5) {
    float a = uTime * 0.35;
    p.xz = aPivot.xz + turn(p.xz - aPivot.xz, a); n.xz = turn(n.xz, a);
  } else if (part > 4.5) {
    float b = fract(uTime * 0.55 - aPivot.x);
    vGlow *= 0.45 + 0.55 * smoothstep(0.5, 0.42, b);
    vColor *= 0.62 + 0.38 * smoothstep(0.5, 0.42, b);
  } else if (part > 3.5) {
    vec3 q = p - aPivot.xyz;
    q.yz = turn(q.yz, 0.05 * sin(uTime * 0.9 + aPivot.x + tile));
    q.xy = turn(q.xy, 0.02 * sin(uTime * 0.7 + aPivot.x));
    p = aPivot.xyz + q + vec3(0.0, 0.07 * sin(uTime * 1.1 + aPivot.x * 2.0), 0.0);
  } else if (part > 2.5) {
    float row = floor(aPivot.z), w = fract(aPivot.z) * 32.0;
    vWord = vec3((p.x - aPivot.x) / w, (p.y - aPivot.y) / (w / 8.0), row);
  }
  p.x += uTile.x * tile;
  p.z += uTile.y * tile;
  vW = p;
  vN = n;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  // Never cut by the far plane.
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);
}`;

const FS = /* glsl */ `
precision highp float;
precision highp int;
${ATMOSPHERE_GLSL}
${NOISE_GLSL}
${SIGNS_GLSL}
uniform vec3 uScene, uSky, uDeep, uSpill;
uniform vec4 uSink; // y where the scenery starts to sink into haze, y where it is gone, strength of light, spill height
varying vec3 vColor;
varying vec3 vN;
varying vec3 vW;
varying vec3 vWord;
varying float vGlow;
varying float vGlass;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float lit = smoothstep(-0.02, 0.14, dot(n, -uDir));
  vec3 base = vColor;
  float glow = vGlow;
  if (vWord.z > -0.5) {
    bool dark = vWord.z > 99.5;
    float ink = word(int(vWord.z) - (dark ? 100 : 0), vWord.xy, dFdx(vWord.xy), dFdy(vWord.xy));
    base = mix(base, dark ? vec3(0.17, 0.13, 0.22) : vec3(1.0, 0.94, 0.80), ink);
    if (!dark) glow = max(glow, ink * 0.75);
  }
  // The same two tones as the figures, dimmed to the hour.
  vec3 c = base * uScene * mix(uShade * 1.05, vec3(1.0), lit);
  c *= 0.93 + 0.12 * n.y;
  c += lamps(vW) * base * (0.45 + 0.35 * n.y) * step(-0.5, vW.y);
  c += base * uSpill * uSink.z * smoothstep(uSink.w, 0.0, vW.y) * step(-0.05, vW.y) * (0.35 + 0.65 * max(0.0, n.z));
  vec3 glass = mix(uDeep, uSky, 0.45 + 0.35 * fract(vW.y * 0.37 + vW.x * 0.11));
  c = mix(c, glass, vGlass * 0.85);
  c = mix(c, base * 1.1, glow);
  c = applyFog(c, vW);
  c = mix(c, mix(uFog, uDeep, 0.35), smoothstep(uSink.x, uSink.y, vW.y) * (1.0 - glow * 0.6));
  gl_FragColor = vec4(c, 1.0);
}`;

/** Copies further than this from the hero are not drawn. Northwards the camera sees a long way, most of all to things below the road. */
const SIGHT = { x: 44, z: 72 } as const;

export interface SceneryOptions {
  /** Metres between copies, along x or along z. Null for a district with edges on all sides. */
  readonly tile: { readonly axis: 'x' | 'z'; readonly size: number } | null;
  /** Colour of the light that street-level windows throw on the walls around them. */
  readonly spill?: string;
  readonly spillHeight?: number;
  /** Heights where things below the play area start to fade and where they are gone. */
  readonly sink?: readonly [number, number];
  /** Radius of the big wheel, for gondolas. */
  readonly hub?: number;
}

/** A stretch of edge scenery, repeated along the open axis. One draw call. */
export class Scenery {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly tile = new Vector4();
  private readonly sink: Vector4;

  constructor(source: BufferGeometry, private readonly o: SceneryOptions, private readonly hours: Hours, signs: Texture) {
    for (const name of ['position', 'normal', 'aColor', 'aPivot']) this.geometry.setAttribute(name, source.getAttribute(name));
    const n = o.tile ? Math.ceil((SIGHT[o.tile.axis] * 2) / o.tile.size) + 1 : 1;
    this.geometry.setAttribute('iTile', new InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1));
    this.geometry.instanceCount = n;
    this.sink = new Vector4(o.sink?.[0] ?? -900, o.sink?.[1] ?? -1000, 0, o.spillHeight ?? 3.4);
    this.material = new ShaderMaterial({
      defines: { HUB_R: (o.hub ?? 1).toFixed(3) },
      vertexShader: VS, fragmentShader: FS,
      uniforms: {
        ...atmosphere, uScene: hours.uScene, uSky: hours.uSky, uDeep: hours.uDeep, uWindows: hours.uWindows,
        uSpill: { value: new Color(o.spill ?? '#000000') }, uSink: { value: this.sink }, uTile: { value: this.tile }, uSigns: { value: signs },
      },
    });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
  }
  follow(centre: Vector3): void {
    this.sink.z = this.hours.lamps * 0.75;
    const t = this.o.tile;
    if (!t) return;
    const at = t.axis === 'x' ? centre.x : centre.z;
    const first = Math.round((at - SIGHT[t.axis]) / t.size);
    this.tile.set(t.axis === 'x' ? t.size : 0, t.axis === 'z' ? t.size : 0, first, 0);
    this.geometry.instanceCount = Math.round((at + SIGHT[t.axis]) / t.size) - first + 1;
  }
  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
