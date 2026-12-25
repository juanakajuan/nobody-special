import { BoxGeometry, BufferAttribute, BufferGeometry, PlaneGeometry } from 'three';
import { Kit, type PieceOptions } from '../kit';

type P3 = readonly [number, number, number];

/** Builds flat-shaded triangles. Each quad is turned so that it faces away from `inside`. */
export function facets(quads: readonly (readonly [P3, P3, P3, P3])[], inside: (centre: P3) => P3): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  for (const [a, b, c, d] of quads) {
    const mid: P3 = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4];
    const u: P3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const v: P3 = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let n: P3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    const from = inside(mid);
    const out = (mid[0] - from[0]) * n[0] + (mid[1] - from[1]) * n[1] + (mid[2] - from[2]) * n[2] >= 0;
    if (!out) n = [-n[0], -n[1], -n[2]];
    const order = out ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    for (const p of order) { pos.push(...p); nor.push(...n); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  return g;
}

/** Box with cut edges: 48 triangles, against 108 for the smallest rounded box. */
function chamferBox(w: number, h: number, d: number, cut: number): BufferGeometry {
  const c = Math.min(cut, w / 2.2, h / 2.2, d / 2.2);
  const x = w / 2; const y = h / 2; const z = d / 2;
  const q: (readonly [P3, P3, P3, P3])[] = [];
  const signs = [-1, 1] as const;
  for (const s of signs) {
    q.push([[s * x, -y + c, -z + c], [s * x, y - c, -z + c], [s * x, y - c, z - c], [s * x, -y + c, z - c]]);
    q.push([[-x + c, s * y, -z + c], [x - c, s * y, -z + c], [x - c, s * y, z - c], [-x + c, s * y, z - c]]);
    q.push([[-x + c, -y + c, s * z], [x - c, -y + c, s * z], [x - c, y - c, s * z], [-x + c, y - c, s * z]]);
    for (const t of signs) {
      q.push([[s * x, t * (y - c), -z + c], [s * x, t * (y - c), z - c], [s * (x - c), t * y, z - c], [s * (x - c), t * y, -z + c]]);
      q.push([[s * x, -y + c, t * (z - c)], [s * x, y - c, t * (z - c)], [s * (x - c), y - c, t * z], [s * (x - c), -y + c, t * z]]);
      q.push([[-x + c, s * y, t * (z - c)], [x - c, s * y, t * (z - c)], [x - c, s * (y - c), t * z], [-x + c, s * (y - c), t * z]]);
    }
  }
  return facets(q, () => [0, 0, 0]);
}

/** The kit plus cheap flat-sided pieces, for scenery that has a triangle budget to keep. */
export class Toy extends Kit {
  /** Box with cut edges (36 to 48 triangles). */
  slab(w: number, h: number, d: number, color: string, o: PieceOptions & { cut?: number } = {}): this {
    return this.add(chamferBox(w, h, d, o.cut ?? 0.04), color, o);
  }
  /** Plain box (12 triangles). */
  brick(w: number, h: number, d: number, color: string, o: PieceOptions = {}): this {
    return this.add(new BoxGeometry(w, h, d), color, o);
  }
  /** Flat rectangle facing +z (2 triangles). */
  pane(w: number, h: number, color: string, o: PieceOptions = {}): this {
    return this.add(new PlaneGeometry(w, h), color, o);
  }
  /** Straight rod between two points. */
  rod(a: P3, b: P3, r: number, color: string, o: Pick<PieceOptions, 'part' | 'pivot' | 'glow'> & { seg?: number } = {}): this {
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    // Tilt from +y towards the target: first around x, then around y, in the kit's XYZ order.
    const g = new BoxGeometry(r * 2, len, r * 2);
    g.rotateX(Math.acos(Math.max(-1, Math.min(1, dy / len))));
    g.rotateY(Math.atan2(dx, dz));
    return this.add(g, color, { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], ...o });
  }
  /** Striped cloth sheet, `n` strips along x, sloping down towards +z by `tilt` radians, with a hanging edge. */
  awning(w: number, d: number, n: number, a: string, b: string, o: { at: P3; tilt?: number; drop?: number; glow?: number }): this {
    const tilt = o.tilt ?? 0.3;
    const drop = o.drop ?? 0.18;
    const s = w / n;
    this.group({ at: o.at, rot: [tilt, 0, 0] }, () => {
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + s * (i + 0.5);
        const color = i % 2 === 0 ? a : b;
        this.brick(s, 0.05, d, color, { at: [x, 0, 0], glow: o.glow ?? 0 });
        this.group({ at: [x, -0.02, d / 2], rot: [-tilt, 0, 0] }, () => {
          this.plate([[-s / 2, 0], [s / 2, 0], [s / 2, -drop * 0.55], [0, -drop], [-s / 2, -drop * 0.55]], 0.03, color, { glow: o.glow ?? 0 });
        });
      }
    });
    return this;
  }
  /** Solid with a constant outline of [x, y] points, `depth` long in z, with cut-free edges. */
  bar(outline: readonly (readonly [number, number])[], depth: number, color: string, o: PieceOptions = {}): this {
    return this.plate(outline, depth, color, o);
  }
}
