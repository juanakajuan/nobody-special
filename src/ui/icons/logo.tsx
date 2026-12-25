import type { JSX } from 'preact';
import { box, ink, Ink, Line, orange, soft, teal, Toy, type Tone } from './draw';

/**
 * The wordmark. NOBODY is wearing a mask: the two Os are its eyes and the B is its nose.
 * SPECIAL is punched on office label tape and stuck on by hand, slightly crooked.
 */
const LETTER: Tone = ['#fbf1dc', '#cdb48c'];
const EYE = 'M12 27C17 20 40 21 46 34C42 47 17 47 12 27Z';
const O = box(0, -1, 58, 66, 27);
const N = soft(3, 0, 0, 18, 0, 33, 31, 33, 0, 50, 0, 50, 64, 32, 64, 17, 33, 17, 64, 0, 64);
const B = `M3 0H27C39 0 45 7 45 16C45 22.500 42.500 27.500 38 30C44.500 32.500 48 38.500 48 46C48 57 41 64 29 64H3C1 64 0 63 0 61V3C0 1 1 0 3 0Z${box(17, 13, 12, 11.5, 4)}${box(17, 38, 14, 12.5, 4)}`;
const D = 'M3 0H22C42 0 52 12 52 32C52 52 42 64 22 64H3C1 64 0 63 0 61V3C0 1 1 0 3 0ZM17 15V49H21C31 49 35 43 35 32C35 21 31 15 21 15Z';
const Y = soft(3, 0, 0, 19, 0, 27, 21, 35, 0, 54, 0, 36, 41, 36, 64, 18, 64, 18, 41);
const MASK_WORD = 'M43 -9C62 -13 108 -11 141 7C174 -11 220 -13 239 -9C246 30 228 79 192 79C169 79 162 71 141 71C120 71 113 79 90 79C54 79 36 30 43 -9Z';
const TAPE: readonly (readonly [string, number])[] = [
  ['M12 4C10.500 -0.500 1 -0.500 1 5C1 11.500 12.500 8 12.500 14.800C12.500 21 2 21 0.500 16', 13],
  ['M1 20V0H7C15 0 15 11.500 7 11.500H1', 13], ['M12 0H1V20H12M1 10H10', 12], ['M14 4C11.500 -2 1 -2 1 10C1 22 11.500 22 14 16', 14],
  ['M1 0V20', 2], ['M0 20L7.500 0L15 20M3 13.500H12', 15], ['M1 0V20H11', 11],
];

export function Logo({ width = 360 }: { width?: number }): JSX.Element {
  let x = 0;
  const tape = TAPE.map(([d, w]) => { const at = x; x += w + 13.500; return { d, at }; });
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={(width * 136) / 344} viewBox="0 0 344 136" fill="none" role="img" aria-label="Nobody Special">
      <g transform="translate(2 13)">
        <Toy d={MASK_WORD} c={orange} k={5} />
        <Ink d={EYE} f={ink} t="translate(55 0)" /><Ink d={EYE} f={ink} t="translate(229 0) scale(-1 1)" />
        <Toy d={N} c={LETTER} k={3.500} />
        <Toy d={O + EYE} c={LETTER} t="translate(55 0)" k={3.500} holes />
        <Toy d={B} c={LETTER} t="translate(118 0)" k={3.500} holes />
        <Toy d={O + EYE} c={LETTER} t="translate(229 0) scale(-1 1)" k={3.500} holes />
        <Toy d={D} c={LETTER} t="translate(234 0)" k={3.500} holes />
        <Toy d={Y} c={LETTER} t="translate(286 0)" k={3.500} />
      </g>
      <Toy d={soft(1, 90, 95, 338, 82, 335, 90, 339, 97, 336, 104, 340, 118, 92, 131, 95, 123, 90, 116, 94, 107)} c={teal} k={3} />
      <g transform="translate(114 99.500) rotate(-3) scale(1.2)">{tape.map(({ d, at }) => <Line key={at} d={d} c="#fbf1dc" w={5} t={`translate(${at} 0)`} />)}</g>
    </svg>
  );
}
