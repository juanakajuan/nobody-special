import type { JSX } from 'preact';
import { box, circ, cream, ell, Ink, Line, paper, slate, soft, steel, Toy, yellow, type Tone } from './draw';

/** Shapes that turn up in more than one icon, so a car or a mask is always the same car or mask. */

export const HEART = 'M24 42C12 34 5 27 5 17C5 10.500 10 6.500 15 6.500C19 6.500 22 8.500 24 12C26 8.500 29 6.500 33 6.500C38 6.500 43 10.500 43 17C43 27 36 34 24 42Z';
export const FLAME = 'M25 4C27 13 38 18 38 30C38 39 32 44 24 44C16 44 10 39 10 30C10 24 14 21 15 14C19 17 20 20 20 23C24 18 26 12 25 4Z';
export const BOLT = soft(1.5, 27, 3, 10, 27, 21, 27, 17, 45, 38, 19, 27, 19, 33, 3);
export const MASK = 'M3.500 15C10 11.500 18 13 24 17C30 13 38 11.500 44.500 15C46 26 40 35.500 31.500 35C27 34.700 27 29.500 24 29.500C21 29.500 21 34.700 16.500 35C8 35.500 2 26 3.500 15Z';
export const MASK_EYES = 'M9.500 21.500C13 19 19 20 20.500 25C17 28.500 10.500 27.500 9.500 21.500ZM38.500 21.500C35 19 29 20 27.500 25C31 28.500 37.500 27.500 38.500 21.500Z';

export const Mask = ({ c, t, eyes = paper, k }: { c: Tone; t?: string; eyes?: string; k?: number }): JSX.Element => (
  <><Toy d={MASK} c={c} {...(t ? { t } : {})} {...(k ? { k } : {})} /><Ink d={MASK_EYES} f={eyes} {...(t ? { t } : {})} /></>
);

/** Head and shoulders, about 22 wide and 27 tall, centred on x with the chin near y. */
export const Person = ({ x, y, s = 1, c, face, mask, hair }: { x: number; y: number; s?: number; c: Tone; face: Tone; mask?: string; hair?: string }): JSX.Element => {
  const t = `translate(${x} ${y}) scale(${s})`;
  return (
    <>
      <Toy d="M-12 17V11C-12 4.500 -7 1.500 0 1.500C7 1.500 12 4.500 12 11V17C12 18 11.500 18.500 10.500 18.500H-10.500C-11.500 18.500 -12 18 -12 17Z" c={c} t={t} k={2.5 * s} />
      <Toy d={circ(0, -5, 8)} c={face} t={t} k={2.5 * s} />
      {hair ? <Ink d="M-8.300 -4.500C-10 -16 10 -16 8.300 -4.500C6.500 -9.500 1 -8.500 -2 -10C-4 -8.500 -7 -8.500 -8.300 -4.500Z" f={hair} t={t} /> : null}
      {mask ? <><Ink d={box(-8, -8.500, 16, 5.500, 2.5)} f={mask} t={t} /><Ink d={ell(-3, -5.700, 1.700, 1.300) + ell(3.500, -5.700, 1.700, 1.300)} f={paper} t={t} /></> : null}
    </>
  );
};

/** Side view, nose to the right, centred on 0, 0 and 36 wide. */
export const Car = ({ c, t, lamp = yellow[0] }: { c: Tone; t: string; lamp?: string }): JSX.Element => (
  <>
    <Toy d="M-18 3C-18 -1 -15 -2.500 -11 -2.500L-7 -9.500C-6.300 -10.700 -5 -11.500 -3.500 -11.500H4.500C6 -11.500 7.300 -10.700 8 -9.500L12 -2.500C16 -2 18 0 18 4V7C18 8.500 17 9.500 15.500 9.500H-15.500C-17 9.500 -18 8.500 -18 7Z" c={c} t={t} />
    <Ink d={soft(1, -4, -8.5, -0.5, -8.5, -0.5, -2.5, -7.5, -2.5) + soft(1, 2, -8.5, 5, -8.5, 8.5, -2.5, 2, -2.5)} f={paper} t={t} />
    <Ink d={circ(15.500, 2.500, 1.900)} f={lamp} t={t} />
    <Ink d={circ(-9.500, 9, 5) + circ(10, 9, 5)} t={t} />
    <Ink d={circ(-9.500, 9, 2.200) + circ(10, 9, 2.200)} f={cream[0]} t={t} />
  </>
);

export const Coin = ({ x, y, r = 9, c = yellow }: { x: number; y: number; r?: number; c?: Tone }): JSX.Element => (
  <><Toy d={circ(x, y, r)} c={c} k={r * 0.25} /><Ink d={box(x - r * 0.18, y - r * 0.5, r * 0.36, r, r * 0.16)} f={c[1]} /></>
);

/** A banknote, centred on 0, 0. */
export const Note = ({ t, c }: { t: string; c: Tone }): JSX.Element => (
  <><Toy d={box(-13, -7.500, 26, 15, 2)} c={c} t={t} k={2} /><Ink d={circ(0, 0, 3.800)} f={paper} t={t} /></>
);

export const Steam = ({ x, y, c = steel[0], h = 9 }: { x: number; y: number; c?: string; h?: number }): JSX.Element => (
  <Line d={`M${x} ${y}c-3 -${h * 0.3} 3 -${h * 0.6} 0 -${h}`} c={c} w={2.5} />
);

export const Umbrella = ({ t, a, b }: { t: string; a: Tone; b: Tone }): JSX.Element => (
  <>
    <Line d="M0 -22V15C0 21 8 21 8 15" c={slate[0]} w={3} t={t} />
    <Toy d="M-20 0C-20 -12 -11 -20 0 -20C11 -20 20 -12 20 0C17 -3.500 12.500 -3.500 10 0C7.500 -3.500 2.500 -3.500 0 0C-2.500 -3.500 -7.500 -3.500 -10 0C-12.500 -3.500 -17 -3.500 -20 0Z" c={a} t={t} />
    <Toy d="M-10 0C-10 -10 -5 -18 0 -20C5 -18 10 -10 10 0C7.500 -3.500 2.500 -3.500 0 0C-2.500 -3.500 -7.500 -3.500 -10 0Z" c={b} t={t} k={2} />
  </>
);
