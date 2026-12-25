import { GreaterDepth,
  AlwaysStencilFunc, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, EqualStencilFunc, Group, IncrementStencilOp, InstancedBufferAttribute, InstancedBufferGeometry,
  KeepStencilOp, Mesh, ShaderMaterial, Vector4, type Side, FrontSide,
} from 'three';
import { ATMOSPHERE_GLSL, atmosphere } from './atmosphere';

/** How a model moves. Radians and metres. */
export interface Gait {
  leg: number;
  arm: number;
  /** Vertical bounce per step. */
  bob: number;
  /** Lean into movement. */
  lean: number;
  /** Strides per metre walked. */
  stride: number;
  /** Side-to-side waddle. */
  sway: number;
}
export const WALK: Gait = { leg: 0.75, arm: 0.6, bob: 0.05, lean: 0.1, stride: 0.75, sway: 0.03 };
export const STILL: Gait = { leg: 0, arm: 0, bob: 0, lean: 0, stride: 0, sway: 0 };

const VERTEX = /* glsl */ `
attribute vec4 aColor;
attribute vec4 aPivot;
attribute vec4 iPos;   // x, height, z, facing
attribute vec4 iAnim;  // metres walked, speed 0..1, action -1 (wind-up) .. 1 (strike), scale
attribute vec4 iFx;    // flash, frost, appear 0..1, ghost 0..1
uniform vec4 uGaitA;   // leg, arm, bob, lean
uniform vec2 uGaitB;   // stride, sway
varying vec3 vColor;
varying vec3 vNormal2;
varying vec3 vWorld;
varying vec4 vFx;
varying float vGlow;
varying float vLocalY;

vec3 rotZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }

void pose(inout vec3 p, inout vec3 n) {
  float part = aPivot.w;
  float phase = iAnim.x * uGaitB.x * 6.2832;
  float go = iAnim.y;
  float act = iAnim.z;
  float swing = sin(phase) * go;
  vec3 q = p - aPivot.xyz;
  float a = 0.0;
  if (part < 0.5) {
    // body
  } else if (part < 1.5) { a = swing * uGaitA.x; q = rotZ(q, a); n = rotZ(n, a);
  } else if (part < 2.5) { a = -swing * uGaitA.x; q = rotZ(q, a); n = rotZ(n, a);
  } else if (part < 3.5) { a = -swing * uGaitA.y + max(0.0, -act) * 2.1 + max(0.0, act) * 1.2; q = rotZ(q, a); n = rotZ(n, a);
  } else if (part < 4.5) { a = swing * uGaitA.y + max(0.0, -act) * 2.4 + max(0.0, act) * 1.5; q = rotZ(q, a); n = rotZ(n, a);
  } else if (part < 5.5) { a = sin(phase * 2.0) * 0.05 * go + act * -0.12; q = rotZ(q, a); n = rotZ(n, a);
  } else if (part < 6.5) { a = uTime * 7.0 + iPos.x; q = rotY(q, a); n = rotY(n, a);
  } else if (part < 7.5) { a = -iAnim.x * 2.6; q = rotZ(q, a); n = rotZ(n, a);
  } else if (part < 8.5) {
    float hang = clamp(-q.y * 0.9, 0.0, 1.6);
    float wave = sin(uTime * (5.0 + go * 7.0) - hang * 3.4 + q.z * 2.0 + iPos.x) * (0.03 + 0.10 * go) * hang;
    a = -(go * 0.85 * smoothstep(0.0, 0.9, hang) + 0.06) - wave;
    q = rotZ(q, a); n = rotZ(n, a);
    q.z += sin(uTime * 3.1 + hang * 2.0 + iPos.z) * 0.05 * hang * go;
  } else if (part < 9.5) { q.y += sin(uTime * 3.4 + iPos.x * 0.7 + iPos.z) * 0.09;
  } else { a = (0.18 + 0.18 * sin(uTime * 9.0 + iPos.x)) * (0.3 + go) + max(0.0, -act) * 0.9; q = rotZ(q, a); n = rotZ(n, a); }
  p = q + aPivot.xyz;

  // whole body
  float lean = -uGaitA.w * go + max(0.0, -act) * 0.22 - max(0.0, act) * 0.28;
  p = rotZ(p, lean); n = rotZ(n, lean);
  float sway = sin(phase) * uGaitB.y * go;
  p.z += p.y * sway;
  p.y += abs(cos(phase)) * uGaitA.z * go;
  // Squash when hit, stretch when appearing.
  float hit = iFx.x * iFx.x;
  p.y *= 1.0 - hit * 0.16; p.xz *= 1.0 + hit * 0.12;
  float up = iFx.z;
  float pop = up < 1.0 ? 1.0 + sin(up * 3.1416) * 0.22 : 1.0;
  p.y *= up * pop; p.xz *= mix(0.55, 1.0, up);
}
void place(inout vec3 p, inout vec3 n) {
  p *= iAnim.w;
  p = rotY(p, iPos.w); n = rotY(n, iPos.w);
  p += iPos.xyz;
}
`;

