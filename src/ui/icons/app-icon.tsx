import type { JSX } from 'preact';
import { MASK, MASK_EYES } from './motifs';
import { box, Ink, ink, Line, orange, paper, steel, teal, Toy } from './draw';

/** A name badge with a mask where the name should be. `bleed` fills the square for launchers that crop to their own shape. */
export const AppIcon = ({ size = 512, bleed = false }: { size?: number; bleed?: boolean }): JSX.Element => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 48 48" fill="none">
    <path d={bleed ? 'M0 0H48V48H0Z' : box(0, 0, 48, 48, 10.500)} fill="#1c1a33" />
    <g transform={bleed ? 'translate(24 24) scale(.7) translate(-24 -23.500)' : 'translate(24 24) scale(.94) translate(-24 -23.500)'}>
      <Toy d={box(3.500, 9, 41, 35, 5)} c={teal} t="rotate(-6 24 24)" k={2.500} />
      <Ink d={box(3.500, 18, 41, 21, 0.100)} f={paper} t="rotate(-6 24 24)" />
      <Line d="M13 13.700H35" c={paper} w={3} t="rotate(-6 24 24)" />
      <Toy d={box(18, 3, 12, 8, 2)} c={steel} t="rotate(-6 24 24)" k={1.500} />
      <Toy d={MASK} c={orange} t="rotate(-6 24 24) translate(2.900 7) scale(.88)" k={2.500} />
      <Ink d={MASK_EYES} f={ink} t="rotate(-6 24 24) translate(2.900 7) scale(.88)" />
    </g>
  </svg>
);
