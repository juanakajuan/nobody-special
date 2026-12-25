import { BufferAttribute, BoxGeometry, BufferGeometry, CylinderGeometry, Euler, LatheGeometry, Matrix4, Quaternion, ShapeUtils, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { Kit, Part, type PartId, type PieceOptions } from '../../kit';

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];
export type Side = -1 | 1;

/** Where the joints of one person are. Both outfits of a hero share a rig, so players recognise them. */
export interface Rig {
  /** Hip pivot: height, and distance from the middle. */
  readonly hip: V2;
  /** Shoulder pivot: height, and distance from the middle. */
  readonly shoulder: V2;
  readonly neck: number;
  /** Centre of the head: x, y. */
  readonly head: V2;
  /** Radians the face looks up, so it can be seen from the game camera. */
  readonly tilt: number;
}

/**
 * A curved skin that flat drawings can be wrapped onto. x runs to the viewer's right when looking at the front,
 * y runs up, both in metres. `x = half` is the middle of the back.
 */
export interface Surface {
  readonly at: (x: number, y: number) => Vector3;
  readonly half: number;
}

export function ellipsoid(c: V3, r: V3): Surface {
  return {
    half: Math.PI * r[2],
    at: (x, y) => {
      const yaw = -x / r[2]; const pitch = y / r[1];
      return new Vector3(c[0] + Math.cos(pitch) * Math.cos(yaw) * r[0], c[1] + Math.sin(pitch) * r[1], c[2] + Math.cos(pitch) * Math.sin(yaw) * r[2]);
    },
  };
}

export interface WrapOptions extends PieceOptions {
  /** Height above the skin. */
  lift?: number;
  /** Extra height in the middle, for a cushioned look. */
  puff?: number;
  /** Close the underside too, for strips that stand clear of the body. */
  closed?: boolean;
}

interface Fill { readonly inverse: Matrix4; readonly reach: number; readonly floor: number; readonly joint: string }
const jointKey = (part: PartId, pivot: V3): string => `${part}:${pivot.join()}`;
function placed(at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: number | V3 = 1): Matrix4 {
  return new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...rot)), typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale));
}

export class Figure extends Kit {
  private readonly queue: { g: BufferGeometry; color: string; part: PartId; pivot: V3; rest: PieceOptions }[] = [];
  private readonly fills: Fill[] = [];
  private readonly frame = new Matrix4();
  private keep: Side | null = null;
  private joint: { part: PartId; pivot: V3 } | null = null;

  constructor(readonly rig: Rig) { super(); }

  override add(g: BufferGeometry, color: string, o: PieceOptions = {}): this {
    const { at, rot, scale, part, pivot, ...rest } = this.joint ? { ...this.joint, ...o } : o;
    g.applyMatrix4(placed(at, rot, scale));
    const shape = solid(g, this.keep).applyMatrix4(this.frame);
    this.queue.push({ g: shape, color, part: part ?? Part.Body, pivot: pivot ?? [0, 0, 0], rest });
    return this;
  }
  override group(o: Pick<PieceOptions, 'at' | 'rot' | 'scale'>, f: () => void): this {
    const saved = this.frame.clone();
    this.frame.multiply(placed(o.at, o.rot, o.scale));
    f();
    this.frame.copy(saved);
    return this;
  }
  override ball(r: number, color: string, o: PieceOptions & { seg?: number } = {}): this {
    return this.fill(r, o.seg ?? 12, Math.PI, o).add(new SphereGeometry(r, o.seg ?? 12, Math.ceil((o.seg ?? 12) * 0.7)), color, o);
  }
  /** Notes that the inside of a sphere (down to `down` radians) can never be seen, so `build` may drop what is in there. */
  private fill(r: number, seg: number, down: number, o: PieceOptions): this {
    if (this.keep) return this;
    const inverse = this.frame.clone().multiply(placed(o.at, o.rot, o.scale)).invert();
    this.fills.push({ inverse, reach: r * Math.cos(Math.PI / seg) ** 2 * 0.97, floor: down >= Math.PI ? -Infinity : Math.cos(down) * r + 0.03, joint: jointKey(o.part ?? this.joint?.part ?? Part.Body, o.pivot ?? this.joint?.pivot ?? [0, 0, 0]) });
    return this;
  }
  override build(): BufferGeometry {
    for (const { g, color, part, pivot, rest } of this.queue) {
      const key = jointKey(part, pivot);
      const seen = solid(g, null, this.fills.filter((f) => f.joint === key));
      if (seen.getAttribute('position').count > 0) super.add(seen, color, { ...rest, part, pivot });
      g.dispose();
    }
    this.queue.length = 0;
    return super.build();
  }
  /** Keeps only the left (-1) or right (1) half of everything added inside `f`, and moves it by `shift`. */
  half(s: Side, shift: V3, f: () => void): this {
    this.group({ at: shift }, () => { this.keep = s; f(); this.keep = null; });
    return this;
  }

