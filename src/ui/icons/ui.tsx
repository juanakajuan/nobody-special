import type { JSX } from 'preact';
import { Coin, HEART, Mask, Person } from './motifs';
import { box, circ, cobalt, cream, Ink, leaf, Line, orange, paper, skin, slate, soft, star, steel, teal, Toy, Tube, wood, yellow, type Art } from './draw';

export const UI_ICONS = [
  'mask', 'civilian', 'heart', 'armour', 'clock', 'wages', 'kills', 'level', 'star', 'lock', 'play', 'pause', 'back', 'settings', 'sound',
  'fullscreen', 'trophy', 'book', 'home', 'calendar', 'dice', 'ban', 'skip', 'chest', 'arrow', 'check', 'key', 'gamepad', 'keyboard', 'touch',
  'warning', 'export', 'import',
] as const;
export type UiIconName = (typeof UI_ICONS)[number];

/** Controls take the colour of the text around them. The second tone is the same colour, thinned. */
const Main = ({ d, t }: { d: string; t?: string }): JSX.Element => <path d={d} fill="currentColor" fill-rule="evenodd" transform={t} />;
const Soft = ({ d, t }: { d: string; t?: string }): JSX.Element => <path d={d} fill="currentColor" opacity={0.5} fill-rule="evenodd" transform={t} />;
const Rule = ({ d, w = 6, o = 1 }: { d: string; w?: number; o?: number }): JSX.Element => (
  <path d={d} stroke="currentColor" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" fill="none" opacity={o} />
);
const COG = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4);
const TRAY = 'M7 29V38C7 40.500 8.500 42 11 42H37C39.500 42 41 40.500 41 38V29';

