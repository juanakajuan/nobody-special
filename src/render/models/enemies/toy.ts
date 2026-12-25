import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { Kit, Part, type PartId, type PieceOptions } from '../../kit';

export type Vec3 = readonly [number, number, number];
type Placed = Omit<PieceOptions, 'at'>;

const UP = new Vector3(0, 1, 0);

/**
 * Cheap solids for the crowd. The Kit's rounded box costs 300 triangles and its ball 190; up to 400 of
 * these models are on screen, so each solid here is the fewest triangles that still shade as round.
 */
export class Toy extends Kit {
  /** Box with soft corners in 44 triangles. `taper` scales the top in x and z. */
  block(w: number, h: number, d: number, color: string, o: PieceOptions & { r?: number; taper?: readonly [number, number] } = {}): this {
    const r = Math.min(o.r ?? 0.06, w * 0.45, h * 0.45, d * 0.45);
    return this.add(chamfered(w, h, d, r, o.taper ?? [1, 1]), color, o);
  }
  /** Hard box in 12 triangles, for eyes, stripes and labels. */
  bit(w: number, h: number, d: number, color: string, o: PieceOptions = {}): this {
    return this.add(new BoxGeometry(w, h, d), color, o);
  }
  /** Tapered rod from one point to another. */
  limb(from: Vec3, to: Vec3, r0: number, r1: number, color: string, o: Placed & { seg?: number } = {}): this {
    const a = new Vector3(...from);
    const along = new Vector3(...to).sub(a);
    const g = new CylinderGeometry(r1, r0, along.length(), o.seg ?? 6);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(UP, along.clone().normalize()));
    const mid = a.addScaledVector(along, 0.5);
    return this.add(g, color, { ...o, at: [mid.x, mid.y, mid.z] });
  }
  /** Low ball. `seg` 6 is a hand, 9 is a head. */
  blob(r: number | Vec3, color: string, o: Omit<PieceOptions, 'scale'> & { seg?: number } = {}): this {
    const seg = o.seg ?? 6;
    return this.add(new SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.7))), color, { ...o, scale: r });
  }
  /** Low torus, lying in the xy plane like the Kit's. */
  hoop(r: number, thick: number, color: string, o: PieceOptions & { arc?: number; seg?: number } = {}): this {
    return this.add(new TorusGeometry(r, thick, 4, o.seg ?? 10, o.arc ?? Math.PI * 2), color, o);
  }
  /** Cloth panel hanging from `pivot`: `h` long, `w` wide across z, cut into strips so it can ripple. */
  drape(w: number, h: number, color: string, pivot: Vec3, o: Omit<PieceOptions, 'part' | 'pivot' | 'at'> & { thick?: number; cuts?: number; tilt?: number } = {}): this {
    const g = new BoxGeometry(o.thick ?? 0.04, h, w, 1, o.cuts ?? 3, 1);
    g.translate(0, -h / 2, 0);
    return this.add(g, color, { ...o, at: pivot, rot: o.rot ?? [0, 0, -(o.tilt ?? 0)], part: Part.Cloth, pivot });
  }
  legs(o: { hip: number; gap: number; r: number; color: string; shoe: string; size: Vec3; x?: number; thin?: number }): this {
    const x = o.x ?? 0;
    return this.mirror((s) => {
      const move = { part: side(Part.LegL, Part.LegR, s), pivot: [x, o.hip, o.gap * s] as const };
      this.limb([x, o.hip + 0.06, o.gap * s], [x, o.size[1] * 0.6, o.gap * s], o.r, o.r * (o.thin ?? 0.85), o.color, move);
      this.block(o.size[0], o.size[1], o.size[2], o.shoe, { at: [x + o.size[0] * 0.17, o.size[1] / 2, o.gap * s], r: o.size[1] * 0.4, taper: [0.8, 0.85], ...move });
    });
  }
  /** Arms hang from [x, y, ±z]; hands land `reach` forwards and `drop` down. */
  arms(o: { y: number; z: number; x?: number; r: number; drop: number; reach?: number; splay?: number; color: string; hand: string; fist: number; only?: -1 | 1; still?: boolean }): this {
    const x = o.x ?? 0;
    return this.mirror((s) => {
      if (o.only !== undefined && o.only !== s) return;
      const sh = [x, o.y, o.z * s] as const;
      const move = o.still ? {} : { part: side(Part.ArmL, Part.ArmR, s), pivot: sh };
      const end = [x + (o.reach ?? 0.05), o.y - o.drop, (o.z + (o.splay ?? 0.06)) * s] as const;
      this.limb(sh, end, o.r, o.r * 0.9, o.color, move);
      this.blob(o.fist, o.hand, { at: end, ...move });
    });
  }
}

export const side = <L extends PartId, R extends PartId>(l: L, r: R, s: -1 | 1): L | R => (s < 0 ? l : r);

/** Where local point [x, y] of a group at `at`, turned by `a` around z, ends up. For giving pivots in final space. */
export function turned(at: Vec3, a: number, x: number, y: number, z = 0): Vec3 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [at[0] + c * x - s * y, at[1] + s * x + c * y, at[2] + z];
}

/** Faces keep flat normals and the narrow bevels blend between them, which reads as a moulded edge. */
function chamfered(w: number, h: number, d: number, r: number, taper: readonly [number, number]): BufferGeometry {
  const half = [w / 2, h / 2, d / 2] as const;
  const pos: number[] = [];
  const nor: number[] = [];
  const corner = (sign: Vec3, axis: number): [Vector3, Vector3] => {
    const p = new Vector3(...([0, 1, 2] as const).map((i) => sign[i] * (half[i] - (i === axis ? 0 : r))));
    const n = new Vector3().setComponent(axis, sign[axis]!);
    const t = p.y / h + 0.5;
    p.x *= 1 + (taper[0] - 1) * t;
    p.z *= 1 + (taper[1] - 1) * t;
    return [p, n];
  };
  const tri = (a: [Vector3, Vector3], b: [Vector3, Vector3], c: [Vector3, Vector3]): void => {
    const face = b[0].clone().sub(a[0]).cross(c[0].clone().sub(a[0]));
    const out = a[1].clone().add(b[1]).add(c[1]);
    for (const [p, n] of face.dot(out) < 0 ? [a, c, b] : [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); }
  };
  const S = [-1, 1] as const;
  const sign = (axis: number, s: number, u: number, v: number): Vec3 => {
    const out: [number, number, number] = [0, 0, 0];
    out[axis] = s; out[(axis + 1) % 3] = u; out[(axis + 2) % 3] = v;
    return out;
  };
  for (const axis of [0, 1, 2]) {
    const next = (axis + 1) % 3;
    for (const s of S) {
      const f = (u: number, v: number): [Vector3, Vector3] => corner(sign(axis, s, u, v), axis);
      tri(f(-1, -1), f(1, -1), f(1, 1));
      tri(f(-1, -1), f(1, 1), f(-1, 1));
      for (const u of S) {
        const a = corner(sign(axis, s, u, -1), axis); const b = corner(sign(axis, s, u, 1), axis);
        const c = corner(sign(axis, s, u, -1), next); const e = corner(sign(axis, s, u, 1), next);
        tri(a, b, e);
        tri(a, e, c);
      }
    }
  }
  for (const x of S) for (const y of S) for (const z of S) tri(corner([x, y, z], 0), corner([x, y, z], 1), corner([x, y, z], 2));
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  return g;
}