  /** Everything added inside `f` belongs to one moving part. */
  move(part: PartId, pivot: V3, f: () => void): this {
    const saved = this.joint;
    this.joint = { part, pivot };
    f();
    this.joint = saved;
    return this;
  }
  /** Both legs. Inside, the origin is on the ground below the hip. */
  legs(f: (s: Side) => void): this {
    const [y, z] = this.rig.hip;
    return this.mirror((s) => this.move(s < 0 ? Part.LegL : Part.LegR, [0, y, z * s], () => this.group({ at: [0, 0, z * s] }, () => f(s))));
  }
  /** One arm that swings. Inside, the origin is the shoulder. */
  arm(s: Side, f: (s: Side) => void): this {
    const [y, z] = this.rig.shoulder;
    return this.move(s < 0 ? Part.ArmL : Part.ArmR, [0, y, z * s], () => this.group({ at: [0, y, z * s] }, () => f(s)));
  }
  arms(f: (s: Side) => void): this {
    return this.mirror((s) => this.arm(s, f));
  }
  /** One arm that carries something. It nods with the body and never swings, so what it holds stays upright. */
  carry(s: Side, f: (s: Side) => void): this {
    const [y, z] = this.rig.shoulder;
    return this.move(Part.Head, [0, y, z * s], () => this.group({ at: [0, y, z * s] }, () => f(s)));
  }
  /** Inside, the origin is the centre of the head and the face looks along +x. */
  head(f: () => void): this {
    const { neck, head, tilt } = this.rig;
    return this.move(Part.Head, [0, neck, 0], () => this.group({ at: [head[0], head[1], 0], rot: [0, 0, tilt] }, f));
  }