export const UI_ART: Readonly<Record<UiIconName, Art>> = {
  mask: () => <><Line d="M39 18L45 12.500M40 21L46 22" c={orange[1]} w={3.200} /><Mask c={orange} t="translate(-1 2) scale(.94)" /></>,
  civilian: () => (
    <>
      <Person x={24} y={24} s={1.18} c={cobalt} face={skin} /><Ink d={soft(0.8, 18.5, 26, 29.5, 26, 24, 34)} f={paper} /><Ink d={soft(0.5, 22, 28.5, 26, 28.5, 27, 38, 24, 42, 21, 38)} f={orange[0]} />
      <Ink d="M14.500 18C13 8 18 6.500 25 7C32 7 35 11 33.500 18C31 14 24 14 20 13C18 14 16 15.500 14.500 18Z" f={wood[1]} /><Line d="M17.500 19.500H22M26 19.500H30.500M22 19H26" w={1.800} />
    </>
  ),
  heart: () => <><Toy d={HEART} c={orange} /><Line d="M11.500 17C11.500 14 13 12.500 15.500 12.500" c={paper} w={3.200} /></>,
  armour: () => <><Toy d="M24 3L42 9C43 26 38 38 24 45C10 38 5 26 6 9Z" c={steel} /><Ink d="M24 10L35.500 14C36 25 32.500 32.500 24 37.500Z" f={cobalt[1]} /><Ink d="M24 10L12.500 14C12 25 15.500 32.500 24 37.500Z" f={cobalt[0]} /></>,
  clock: () => <><Toy d={circ(24, 24, 20.500)} c={teal} /><Ink d={circ(24, 24, 14.500)} f={paper} /><Line d="M24 24V14.500M24 24L30.500 28" w={3.500} /></>,
  wages: () => (
    <>
      <Toy d={box(3, 9, 37, 25, 3)} c={leaf} t="rotate(-8 22 22)" /><Ink d={circ(18, 21, 6)} f={paper} /><Ink d={circ(7.500, 21.500, 1.800)} f={leaf[1]} /><Coin x={33} y={33} r={11.500} />
    </>
  ),
  kills: () => (
    <>
      <Toy d="M3 46V42C3 36 10 33 24 33C38 33 45 36 45 42V46Z" c={cobalt} k={2.500} />
      <Toy d={box(9, 11, 30, 27, 9)} c={slate} />
      <Line d="M14 22L21 29M21 22L14 29M27 22L34 29M34 22L27 29" c={yellow[0]} w={4} />
      <Toy d="M13 14C13 5 17 2.500 24 2.500C31 2.500 35 5 35 14Z" c={wood} t="rotate(-13 24 14) translate(0 1)" k={2.500} /><Ink d={box(13, 11, 22, 3.500, 0.100)} f={cream[0]} t="rotate(-13 24 14) translate(0 1)" /><Toy d={box(5, 14, 38, 5, 2.500)} c={wood} t="rotate(-13 24 14) translate(0 1)" k={1.600} />
    </>
  ),
  level: () => <><Toy d={soft(2, 24, 3, 44, 22, 34, 22, 34, 31, 14, 31, 14, 22, 4, 22)} c={yellow} /><Toy d={box(14, 34, 20, 5, 1.500)} c={orange} k={1.500} /><Toy d={box(14, 41.500, 20, 4, 1.500)} c={orange} k={1.300} /></>,
  star: () => <Toy d={star(24, 25.500, 22.500, 11.300, 5, 2.500)} c={yellow} />,
  lock: () => <><Tube d="M14 22V15C14 2 34 2 34 15V22" c={steel} w={6.500} /><Toy d={box(7, 20, 34, 25, 5)} c={slate} /><Ink d={circ(24, 30, 4) + soft(0.8, 22.5, 32, 25.5, 32, 26.5, 39, 21.5, 39)} f={yellow[0]} /></>,
  play: () => <Main d={soft(4, 11, 4, 43, 24, 11, 44)} />,
  pause: () => <Main d={box(9, 6, 11, 36, 3) + box(28, 6, 11, 36, 3)} />,
  back: () => <Rule d="M22 9L7 24L22 39M8 24H41" w={7} />,
  settings: () => (
    <>
      <path d={COG.map((a) => `M${24 + Math.cos(a) * 14} ${24 + Math.sin(a) * 14}L${24 + Math.cos(a) * 21.500} ${24 + Math.sin(a) * 21.500}`).join('')} stroke="currentColor" stroke-width={9} />
      <path d={circ(24, 24, 11)} stroke="currentColor" stroke-width={8} />
    </>
  ),
  sound: () => <><Main d={soft(2.5, 3, 17, 11, 17, 24, 6, 24, 42, 11, 31, 3, 31)} /><Rule d="M31 17C34.500 21 34.500 27 31 31" w={5} /><Rule d="M37.500 10C44.500 18 44.500 30 37.500 38" w={5} o={0.5} /></>,
  fullscreen: () => <><Rule d="M7 17V7H17M31 7H41V17M41 31V41H31M17 41H7V31" /><Soft d={box(17, 17, 14, 14, 2.500)} /></>,
  trophy: () => (
    <>
      <Tube d="M12 10H5C5 20 9 23 14 23M36 10H43C43 20 39 23 34 23" c={yellow} w={4.500} /><Tube d="M24 28V38" c={yellow} w={6} butt />
      <Toy d="M10 4H38C39 21 34 32 24 32C14 32 9 21 10 4Z" c={yellow} /><Ink d={star(24, 16, 7.500, 3.500, 5, 0.800)} f={paper} /><Toy d={box(11, 37, 26, 8, 2)} c={wood} k={2.200} />
    </>
  ),
  book: () => (
    <>
      <Toy d={soft(3, 2, 10, 46, 10, 46, 42, 2, 42)} c={teal} /><Toy d="M24 11C18 6 11 6 6 7V36C11 35 18 35 24 39Z" c={cream} k={1.500} /><Toy d="M24 11C30 6 37 6 42 7V36C37 35 30 35 24 39Z" c={cream} k={1.500} />
      <Line d="M11 14C14 13.700 17 14.500 19.500 16M11 21C14 20.700 17 21.500 19.500 23M28.500 16C31 14.500 34 13.700 37 14M28.500 23C31 21.500 34 20.700 37 21" c={cream[1]} w={2.600} /><Line d="M24 11V39" c={wood[0]} w={2} />
    </>
  ),
  home: () => <><Rule d="M5 23L24 6L43 23" w={6.500} /><path d="M24 14L38 26V40C38 41.700 36.700 43 35 43H13C11.300 43 10 41.700 10 40V26ZM19.500 43H28.500V31H19.500Z" fill="currentColor" opacity={0.5} fill-rule="evenodd" /></>,
  calendar: () => (
    <><Toy d={box(5, 7, 38, 38, 4)} c={cream} /><Toy d="M5 11C5 8.500 6.500 7 9 7H39C41.500 7 43 8.500 43 11V19H5Z" c={teal} k={2} /><Line d="M15 3V11M33 3V11" c={slate[0]} w={4.500} /><Toy d={star(24, 31.500, 10.500, 5, 5, 1.200)} c={orange} k={1.800} /></>
  ),
  dice: () => (
    <>
      <Toy d={box(7, 7, 34, 34, 8)} c={orange} t="rotate(12 24 24)" k={3.500} /><Ink d={[[15.500, 15.500], [32.500, 15.500], [24, 24], [15.500, 32.500], [32.500, 32.500]].map(([x = 0, y = 0]) => circ(x, y, 3.500)).join('')} f={paper} t="rotate(12 24 24)" />
    </>
  ),
  ban: () => <><Rule d={circ(24, 24, 17.500)} w={6.500} /><Rule d="M12 12L36 36" w={6.500} /></>,
  skip: () => <><Main d={soft(3, 5, 7, 24, 24, 5, 41)} /><Main d={soft(3, 20, 7, 38, 24, 20, 41)} /><Main d={box(37, 7, 7, 34, 2.500)} /></>,
  chest: () => (
    <>
      <Toy d="M4 21C4 10 9 6 16 6H32C39 6 44 10 44 21Z" c={wood} /><Toy d={box(4, 20, 40, 24, 3)} c={wood} /><Ink d="M4 20H44V23.500H4Z" f={wood[1]} />
      <Ink d={box(10, 7, 5, 37, 0.100) + box(33, 7, 5, 37, 0.100)} f={yellow[1]} /><Toy d={box(18.500, 17, 11, 13, 2.500)} c={yellow} k={2} /><Ink d={circ(24, 23, 2.200)} />
    </>
  ),
  arrow: () => <Rule d="M26 9L41 24L26 39M40 24H7" w={7} />,
  check: () => <Rule d="M7 26L18.500 37L41 11" w={8} />,
  key: () => <><Toy d={circ(14, 16, 12)} c={yellow} /><Toy d={soft(1.5, 19, 24, 24, 19, 45, 40, 45, 45, 38, 45, 38, 40, 33, 40, 33, 36, 30, 35)} c={yellow} k={2} /><Ink d={circ(11.500, 13.500, 4)} /></>,
  gamepad: () => (
    <>
      <Toy d="M14 11H34C41 11 43 16 45.500 28C47.500 38 41 42 36 36L33 32H15L12 36C7 42 0.500 38 2.500 28C5 16 7 11 14 11Z" c={slate} /><Line d="M10 21.500H18M14 17.500V25.500" c={paper} w={3.600} /><Ink d={circ(31.500, 23.500, 2.700)} f={yellow[0]} /><Ink d={circ(36.500, 18.500, 2.700)} f={orange[0]} />
    </>
  ),
  keyboard: () => (
    <>
      <Toy d={box(1.500, 10, 45, 29, 4)} c={slate} /><Ink d={[0, 1, 2, 3, 4].map((i) => box(6 + i * 7.500, 15, 5, 5, 1.200)).join('') + [0, 1, 2, 3].map((i) => box(9.500 + i * 7.500, 22.200, 5, 5, 1.200)).join('')} f={paper} /><Ink d={box(12, 29.500, 23, 5, 1.200)} f={yellow[0]} />
    </>
  ),
  touch: () => (
    <>
      <Line d="M10 17C8 8 16 3 22 4C29 4.500 33 10 31 17" c={teal[0]} w={3.500} />
      <Toy d="M17 14C17 9 24 9 24 14V24L36 27C40 28 41 30 40.500 34L39 45H19C16 40 12 36 9 32C7 28 12 26 14.500 28.500L17 31Z" c={skin} /><Line d="M27.500 26V31M33 27.500V32" c={skin[1]} w={2.200} /><Ink d={box(18.800, 12, 3.500, 5, 1.700)} f={paper} />
    </>
  ),
  warning: () => <><Toy d={soft(5, 24, 2, 47, 44, 1, 44)} c={yellow} /><Line d="M24 17V28M24 35.500V35.600" w={5.500} /></>,
  export: () => <><Rule d={TRAY} o={0.5} /><Rule d="M24 31V8M14.500 16.500L24 7L33.500 16.500" /></>,
  import: () => <><Rule d={TRAY} o={0.5} /><Rule d="M24 7V30M14.500 21.500L24 31L33.500 21.500" /></>,
};
