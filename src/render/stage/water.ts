import { Color, Mesh, PlaneGeometry, ShaderMaterial, Vector4 } from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from '../atmosphere';
import type { Hours } from './moods';
import { NOISE_GLSL } from './noise';

export interface WaterOptions {
  readonly y: number;
  /** From and to, in z. */
  readonly z: readonly [number, number];
  /** Size of the waves. 1 is open sea. */
  readonly swell: number;
  /** Strength of the moon's path. */
  readonly moon: number;
  /** Lights along the bank that the water stretches into streaks: spacing, and up to four colours. */
  readonly streaks: number;
  readonly colors: readonly [string, string, string, string];
}

const VS = /* glsl */ `
uniform vec4 uArea; // x, y, z from, z to
varying vec3 vW;
void main() {
  vW = vec3(uArea.x + position.x * 170.0, uArea.y, mix(uArea.z, uArea.w, position.z + 0.5));
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;

const FS = /* glsl */ `
precision highp float;
precision highp int;
${ATMOSPHERE_GLSL}
${NOISE_GLSL}
uniform vec4 uArea;
uniform vec4 uSea; // swell, moon, streak spacing, lamps
uniform vec3 uDeep, uSky;
uniform vec3 uStreak[4];
varying vec3 vW;
void main() {
  vec2 p = vW.xz;
  float s = uSea.x;
  vec2 q = p / s;
  float day = smoothstep(0.35, 0.75, dot(uSky, vec3(0.333)));
  // Two crossing swells, cut into flat bands like the rest of the picture.
  float w = noise(vec2(q.x * 0.24 + uTime * 0.12, q.y * 1.0 - uTime * 0.32));
  w = w * 0.62 + noise(vec2(q.x * 0.55 - uTime * 0.17, q.y * 2.4 - uTime * 0.45) + 31.0) * 0.38;
  float e = fwidth(w) * 1.2 + 0.004;
  vec3 c = uDeep;
  c = mix(c, mix(uDeep, uSky, 0.15), smoothstep(0.44 - e, 0.44 + e, w));
  c = mix(c, mix(uDeep, uSky, 0.36), smoothstep(0.64 - e, 0.64 + e, w));
  // Lights on the bank run down the water towards you, broken by the waves.
  float gap = uSea.z;
  float wob = (w - 0.5) * 1.9 * s + 0.16 * sin(p.y * 3.0 / s + uTime * 1.4);
  float n = floor((p.x + wob) / gap + 0.5);
  float d = (p.x + wob) - n * gap;
  int ci = int(mod(n, 4.0));
  vec3 lamp = ci == 0 ? uStreak[0] : ci == 1 ? uStreak[1] : ci == 2 ? uStreak[2] : uStreak[3];
  float broken = smoothstep(0.34, 0.52, noise(vec2(n * 7.0 + p.x * 0.3, p.y * 2.6 / s - uTime * 1.1)));
  c += lamp * uSea.w * broken * smoothstep(0.62 * s, 0.12 * s, abs(d)) * 0.62;
  // The moon's path always leads to whoever is looking.
  float path = exp(-pow((p.x - cameraPosition.x + 3.5) / (3.4 + 0.10 * abs(p.y - cameraPosition.z)), 2.0));
  float chop = noise(vec2(p.x * 1.5 + uTime * 0.35, p.y * 4.2 - uTime * 1.3));
  float spark = smoothstep(0.62 - 0.22 * path, 0.70 - 0.2 * path, chop);
  c = mix(c, mix(vec3(0.86, 0.92, 1.0), vec3(1.0, 0.93, 0.74), day), spark * path * uSea.y * 0.85);
  vec3 f = applyFog(c, vW);
  gl_FragColor = vec4(mix(c, f, 0.9), 1.0);
}`;

export class Water {
  readonly mesh: Mesh;
  private readonly area: Vector4;
  private readonly sea: Vector4;
  private readonly material: ShaderMaterial;
  constructor(o: WaterOptions, private readonly hours: Hours) {
    this.area = new Vector4(0, o.y, o.z[0], o.z[1]);
    this.sea = new Vector4(o.swell, o.moon, o.streaks, 1);
    this.material = new ShaderMaterial({
      vertexShader: VS, fragmentShader: FS,
      uniforms: { ...atmosphere, uDeep: hours.uDeep, uSky: hours.uSky, uArea: { value: this.area }, uSea: { value: this.sea }, uStreak: { value: o.colors.map((c) => new Color(c)) } },
    });
    this.mesh = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.material);
    this.mesh.frustumCulled = false;
  }
  follow(x: number): void {
    this.area.x = x;
    this.sea.w = this.hours.lamps;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