  /** Tapered limb with round ends, from `a` (radius `ra`) to `b` (radius `rb`). */
  bone(a: V3, b: V3, ra: number, rb: number, color: string, o: PieceOptions & { seg?: number } = {}): this {
    const len = new Vector3(...a).distanceTo(new Vector3(...b));
    return this.along(a, b, [[0, -ra], [ra * 0.74, -ra * 0.68], [ra, 0], [rb, len], [rb * 0.6, len + rb * 0.66], [0, len + rb * 0.85]], color, o);
  }
  /** A cuff: like `bone` with flat ends. */
  cuff(a: V3, b: V3, ra: number, rb: number, color: string, o: PieceOptions & { seg?: number } = {}): this {
    const len = new Vector3(...a).distanceTo(new Vector3(...b));
    const from = new Vector3(...a);
    const g = new CylinderGeometry(rb, ra, len, o.seg ?? 10).translate(0, len / 2, 0);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...b).sub(from).normalize()));
    return this.add(g.translate(from.x, from.y, from.z), color, o);
  }
  private along(a: V3, b: V3, profile: readonly V2[], color: string, o: PieceOptions & { seg?: number }): this {
    const from = new Vector3(...a);
    const g = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), o.seg ?? 9);
    g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...b).sub(from).normalize()));
    return this.add(g.translate(from.x, from.y, from.z), color, o);
  }
  /** Part of a sphere from the top down to `down` radians. */
  dome(r: number, down: number, color: string, o: PieceOptions & { seg?: number; rows?: number } = {}): this {
    return this.fill(r, o.seg ?? 12, down, o).add(new SphereGeometry(r, o.seg ?? 12, o.rows ?? 4, 0, Math.PI * 2, 0, down), color, o);
  }
  /** Round-toed shoe standing on the ground, pointing along +x. */
  shoe(len: number, wide: number, high: number, color: string, sole: string, x = 0.06): this {
    this.tube(1, 1, 0.055, sole, { at: [x, 0.0275, 0], scale: [len / 2, 1, wide / 2], seg: 12 });
    return this.dome(1, Math.PI / 2, color, { at: [x - 0.006, 0.052, 0], scale: [len / 2 - 0.012, high, wide / 2 - 0.01], seg: 12 });
  }
  /** A crisp little block for buckles, badges and pages. */
  chip(w: number, h: number, d: number, color: string, o: PieceOptions = {}): this {
    return this.add(new BoxGeometry(w, h, d), color, o);
  }
  /** A thin ring, lighter than `ring`. */
  hoop(r: number, thick: number, color: string, o: PieceOptions & { seg?: number; arc?: number } = {}): this {
    return this.add(new TorusGeometry(r, thick, 4, o.seg ?? 14, o.arc ?? Math.PI * 2), color, o);
  }
  /** A soft-cornered block at a third of the triangles of `box`. */
  block(w: number, h: number, d: number, color: string, o: PieceOptions & { r?: number } = {}): this {
    return this.box(w, h, d, color, { ...o, seg: 1 });
  }
  /** Mitten hand with a thumb pointing forwards. */
  mitt(at: V3, r: number, color: string, s: Side): this {
    this.ball(r, color, { at, scale: [1, 1.08, 0.86], seg: 9 });
    return this.bone([at[0] + r * 0.45, at[1] + r * 0.35, at[2] - s * r * 0.35], [at[0] + r * 1.0, at[1] - r * 0.15, at[2] - s * r * 0.55], r * 0.34, r * 0.3, color, { seg: 6 });
  }
  /** Body of revolution, squashed by `sx` and `sz`. Returns its skin for emblems, belts and straps. */
  torso(profile: readonly V2[], sx: number, sz: number, color: string, o: PieceOptions & { seg?: number; square?: number } = {}): Surface {
    const g = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), o.seg ?? 16);
    const square = o.square ?? 2;
    if (square > 2) {
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const k = corner(Math.atan2(p.getZ(i), p.getX(i)), square); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
      g.computeVertexNormals();
    }
    this.add(g, color, { ...o, scale: [sx, 1, sz] });
    return latheSkin(profile, sx, sz, square);
  }

  /** Wraps a strip between two edges onto a skin: masks, belts, moustaches, sashes. */
  band(skin: Surface, x0: number, x1: number, bottom: (x: number) => number, top: (x: number) => number, color: string, o: WrapOptions & { cols?: number; rows?: number } = {}): this {
    const cols = o.cols ?? 10; const rows = o.rows ?? 2;
    const uv: V2[] = []; const tris: number[] = []; const rim: number[] = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const x = x0 + ((x1 - x0) * i) / cols;
        const b = bottom(x);
        uv.push([x, b + ((top(x) - b) * j) / rows]);
        const n = j * (cols + 1) + i;
        if (i < cols && j < rows) tris.push(n, n + 1, n + cols + 2, n, n + cols + 2, n + cols + 1);
      }
    }
    const w = cols + 1;
    for (let i = 0; i < cols; i++) rim.push(i);
    for (let j = 0; j < rows; j++) rim.push(j * w + cols);
    for (let i = cols; i > 0; i--) rim.push(rows * w + i);
    for (let j = rows; j > 0; j--) rim.push(j * w);
    return this.add(wrapped(skin, uv, tris, rim, o.lift ?? 0.012, o.puff ?? 0, o.closed ?? false), color, o);
  }
  /** Wraps an outline onto a skin, centred on `on`: emblems, eyes, badges. */
  decal(skin: Surface, on: V2, outline: readonly V2[], color: string, o: WrapOptions & { flip?: boolean; turn?: number; size?: number; fine?: number } = {}): this {
    const k = o.size ?? 1; const c = Math.cos(o.turn ?? 0) * k; const s = Math.sin(o.turn ?? 0) * k; const m = o.flip ? -1 : 1;
    let points = outline.map(([x, y]) => new Vector2(on[0] + m * (c * x - s * y), on[1] + s * x + c * y));
    if (ShapeUtils.area(points) < 0) points = points.reverse();
    const uv: V2[] = points.map((p) => [p.x, p.y]);
    let tris = ShapeUtils.triangulateShape(points, []).flat();
    let rim = uv.map((_, i) => i);
    for (let level = o.fine ?? 1; level > 0; level--) {
      const middles = new Map<string, number>();
      const middle = (a: number, b: number): number => {
        const key = a < b ? `${a},${b}` : `${b},${a}`;
        const known = middles.get(key);
        if (known !== undefined) return known;
        const p = uv[a]!; const q = uv[b]!;
        uv.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
        middles.set(key, uv.length - 1);
        return uv.length - 1;
      };
      const next: number[] = [];
      for (let i = 0; i < tris.length; i += 3) {
        const a = tris[i]!; const b = tris[i + 1]!; const d = tris[i + 2]!;
        const ab = middle(a, b); const bd = middle(b, d); const da = middle(d, a);
        next.push(a, ab, da, ab, b, bd, da, bd, d, ab, bd, da);
      }
      rim = rim.flatMap((a, i) => [a, middle(a, rim[(i + 1) % rim.length]!)]);
      tris = next;
    }
    return this.add(wrapped(skin, uv, tris, rim, o.lift ?? 0.012, o.puff ?? 0, o.closed ?? false), color, o);
  }
  /** The same decal on the left and on the right. */
  pair(skin: Surface, on: V2, outline: readonly V2[], color: string, o: WrapOptions & { turn?: number; size?: number; fine?: number } = {}): this {
    this.decal(skin, on, outline, color, o);
    return this.decal(skin, [-on[0], on[1]], outline, color, { ...o, flip: true });
  }
  /** A strap over one shoulder and under the other arm, all the way round. `lean` is how far it rises, and to which side. */
  sash(skin: Surface, middle: number, lean: number, wide: number, color: string, o: WrapOptions = {}): this {
    const y = (x: number): number => middle + lean * Math.sin((x / skin.half) * Math.PI);
    return this.band(skin, -skin.half, skin.half, (x) => y(x) - wide / 2, (x) => y(x) + wide / 2, color, { cols: 18, rows: 1, ...o });
  }
  /** A level strap all the way round. */
  belt(skin: Surface, y: number, wide: number, color: string, o: WrapOptions = {}): this {
    return this.sash(skin, y, 0, wide, color, o);
  }

  /** A hanging sheet behind the body with its own lining, fine enough to ripple. Call it inside `cloth`. */
  sheet(o: SheetOptions): this {
    return this.drape({
      ...o,
      at: (c, t) => {
        const wide = o.top + (o.bottom - o.top) * Math.sin((t * Math.PI) / 2);
        const x = -o.back - (o.flare ?? 0.1) * t - (o.belly ?? 0) * Math.sin(t * Math.PI) + (o.curl ?? 0.2) * c * c * (1 - t) ** 1.5 + (o.fold ?? 0.025) * t * Math.cos(c * Math.PI * (o.folds ?? 3));
        return [x, o.y - (o.len + (o.hem?.(c) ?? 0)) * t + (o.dip ?? 0) * c * c * (1 - t), (o.z ?? 0) + wide * c];
      },
      inner: [0.022, 0, 0],
    });
  }
  /** Two-sided cloth over any shape. `at(c, t)`: c runs -1 (left) to 1 (right), t from the top (0) to the hem (1). */
  drape(o: DrapeOptions): this {
    const cols = o.cols ?? 10; const rows = o.rows ?? 7;
    const point = (i: number, j: number, inner: number): V3 => {
      const [x, y, z] = o.at((i / cols) * 2 - 1, j / rows);
      return [x + o.inner[0] * inner, y + o.inner[1] * inner, z + o.inner[2] * inner];
    };
    const face = (inner: number, flip: boolean): BufferGeometry => {
      const pos: number[] = []; const index: number[] = [];
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) pos.push(...point(i, j, inner));
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const a = j * (cols + 1) + i; const b = a + 1; const d = a + cols + 1; const e = d + 1;
          index.push(...(flip ? [a, b, e, a, e, d] : [a, e, b, a, d, e]));
        }
      }
      return meshed(pos, index);
    };
    const outer = face(0, false);
    if (o.weave) {
      // One piece per colour, all with the normals of the whole sheet.
      const all = outer.toNonIndexed();
      const cells = new Map<string, number[]>();
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = o.weave(i, j); const list = cells.get(c) ?? []; list.push(j * cols + i); cells.set(c, list); }
      for (const [color, list] of cells) this.add(pick(all, list.flatMap((n) => [n * 2, n * 2 + 1])), color);
    } else this.add(outer, o.color);
    this.add(face(1, true), o.lining);
    const edge: V2[] = [];
    for (let j = 0; j < rows; j++) edge.push([0, j]);
    for (let i = 0; i < cols; i++) edge.push([i, rows]);
    for (let j = rows; j > 0; j--) edge.push([cols, j]);
    for (let i = cols; i > 0; i--) edge.push([i, 0]);
    const pos: number[] = [];
    edge.forEach(([i, j], n) => {
      const [i2, j2] = edge[(n + 1) % edge.length]!;
      const a = point(i, j, 0); const b = point(i2, j2, 0); const c = point(i, j, 1); const d = point(i2, j2, 1);
      pos.push(...a, ...c, ...d, ...a, ...d, ...b);
    });
    this.add(meshed(pos), o.trim ?? o.color);
    for (const { on: [c, t], r, inside, color } of o.stars ?? []) {
      const p = new Vector3(...o.at(c, t)); const e = 0.02;
      const across = new Vector3(...o.at(c + e, t)).sub(p).normalize(); const down = new Vector3(...o.at(c, t + e)).sub(p).normalize();
      const out = across.clone().cross(down).normalize().multiplyScalar(-1);
      p.addScaledVector(new Vector3(...o.inner), inside ? 1 : 0).addScaledVector(out, inside ? -0.009 : 0.009);
      const flat: number[] = [];
      const shape = star(4, r, r * 0.36);
      shape.forEach((q, i) => {
        const n = shape[(i + 1) % shape.length]!;
        for (const [x, y] of inside ? [[0, 0] as const, q, n] : [[0, 0] as const, n, q]) flat.push(...p.clone().addScaledVector(across, x).addScaledVector(down, y).toArray());
      });
      this.add(meshed(flat), color, { glow: 0.95 });
    }
    return this;
  }
  /** A pointed leaf with a raised rib, growing along +x from `at` and bending down by `bend`. */
  leaf(len: number, wide: number, bend: number, color: string, o: PieceOptions & { rows?: number } = {}): this {
    const rows = o.rows ?? 5;
    const ring = (i: number): readonly [Vector3, Vector3, Vector3, Vector3] => {
      const t = i / rows; const w = (wide / 2) * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) ** 0.8; const y = -bend * t * t;
      return [new Vector3(len * t, y + w * 0.32, 0), new Vector3(len * t, y, w), new Vector3(len * t, y - w * 0.16, 0), new Vector3(len * t, y, -w)];
    };
    const pos: number[] = [];
    for (let i = 0; i < rows; i++) {
      const a = ring(i); const b = ring(i + 1);
      for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; for (const p of [a[k]!, a[n]!, b[n]!, a[k]!, b[n]!, b[k]!]) pos.push(p.x, p.y, p.z); }
    }
    return this.add(meshed(pos), color, o);
  }
  cloth(pivot: V3, f: () => void): this {
    return this.move(Part.Cloth, pivot, f);
  }
}

