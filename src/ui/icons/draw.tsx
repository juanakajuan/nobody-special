import type { ComponentChildren, JSX } from 'preact';
import { useState } from 'preact/hooks';

/**
 * Drawing kit for the icon set. Everything sits on a 48 x 48 grid.
 * `Toy` is the house style: one flat colour with a shaded lip along the bottom right, so every icon is lit from the top left.
 */
export type Tone = readonly [lit: string, shade: string];
export type Art = () => JSX.Element;

export const orange: Tone = ['#f2542d', '#bd3a20'];
export const yellow: Tone = ['#ffc83d', '#e0951f'];
export const teal: Tone = ['#2fa7a0', '#1c7778'];
/** Paper goods. A step darker than the page colour so it still has an edge on a paper card. */
export const cream: Tone = ['#f3e0b8', '#cfae79'];
export const slate: Tone = ['#645f94', '#464172'];
export const steel: Tone = ['#b3bdd2', '#7c88a8'];
export const wood: Tone = ['#b0703f', '#7f4b2a'];
export const leaf: Tone = ['#86b548', '#57852f'];
export const ice: Tone = ['#9fdbe6', '#5cadc8'];
export const cobalt: Tone = ['#4c7fc4', '#33599a'];
export const skin: Tone = ['#d99a6c', '#ad6f48'];
export const copper: Tone = ['#dd8750', '#a95a33'];
/** Marks drawn on top of a shape: eyes, holes, print. */
export const ink = '#2b2848';
export const paper = '#fff3da';

const n = (v: number): string => String(Math.round(v * 100) / 100);

export const ell = (x: number, y: number, rx: number, ry: number): string =>
  `M${n(x - rx)} ${n(y)}A${n(rx)} ${n(ry)} 0 0 1 ${n(x + rx)} ${n(y)}A${n(rx)} ${n(ry)} 0 0 1 ${n(x - rx)} ${n(y)}Z`;
export const circ = (x: number, y: number, r: number): string => ell(x, y, r, r);
export const box = (x: number, y: number, w: number, h: number, r = 2): string =>
  `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/** A polygon with every corner softened by `r`. Points are x, y, x, y. */
export function soft(r: number, ...pts: number[]): string {
  const count = pts.length / 2;
  const at = (i: number): [number, number] => [pts[((i + count) % count) * 2] ?? 0, pts[((i + count) % count) * 2 + 1] ?? 0];
  let d = '';
  for (let i = 0; i < count; i++) {
    const [x, y] = at(i);
    const towards = ([px, py]: [number, number]): string => {
      const len = Math.hypot(px - x, py - y) || 1;
      const s = Math.min(r, len / 2) / len;
      return `${n(x + (px - x) * s)} ${n(y + (py - y) * s)}`;
    };
    d += `${i ? 'L' : 'M'}${towards(at(i - 1))}Q${n(x)} ${n(y)} ${towards(at(i + 1))}`;
  }
  return `${d}Z`;
}

/** A star or a cog-like burst. `turn` is in degrees, 0 points up. */
export function star(x: number, y: number, outer: number, inner: number, points = 5, r = 1.5, turn = 0): string {
  const pts: number[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((turn - 90) * Math.PI) / 180 + (i * Math.PI) / points;
    const len = i % 2 ? inner : outer;
    pts.push(x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  return soft(r, ...pts);
}

export const ngon = (x: number, y: number, radius: number, sides: number, r = 1, turn = 0): string => {
  const pts: number[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((turn - 90) * Math.PI) / 180 + (i * 2 * Math.PI) / sides;
    pts.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  return soft(r, ...pts);
};

let clips = 0;

interface ToyProps {
  d: string;
  c: Tone;
  /** SVG transform. Passed in, not wrapped around, so the light stays put when the shape turns. */
  t?: string;
  /** Depth of the shaded lip. */
  k?: number;
  /** Overlapping parts cut holes. */
  holes?: boolean;
}
export function Toy({ d, c, t, k = 3, holes = false }: ToyProps): JSX.Element {
  const [id] = useState(() => `ns-toy-${++clips}`);
  const rule = holes ? 'evenodd' : 'nonzero';
  return (
    <g>
      <clipPath id={id}><path d={d} transform={t} clip-rule={rule} /></clipPath>
      <path d={d} transform={t} fill={c[1]} fill-rule={rule} />
      <g clip-path={`url(#${id})`}>
        <g transform={`translate(${-k} ${-k})`}><path d={d} transform={t} fill={c[0]} fill-rule={rule} /></g>
      </g>
    </g>
  );
}

/** Cuts whatever is inside to the shape `d`. */
export function Within({ d, t, children }: { d: string; t?: string; children: ComponentChildren }): JSX.Element {
  const [id] = useState(() => `ns-cut-${++clips}`);
  return <><clipPath id={id}><path d={d} transform={t} clip-rule="evenodd" /></clipPath><g clip-path={`url(#${id})`}>{children}</g></>;
}

/** A flat mark. */
export const Ink = ({ d, f = ink, t }: { d: string; f?: string; t?: string }): JSX.Element => <path d={d} fill={f} transform={t} fill-rule="evenodd" />;

interface LineProps { d: string; c?: string; w?: number; t?: string; butt?: boolean }
export const Line = ({ d, c = ink, w = 2.5, t, butt = false }: LineProps): JSX.Element => (
  <path d={d} stroke={c} stroke-width={w} fill="none" stroke-linecap={butt ? 'butt' : 'round'} stroke-linejoin="round" transform={t} />
);

/** A thick stroke with the same lighting as `Toy`. */
export const Tube = ({ d, c, w = 5, butt = false }: { d: string; c: Tone; w?: number; butt?: boolean }): JSX.Element => (
  <g>
    <Line d={d} c={c[1]} w={w} butt={butt} />
    <g transform={`translate(${n(-w * 0.13)} ${n(-w * 0.13)})`}><Line d={d} c={c[0]} w={w * 0.68} butt={butt} /></g>
  </g>
);

export interface IconProps { size?: number }
export const Frame = ({ size = 48, art }: { size?: number | undefined; art: Art }): JSX.Element => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">{art()}</svg>
);