const MAIN_VS = /* glsl */ `
${ATMOSPHERE_GLSL}
${VERTEX}
void main() {
  vec3 p = position;
  vec3 n = normal;
  vLocalY = p.y;
  pose(p, n);
  place(p, n);
  vColor = aColor.rgb;
  vGlow = aColor.a;
  vNormal2 = n;
  vWorld = p;
  vFx = iFx;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const MAIN_FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
uniform vec3 uGhost;
uniform float uNoFlash;
varying vec3 vColor;
varying vec3 vNormal2;
varying vec3 vWorld;
varying vec4 vFx;
varying float vGlow;
varying float vLocalY;
void main() {
  // Ghosts (substitutes, afterimages) are drawn as a screen-door so they never need sorting.
  if (vFx.w > 0.01) {
    vec2 g = mod(floor(gl_FragCoord.xy), 2.0);
    float d = (g.x + g.y * 2.0 + 0.5) / 4.0;
    if (d < vFx.w * 0.5) discard;
  }
  vec3 n = normalize(vNormal2);
  if (!gl_FrontFacing) n = -n;
  vec3 view = normalize(cameraPosition - vWorld);
  float ndl = dot(n, -uDir);
  // Two flat tones with a narrow soft edge, plus a gentle lift on top faces so forms read from above.
  float lit = smoothstep(-0.02, 0.14, ndl);
  vec3 c = vColor * mix(uShade, uLight, lit);
  c *= 0.93 + 0.12 * n.y;
  c *= mix(0.82, 1.0, smoothstep(0.0, 0.7, vLocalY)); // grounded: darker near the feet
  float rim = pow(1.0 - max(0.0, dot(n, view)), 3.0) * smoothstep(-0.2, 0.7, dot(n, normalize(vec3(-0.35, 0.55, -0.75))));
  c += uRim * rim * 0.75;
  c += lamps(vWorld) * vColor * (0.55 + 0.45 * n.y);
  c = mix(c, vColor * 1.12, vGlow);
  c = mix(c, mix(vec3(0.62, 0.86, 1.0), vec3(1.0), max(0.0, ndl)), vFx.y * 0.72);
  c = mix(c, uGhost, vFx.w * 0.65);
  c = mix(c, vec3(1.0, 0.97, 0.92), vFx.x * mix(0.85, 0.3, uNoFlash));
  gl_FragColor = vec4(applyFog(c, vWorld), 1.0);
}
`;
/** What is hidden behind something shows as a flat shape in the hero's own colour. */
const XRAY_FS = /* glsl */ `
precision highp float;
uniform vec3 uXray;
varying vec4 vFx;
void main() {
  if (vFx.w > 0.01) discard;
  gl_FragColor = vec4(uXray, 1.0);
}
`;
const SHADOW_VS = /* glsl */ `
${ATMOSPHERE_GLSL}
${VERTEX}
void main() {
  vec3 p = position;
  vec3 n = normal;
  pose(p, n);
  place(p, n);
  p.y = max(p.y, 0.0);
  p.xz -= uDir.xz / uDir.y * p.y;
  p.y = 0.015;
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const SHADOW_FS = /* glsl */ `
precision highp float;
${ATMOSPHERE_GLSL}
varying vec3 vWorld;
void main() {
  float far = smoothstep(uFogAt.z, uFogAt.w, distance(vWorld.xz, uFogAt.xy));
  // Multiplied onto the ground: dark but tinted like the shade.
  gl_FragColor = vec4(mix(mix(vec3(1.0), uShade * 0.8, uCast), vec3(1.0), far), 1.0);
}
`;

export const noFlash = { value: 0 };

import { CustomBlending, DstColorFactor, ZeroFactor, AddEquation } from 'three';

let shadowMaterial: ShaderMaterial | null = null;
function shadowMat(gait: { uGaitA: { value: Vector4 }; uGaitB: { value: unknown } }): ShaderMaterial {
  shadowMaterial ??= new ShaderMaterial({
    vertexShader: SHADOW_VS, fragmentShader: SHADOW_FS, uniforms: {},
    transparent: true, depthWrite: false, side: DoubleSide,
    blending: CustomBlending, blendEquation: AddEquation, blendSrc: DstColorFactor, blendDst: ZeroFactor,
    // Each ground pixel is darkened once, however many shadows overlap there.
    stencilWrite: true, stencilFunc: EqualStencilFunc, stencilRef: 0, stencilZPass: IncrementStencilOp, stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp,
  });
  const m = shadowMaterial.clone();
  m.uniforms = { ...atmosphere, ...gait };
  return m;
}

export interface UnitLook {
  readonly geometry: BufferGeometry;
  readonly gait: Gait;
}

/** Draws up to `capacity` copies of one model in one call (plus one for shadows). */
export class UnitBatch {
  readonly group = new Group();
  private readonly geo: InstancedBufferGeometry;
  private readonly pos: InstancedBufferAttribute;
  private readonly anim: InstancedBufferAttribute;
  private readonly fx: InstancedBufferAttribute;
  private readonly shadow: Mesh;
  private n = 0;

  constructor(look: UnitLook, readonly capacity: number, o: { shadow?: boolean; ghost?: string; side?: Side; /** Never lost in a crowd: drawn over effects, and as a flat shape of this colour where something covers it. */ xray?: string } = {}) {
    this.geo = new InstancedBufferGeometry();
    for (const name of ['position', 'normal', 'aColor', 'aPivot']) this.geo.setAttribute(name, look.geometry.getAttribute(name));
    const make = (): InstancedBufferAttribute => { const a = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4); a.setUsage(DynamicDrawUsage); return a; };
    this.pos = make(); this.anim = make(); this.fx = make();
    this.geo.setAttribute('iPos', this.pos);
    this.geo.setAttribute('iAnim', this.anim);
    this.geo.setAttribute('iFx', this.fx);
    this.geo.instanceCount = 0;
    const g = look.gait;
    const gait = { uGaitA: { value: new Vector4(g.leg, g.arm, g.bob, g.lean) }, uGaitB: { value: [g.stride, g.sway] } };
    const mat = new ShaderMaterial({
      vertexShader: MAIN_VS, fragmentShader: MAIN_FS, side: o.side ?? FrontSide,
      uniforms: { ...atmosphere, ...gait, uGhost: { value: new Color(o.ghost ?? '#7fe3ff') }, uNoFlash: noFlash },
      stencilWrite: false, stencilFunc: AlwaysStencilFunc,
    });
    const mesh = new Mesh(this.geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    if (o.xray) {
      // Transparent only so that it is drawn after the effects. The flat shape goes first, before this figure is in the depth buffer.
      mat.transparent = true;
      mesh.renderOrder = 4.2;
      const behind = new Mesh(this.geo, new ShaderMaterial({ vertexShader: MAIN_VS, fragmentShader: XRAY_FS, uniforms: { ...atmosphere, ...gait, uXray: { value: new Color(o.xray) } }, transparent: true, depthWrite: false, depthFunc: GreaterDepth }));
      behind.frustumCulled = false;
      behind.renderOrder = 4.1;
      this.group.add(behind);
    }
    this.shadow = new Mesh(this.geo, shadowMat(gait));
    this.shadow.frustumCulled = false;
    this.shadow.renderOrder = 1;
    this.shadow.visible = o.shadow !== false;
    this.group.add(mesh, this.shadow);
  }
  setShadows(on: boolean): void {
    this.shadow.visible = on;
  }
  begin(): void {
    this.n = 0;
  }
  /** `height` lifts it off the ground. See the attribute comments in the shader for the rest. */
  push(x: number, height: number, z: number, face: number, walked: number, speed: number, action: number, scale: number, flash = 0, frost = 0, appear = 1, ghost = 0): void {
    if (this.n >= this.capacity) return;
    const o = this.n++ * 4;
    const p = this.pos.array as Float32Array;
    p[o] = x; p[o + 1] = height; p[o + 2] = z; p[o + 3] = face;
    const a = this.anim.array as Float32Array;
    a[o] = walked; a[o + 1] = speed; a[o + 2] = action; a[o + 3] = scale;
    const f = this.fx.array as Float32Array;
    f[o] = flash; f[o + 1] = frost; f[o + 2] = appear; f[o + 3] = ghost;
  }
  end(): void {
    this.geo.instanceCount = this.n;
    this.group.visible = this.n > 0;
    if (this.n === 0) return;
    for (const a of [this.pos, this.anim, this.fx]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n * 4);
      a.needsUpdate = true;
    }
  }
  dispose(): void {
    this.geo.dispose();
    this.group.traverse((o) => { if (o instanceof Mesh) (o.material as ShaderMaterial).dispose(); });
  }
}