interface ClothOptions {
  readonly color: string;
  readonly lining: string;
  readonly trim?: string;
  readonly cols?: number;
  readonly rows?: number;
  /** Colour of each cell of the outside, for stripes and checks. */
  readonly weave?: (col: number, row: number) => string;
  readonly stars?: readonly { readonly on: V2; readonly r: number; readonly inside: boolean; readonly color: string }[];
}
export interface DrapeOptions extends ClothOptions {
  readonly at: (c: number, t: number) => V3;
  /** From the outside to the lining. */
  readonly inner: V3;
}
export interface SheetOptions extends ClothOptions {
  /** Height of the top edge, and length of the drop. */
  readonly y: number;
  readonly len: number;
  /** Half widths. */
  readonly top: number;
  readonly bottom: number;
  /** Distance behind the middle of the body. */
  readonly back: number;
  /** How far the top corners reach forwards, how far they drop, and how far the bottom kicks out. */
  readonly curl?: number;
  readonly dip?: number;
  readonly flare?: number;
  readonly fold?: number;
  readonly folds?: number;
  /** Extra length at c = -1 (left) to 1 (right). */
  readonly hem?: (c: number) => number;
  readonly z?: number;
  /** Pushes the middle back, to clear a round body. */
  readonly belly?: number;
}

