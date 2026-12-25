import { CanvasTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, ShaderMaterial, type Color } from 'three';
import { Instances } from './instances';
import { CREAM, HOT, MINT, YELLOW } from './palette';

const GLYPHS = 11; // 0-9 and +
const CELL_W = 64;
const CELL_H = 88;
const MAX = 80;
/** Width of a digit relative to its height, tight enough to read as one word. */
const ADVANCE = 0.56;

const VS = /* glsl */ `
attribute vec4 iA; // x, y, z, size
attribute vec4 iB; // offset in digits, glyph, tilt, unused
attribute vec4 iC; // colour, alpha
varying vec2 vUv;
varying vec4 vC;
void main() {
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 to = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec2 q = vec2((position.x * ${(CELL_W / CELL_H).toFixed(4)} + iB.x * ${ADVANCE.toFixed(2)}) * iA.w, position.y * iA.w);
  q.y += q.x * iB.z;
  vec3 p = iA.xyz + right * q.x + up * q.y + to * 1.5;
  vUv = vec2((position.x + 0.5 + iB.y) / ${GLYPHS}.0, position.y + 0.5);
  vC = iC;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FS = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
varying vec2 vUv;
varying vec4 vC;
void main() {
  vec4 t = texture2D(uMap, vUv);
  if (t.a < 0.03) discard;
  gl_FragColor = vec4(mix(vec3(0.11, 0.10, 0.20), vC.rgb, smoothstep(0.3, 0.7, t.r)), t.a * vC.a);
}`;

const Look = { Hit: 0, Crit: 1, Heal: 2, Hurt: 3 } as const;
type LookId = (typeof Look)[keyof typeof Look];

export class Numbers {
  readonly mesh: Mesh;
  private readonly inst = new Instances(new PlaneGeometry(1, 1), ['iA', 'iB', 'iC'], MAX * 5);
  private readonly mat: ShaderMaterial;
  private readonly tex: CanvasTexture;
  private readonly canvas = document.createElement('canvas');
  private readonly x = new Float32Array(MAX);
  private readonly z = new Float32Array(MAX);
  private readonly y = new Float32Array(MAX);
  private readonly value = new Float32Array(MAX);
  private readonly age = new Float32Array(MAX).fill(9);
  private readonly since = new Float32Array(MAX);
  private readonly look = new Uint8Array(MAX);
  private readonly tag = new Int16Array(MAX);
  private disposed = false;

