import { ellipsoid, lens, oval, type Figure, type Surface, type V2, type V3 } from './figure';

/** The head itself with a nose and, if wanted, ears. Returns its skin to draw the face on. */
export function skull(f: Figure, at: V3, r: V3, skin: string, nose: { color: string; y: number; r: number; long?: number }, ears = false): Surface {
  f.ball(1, skin, { at, scale: r, seg: 14 });
  const face = ellipsoid(at, r);
  f.ball(nose.r, nose.color, { at: face.at(0, nose.y).toArray(), scale: [nose.long ?? 0.9, 0.9, 1.05], seg: 7 });
  if (ears) f.mirror((s) => f.ball(0.058, skin, { at: [at[0] - 0.02, at[1] - 0.01, at[2] + s * r[2] * 0.99], scale: [0.85, 1.15, 0.6], seg: 7 }));
  return face;
}

export interface EyeStyle {
  /** Distance from the middle of the face, and height. */
  readonly on: V2;
  readonly size: V2;
  readonly iris: string;
  /** Where the pupils sit in the whites. */
  readonly look?: V2;
  readonly white?: string;
  /** A lid over the top `amount` (0 to 1) of the eye, in the skin colour. */
  readonly lid?: { readonly color: string; readonly amount: number };
  /** `tilt` lifts the inner end (worried, kind); negative drops it (determined). */
  readonly brow: { readonly color: string; readonly y: number; readonly w: number; readonly h: number; readonly tilt: number };
}

/** Bare eyes: whites, big pupils, one catchlight and brows. */
export function eyes(f: Figure, skin: Surface, e: EyeStyle): void {
  const [x, y] = e.on; const [w, h] = e.size; const [lx, ly] = e.look ?? [0, 0.004];
  f.pair(skin, e.on, oval(w, h, 12), e.white ?? '#fffaf0', { lift: 0.008, fine: 0, glow: 0.35 });
  const p = Math.min(w, h) * 0.66;
  f.mirror((s) => {
    f.decal(skin, [s * x - s * w * 0.06 + lx, y + ly], oval(p * 0.92, p, 9), e.iris, { lift: 0.015, fine: 0 });
    f.decal(skin, [s * x - s * w * 0.06 + lx + p * 0.17, y + ly + p * 0.2], oval(p * 0.32, p * 0.32, 5), '#ffffff', { lift: 0.021, fine: 0, glow: 1 });
  });
  if (e.lid) {
    const { color, amount } = e.lid;
    f.mirror((s) => f.band(skin, s * x - w * 0.54, s * x + w * 0.54, () => y + h * (0.5 - amount), (at) => y + h * (0.58 - 0.35 * ((at - s * x) / (w * 0.54)) ** 2), color, { cols: 4, rows: 1, lift: 0.024 }));
  }
  brows(f, skin, x, e.brow);
}

export function brows(f: Figure, skin: Surface, x: number, b: EyeStyle['brow']): void {
  f.mirror((s) => {
    const y = (at: number): number => b.y - (((at - s * x) * s) / b.w) * b.tilt * 2 - 0.35 * b.h * ((at - s * x) / (b.w * 0.5)) ** 2;
    f.band(skin, s * x - b.w / 2, s * x + b.w / 2, (at) => y(at) - b.h / 2, (at) => y(at) + b.h / 2, b.color, { cols: 4, rows: 1, lift: 0.022 });
  });
}

export interface LensStyle {
  readonly on: V2;
  readonly size: V2;
  readonly slant: number;
  readonly flat?: number;
  readonly color?: string;
  readonly lift?: number;
}
/** Blank glowing eyes in a mask. */
export function lenses(f: Figure, skin: Surface, l: LensStyle): void {
  f.pair(skin, l.on, lens(l.size[0], l.size[1], l.slant, l.flat), l.color ?? '#ffffff', { lift: l.lift ?? 0.034, fine: 1, glow: 0.95 });
}

/** A line for a mouth. `smile` lifts the corners, `skew` lifts the viewer's right one more. */
export function mouth(f: Figure, skin: Surface, on: V2, w: number, smile: number, color: string, o: { thick?: number; skew?: number; lift?: number } = {}): void {
  const thick = o.thick ?? 0.018;
  const y = (x: number): number => { const t = (x - on[0]) / (w / 2); return on[1] + smile * t * t + (o.skew ?? 0) * t; };
  const fat = (x: number): number => (thick / 2) * (1 - 0.55 * Math.abs((x - on[0]) / (w / 2)));
  f.band(skin, on[0] - w / 2, on[0] + w / 2, (x) => y(x) - fat(x), (x) => y(x) + fat(x), color, { cols: 6, rows: 1, lift: o.lift ?? 0.007 });
}

/** An open grin with teeth. */
export function grin(f: Figure, skin: Surface, on: V2, w: number, h: number, dark: string, skew = 0): void {
  const top = (x: number): number => { const t = (x - on[0]) / (w / 2); return on[1] + h * 0.35 * t * t + skew * t; };
  const low = (x: number): number => { const t = (x - on[0]) / (w / 2); return top(x) - h * (1 - t * t); };
  f.band(skin, on[0] - w / 2, on[0] + w / 2, low, top, dark, { cols: 6, rows: 1, lift: 0.006 });
  f.band(skin, on[0] - w * 0.4, on[0] + w * 0.4, (x) => Math.max(low(x) + 0.004, top(x) - h * 0.45), (x) => top(x) - 0.004, '#fff6e6', { cols: 6, rows: 1, lift: 0.01, glow: 0.25 });
}

/** A domino mask from ear to ear. `dip` is how far it drops over the cheeks, `peak` how far the outer corners flare. */
export function domino(f: Figure, skin: Surface, y: number, w: number, h: number, color: string, o: { peak?: number; dip?: number; lift?: number } = {}): void {
  const peak = o.peak ?? 0.02; const dip = o.dip ?? 0.03;
  const t = (x: number): number => Math.abs(x) / (w / 2);
  f.band(skin, -w / 2, w / 2,
    (x) => y - (h / 2) * (1 - 0.35 * t(x) ** 3) + dip * Math.max(0, 1 - (t(x) / 0.28) ** 2) + peak * t(x) ** 3 * 1.2,
    (x) => y + (h / 2) * (1 - 0.35 * t(x) ** 3) - dip * 0.5 * Math.max(0, 1 - (t(x) / 0.28) ** 2) + peak * t(x) ** 2,
    color, { cols: 16, rows: 2, lift: o.lift ?? 0.022 });
}