/** Turns a circle into a rounded square as `n` rises above 2. */
function corner(angle: number, n: number): number {
  return (Math.abs(Math.cos(angle)) ** n + Math.abs(Math.sin(angle)) ** n) ** (-1 / n);
}

export function latheSkin(profile: readonly V2[], sx: number, sz: number, square = 2): Surface {
  let widest = 0;
  for (const [r] of profile) widest = Math.max(widest, r);
  const radius = (y: number): number => {
    for (let i = 1; i < profile.length; i++) {
      const [r0, y0] = profile[i - 1]!; const [r1, y1] = profile[i]!;
      if (y <= y1 && y1 > y0) return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0));
    }
    return 0.001;
  };
  const wide = widest * sz;
  return { half: Math.PI * wide, at: (x, y) => { const r = radius(y) * corner(x / wide, square); return new Vector3(r * sx * Math.cos(x / wide), y, -r * sz * Math.sin(x / wide)); } };
}

function meshed(pos: number[], index?: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  if (index) g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** The chosen triangles of a non-indexed geometry. */
function pick(g: BufferGeometry, triangles: readonly number[]): BufferGeometry {
  const out = new BufferGeometry();
  for (const name of ['position', 'normal']) {
    const from = g.getAttribute(name).array; const to = new Float32Array(triangles.length * 9);
    triangles.forEach((t, i) => { for (let k = 0; k < 9; k++) to[i * 9 + k] = from[t * 9 + k]!; });
    out.setAttribute(name, new BufferAttribute(to, 3));
  }
  return out;
}

/** Drops triangles without area, those buried in one of `fills` and, when `keep` is given, everything on the other side of z = 0. */
function solid(source: BufferGeometry, keep: Side | null, fills: readonly Fill[] = []): BufferGeometry {
  const q = new Vector3();
  const buried = (f: Fill, v: Vector3): boolean => { q.copy(v).applyMatrix4(f.inverse); return q.y > f.floor && q.lengthSq() < f.reach * f.reach; };
  const g = source.index ? source.toNonIndexed() : source;
  const p = g.getAttribute('position'); const n = g.getAttribute('normal');
  const pos: number[] = []; const nor: number[] = [];
  type Corner = readonly [Vector3, Vector3];
  for (let i = 0; i < p.count; i += 3) {
    let poly: Corner[] = [0, 1, 2].map((k) => [new Vector3().fromBufferAttribute(p, i + k), new Vector3().fromBufferAttribute(n, i + k)] as const);
    const [a, b, c] = poly;
    if (b![0].clone().sub(a![0]).cross(c![0].clone().sub(a![0])).lengthSq() < 1e-13) continue;
    if (fills.some((f) => poly.every(([v]) => buried(f, v)))) continue;
    if (keep) {
      const clipped: Corner[] = [];
      poly.forEach((v, k) => {
        const w = poly[(k + 1) % poly.length]!; const dv = v[0].z * keep; const dw = w[0].z * keep;
        if (dv >= 0) clipped.push(v);
        if (dv >= 0 !== dw >= 0) { const t = dv / (dv - dw); clipped.push([v[0].clone().lerp(w[0], t), v[1].clone().lerp(w[1], t)]); }
      });
      poly = clipped;
    }
    for (let k = 2; k < poly.length; k++) for (const v of [poly[0]!, poly[k - 1]!, poly[k]!]) { pos.push(...v[0].toArray()); nor.push(...v[1].toArray()); }
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  out.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  return out;
}

function wrapped(skin: Surface, uv: readonly V2[], tris: readonly number[], rim: readonly number[], lift: number, puff: number, closed: boolean): BufferGeometry {
  const edge = new Set(rim);
  const e = 0.004;
  const top: Vector3[] = []; const under: Vector3[] = [];
  uv.forEach(([x, y], i) => {
    const p = skin.at(x, y);
    const n = skin.at(x + e, y).sub(skin.at(x - e, y)).cross(skin.at(x, y + e).sub(skin.at(x, y - e))).normalize();
    top.push(p.clone().addScaledVector(n, lift + (edge.has(i) ? 0 : puff)));
    under.push(p.clone().addScaledVector(n, -0.02));
  });
  const front = meshed(top.flatMap((p) => [p.x, p.y, p.z]), [...tris]).toNonIndexed();
  const wall: number[] = [];
  const put = (p: Vector3): void => { wall.push(p.x, p.y, p.z); };
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length]!;
    put(top[a]!); put(under[a]!); put(under[b]!); put(top[a]!); put(under[b]!); put(top[b]!);
  });
  if (closed) for (let i = 0; i < tris.length; i += 3) { put(under[tris[i]!]!); put(under[tris[i + 2]!]!); put(under[tris[i + 1]!]!); }
  const sides = meshed(wall);
  const joined = new BufferGeometry();
  for (const name of ['position', 'normal']) {
    const a = front.getAttribute(name).array; const b = sides.getAttribute(name).array;
    const all = new Float32Array(a.length + b.length);
    all.set(a, 0); all.set(b, a.length);
    joined.setAttribute(name, new BufferAttribute(all, 3));
  }
  return joined;
}

// Outlines, in metres around their own centre.

export function oval(w: number, h: number, n = 12): V2[] {
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [(Math.cos(a) * w) / 2, (Math.sin(a) * h) / 2] as const; });
}
export function star(points: number, r: number, inner: number, spin = Math.PI / 2): V2[] {
  return Array.from({ length: points * 2 }, (_, i) => { const a = spin + (i / points) * Math.PI; const q = i % 2 ? inner : r; return [Math.cos(a) * q, Math.sin(a) * q] as const; });
}
/** A masked hero's eye. The outer corner (+x) is higher by `slant`; `flat` cuts the brow side down for a sterner look. */
export function lens(w: number, h: number, slant: number, flat = 0.5): V2[] {
  return [
    [-w * 0.5, -slant * 0.5 - h * 0.05], [-w * 0.34, -h * 0.38 - slant * 0.3], [0, -h * 0.5], [w * 0.32, -h * 0.34 + slant * 0.3],
    [w * 0.5, h * 0.12 + slant * 0.5], [w * 0.42, h * 0.42 + slant * 0.5], [0, h * (0.5 - flat * 0.25)], [-w * 0.4, h * (0.38 - flat * 0.45) - slant * 0.4],
  ];
}