  constructor(renderOrder: number) {
    this.canvas.width = CELL_W * GLYPHS;
    this.canvas.height = CELL_H;
    this.paint('system-ui, sans-serif');
    this.tex = new CanvasTexture(this.canvas);
    this.tex.minFilter = LinearMipmapLinearFilter;
    this.tex.magFilter = LinearFilter;
    this.tex.anisotropy = 4;
    this.mat = new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uMap: { value: this.tex } }, transparent: true, depthWrite: false, depthTest: false, side: DoubleSide });
    this.mesh = new Mesh(this.inst.geometry, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = renderOrder;
    void this.useOverpass();
  }
  private async useOverpass(): Promise<void> {
    try {
      const faces = await document.fonts.load('900 60px "Overpass Variable"', '0123456789+');
      if (this.disposed || faces.length === 0) return;
      this.paint('"Overpass Variable", system-ui, sans-serif');
      this.tex.needsUpdate = true;
    } catch {
      // The system font drawn at construction stays.
    }
  }
  private paint(family: string): void {
    const g = this.canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.font = `900 68px ${family}`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineJoin = 'round';
    g.lineWidth = 13;
    for (let i = 0; i < GLYPHS; i++) {
      const s = i === 10 ? '+' : String(i);
      const cx = (i + 0.5) * CELL_W;
      g.strokeStyle = '#000';
      g.strokeText(s, cx, 68);
      g.fillStyle = '#fff';
      g.fillText(s, cx, 68);
    }
  }

  hit(x: number, y: number, z: number, dmg: number, crit: boolean, tag: number, small: boolean): void {
    this.put(x, y, z, dmg, crit ? Look.Crit : Look.Hit, tag, small ? 0.5 : crit ? 0.2 : 0.16, small ? 1.6 : crit ? 0.8 : 0.55);
  }
  heal(x: number, z: number, amount: number): void {
    if (amount >= 1) this.put(x, 2.3, z, amount, Look.Heal, -2, 0.4, 3);
  }
  hurt(x: number, z: number, amount: number): void {
    this.put(x, 2.2, z, amount, Look.Hurt, -3, 0.2, 3);
  }
  private put(x: number, y: number, z: number, v: number, look: LookId, tag: number, window: number, reach: number): void {
    let slot = -1;
    let oldest = -1;
    for (let i = 0; i < MAX; i++) {
      const a = this.age[i];
      const live = a < this.lifeOf(i);
      if (live && this.look[i] === look && this.tag[i] === tag && this.since[i] < window) {
        const dx = this.x[i] - x;
        const dz = this.z[i] - z;
        if (dx * dx + dz * dz < reach * reach) {
          this.value[i] += v;
          this.since[i] = 0;
          this.age[i] = Math.min(a, 0.12);
          return;
        }
      }
      if (!live) slot = i;
      else if (oldest < 0 || a - (this.look[i] === Look.Hit ? 0 : 1) > this.age[oldest] - (this.look[oldest] === Look.Hit ? 0 : 1)) oldest = i;
    }
    if (slot < 0) {
      if (look === Look.Hit && v < 25) return;
      slot = oldest;
    }
    this.x[slot] = x; this.y[slot] = y; this.z[slot] = z; this.value[slot] = v; this.age[slot] = 0; this.since[slot] = 0;
    this.look[slot] = look; this.tag[slot] = tag;
  }
  private lifeOf(i: number): number {
    return this.look[i] === Look.Hit ? 0.5 : this.look[i] === Look.Crit ? 0.7 : 0.85;
  }
  draw(dt: number): void {
    this.inst.rewind();
    for (let i = 0; i < MAX; i++) {
      const life = this.lifeOf(i);
      if (this.age[i] >= life) continue;
      this.age[i] += dt; this.since[i] += dt;
      const a = this.age[i];
      if (a >= life) continue;
      const v = Math.min(99999, Math.round(this.value[i]));
      if (v < 1) continue;
      const look = this.look[i];
      const pop = a < 0.05 ? 0.6 + (a / 0.05) * 0.75 : a < 0.13 ? 1.35 - ((a - 0.05) / 0.08) * 0.35 : 1;
      const base = look === Look.Crit ? 0.5 + Math.min(0.26, v / 380) : look === Look.Hit ? 0.36 + Math.min(0.14, v / 900) : 0.6;
      const size = base * pop * (a > life - 0.1 ? (life - a) / 0.1 : 1);
      const rise = 0.9 * (1 - Math.exp(-a * 5));
      const col = look === Look.Crit ? YELLOW : look === Look.Heal ? MINT : look === Look.Hurt ? HOT : CREAM;
      let n = 1;
      for (let q = v; q >= 10; q = Math.floor(q / 10)) n++;
      const plus = look === Look.Heal ? 1 : 0;
      const total = n + plus;
      let q = v;
      for (let k = 0; k < n; k++) {
        this.glyph(i, rise, size, total / 2 - 0.5 - k, q % 10, look === Look.Crit ? 0.12 : 0, col);
        q = Math.floor(q / 10);
      }
      if (plus) this.glyph(i, rise, size, -total / 2 + 0.5, 10, 0, col);
    }
    this.mesh.visible = this.inst.finish() > 0;
  }
  private glyph(i: number, rise: number, size: number, offset: number, glyph: number, tilt: number, col: Color): void {
    const o = this.inst.take();
    if (o < 0) return;
    const d = this.inst.data;
    d[o] = this.x[i]; d[o + 1] = this.y[i] + rise; d[o + 2] = this.z[i]; d[o + 3] = size;
    d[o + 4] = offset; d[o + 5] = glyph; d[o + 6] = tilt;
    d[o + 8] = col.r; d[o + 9] = col.g; d[o + 10] = col.b; d[o + 11] = 1;
  }
  clear(): void {
    this.age.fill(9);
  }
  dispose(): void {
    this.disposed = true;
    this.inst.geometry.dispose();
    this.mat.dispose();
    this.tex.dispose();
  }
}
