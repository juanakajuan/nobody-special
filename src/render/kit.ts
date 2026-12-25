import {
  BufferAttribute, BufferGeometry, Color, CapsuleGeometry, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, IcosahedronGeometry,
  LatheGeometry, Matrix4, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Which moving part a vertex belongs to. The unit shader animates parts on the GPU, so a crowd of
 * hundreds costs one draw call per model.
 *
 * Models stand on y = 0, face +x, and have +z on their right-hand side. Units are metres.
 */
export const Part = {
  Body: 0,
  /** Swing forwards and back around the pivot (the hip). */
  LegL: 1, LegR: 2,
  /** Swing opposite to the legs (pivot at the shoulder). Raised while winding up, thrown forwards on attack. */
  ArmL: 3, ArmR: 4,
  /** Nods a little. Pivot at the neck. */
  Head: 5,
  /** Turns around the vertical axis through the pivot, constantly. Rotors, carousels. */
  Spin: 6,
  /** Rolls around the z axis through the pivot with distance travelled. Wheels. */
  Wheel: 7,
  /** Cloth: hangs from the pivot and streams backwards (-x) with speed. Capes, coat tails, scarves. */
  Cloth: 8,
  /** Bobs up and down on its own. Drones, floating bits. */
  Float: 9,
  /** Opens and shuts around the z axis through the pivot. Jaws, lids, staplers. */
  Jaw: 10,
} as const;
export type PartId = (typeof Part)[keyof typeof Part];

export interface PieceOptions {
  /** Centre of the piece. */
  at?: readonly [number, number, number];
  /** Euler radians, XYZ order. */
  rot?: readonly [number, number, number];
  scale?: number | readonly [number, number, number];
  part?: PartId;
  pivot?: readonly [number, number, number];
  /** 0 is lit normally, 1 ignores light and glows its own colour. */
  glow?: number;
  /** Second colour, blended in from the bottom of the piece (0) to the top (1). */
  top?: string;
}

/**
 * Builds one merged, vertex-coloured geometry from simple solids.
 *
 *   const k = new Kit();
 *   k.box(0.5, 0.6, 0.4, '#c33', { at: [0, 1, 0] });
 *   k.mirror((s) => k.capsule(0.09, 0.4, '#222', { at: [0, 0.35, 0.13 * s], part: s < 0 ? Part.LegL : Part.LegR, pivot: [0, 0.65, 0.13 * s] }));
 *   const geometry = k.build();
 */
export class Kit {
  private readonly pieces: { g: BufferGeometry; color: Color; top: Color | null; part: number; pivot: readonly [number, number, number]; glow: number }[] = [];
  private readonly offset = new Matrix4();

  add(g: BufferGeometry, color: string, o: PieceOptions = {}): this {
    const flat = g.index ? g.toNonIndexed() : g;
    const s = o.scale ?? 1;
    const m = new Matrix4().compose(
      new Vector3(...(o.at ?? [0, 0, 0])),
      new Quaternion().setFromEuler(new Euler(...(o.rot ?? [0, 0, 0]))),
      typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s),
    );
    flat.applyMatrix4(m.premultiply(this.offset));
    // A mirrored matrix turns triangles inside out.
    if (m.determinant() < 0) flip(flat);
    this.pieces.push({ g: flat, color: new Color(color), top: o.top ? new Color(o.top) : null, part: o.part ?? 0, pivot: o.pivot ?? [0, 0, 0], glow: o.glow ?? 0 });
    return this;
  }
  /** Rounded box. The default corner radius suits toy-like proportions. */
  box(w: number, h: number, d: number, color: string, o: PieceOptions & { r?: number; seg?: number } = {}): this {
    const r = Math.min(o.r ?? 0.06, w / 2.01, h / 2.01, d / 2.01);
    return this.add(new RoundedBoxGeometry(w, h, d, o.seg ?? 2, r), color, o);
  }
  /** `len` is the straight section; total height is len + 2r. */
  capsule(r: number, len: number, color: string, o: PieceOptions = {}): this {
    return this.add(new CapsuleGeometry(r, len, 3, 9), color, o);
  }
  ball(r: number, color: string, o: PieceOptions & { seg?: number } = {}): this {
    const n = o.seg ?? 12;
    return this.add(new SphereGeometry(r, n, Math.ceil(n * 0.7)), color, o);
  }
  /** Faceted lump: rocks, foliage, smoke. */
  gem(r: number, color: string, o: PieceOptions & { detail?: number } = {}): this {
    const g = new IcosahedronGeometry(r, o.detail ?? 0);
    return this.add(g, color, o);
  }
  tube(rTop: number, rBottom: number, h: number, color: string, o: PieceOptions & { seg?: number } = {}): this {
    return this.add(new CylinderGeometry(rTop, rBottom, h, o.seg ?? 12), color, o);
  }
  cone(r: number, h: number, color: string, o: PieceOptions & { seg?: number } = {}): this {
    return this.add(new ConeGeometry(r, h, o.seg ?? 10), color, o);
  }
  ring(r: number, thick: number, color: string, o: PieceOptions & { arc?: number } = {}): this {
    return this.add(new TorusGeometry(r, thick, 6, 18, o.arc ?? Math.PI * 2), color, o);
  }
  /** Spins a profile of [radius, height] points around the vertical axis. */
  lathe(profile: readonly (readonly [number, number])[], color: string, o: PieceOptions & { seg?: number } = {}): this {
    return this.add(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), o.seg ?? 14), color, o);
  }
  /** Extrudes a flat outline of [x, y] points by `depth` along z, centred. */
  plate(outline: readonly (readonly [number, number])[], depth: number, color: string, o: PieceOptions & { bevel?: number } = {}): this {
    const s = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
    const b = o.bevel ?? 0;
    const g = new ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 6 });
    g.translate(0, 0, -depth / 2);
    return this.add(g, color, o);
  }
  /** Runs `f` twice, for the left (-1) and right (+1) side. */
  mirror(f: (side: -1 | 1) => void): this {
    f(-1); f(1);
    return this;
  }
  /** Everything added inside `f` is moved, turned and scaled together. Pivots are not touched, so give them in final space. */
  group(o: Pick<PieceOptions, 'at' | 'rot' | 'scale'>, f: () => void): this {
    const saved = this.offset.clone();
    const s = o.scale ?? 1;
    this.offset.multiply(new Matrix4().compose(new Vector3(...(o.at ?? [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(o.rot ?? [0, 0, 0]))), typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s)));
    f();
    this.offset.copy(saved);
    return this;
  }

  build(): BufferGeometry {
    let n = 0;
    for (const p of this.pieces) n += p.g.getAttribute('position').count;
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const col = new Uint8Array(n * 4);
    const pivot = new Float32Array(n * 4);
    let at = 0;
    const c = new Color();
    for (const p of this.pieces) {
      const gp = p.g.getAttribute('position');
      const gn = p.g.getAttribute('normal');
      p.g.computeBoundingBox();
      const lo = p.g.boundingBox!.min.y;
      const hi = p.g.boundingBox!.max.y;
      for (let i = 0; i < gp.count; i++, at++) {
        pos.set([gp.getX(i), gp.getY(i), gp.getZ(i)], at * 3);
        nor.set([gn.getX(i), gn.getY(i), gn.getZ(i)], at * 3);
        c.copy(p.color);
        if (p.top) c.lerp(p.top, hi > lo ? (gp.getY(i) - lo) / (hi - lo) : 0);
        col.set([c.r * 255, c.g * 255, c.b * 255, p.glow * 255], at * 4);
        pivot.set([...p.pivot, p.part], at * 4);
      }
      p.g.dispose();
    }
    const out = new BufferGeometry();
    out.setAttribute('position', new BufferAttribute(pos, 3));
    out.setAttribute('normal', new BufferAttribute(nor, 3));
    out.setAttribute('aColor', new BufferAttribute(col, 4, true));
    out.setAttribute('aPivot', new BufferAttribute(pivot, 4));
    out.computeBoundingBox();
    return out;
  }
}

function flip(g: BufferGeometry): void {
  for (const name of ['position', 'normal']) {
    const a = g.getAttribute(name) as BufferAttribute;
    for (let i = 0; i < a.count; i += 3) {
      const x = a.getX(i + 1); const y = a.getY(i + 1); const z = a.getZ(i + 1);
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, x, y, z);
    }
  }
}
