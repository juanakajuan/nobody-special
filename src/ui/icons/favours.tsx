import type { FavourId } from '../../sim/data/favours';
import { Car, Coin, Note, Steam } from './motifs';
import {
  box, circ, cobalt, copper, cream, ell, ice, Ink, leaf, Line, orange, paper, skin, slate, soft, star, steel, teal, Toy, Tube, Within, wood, yellow,
  type Art, type Tone,
} from './draw';

const ClockFace = ({ x, y, r, c, hands }: { x: number; y: number; r: number; c: Tone; hands: string }) => (
  <><Toy d={circ(x, y, r)} c={c} k={r * 0.2} /><Ink d={circ(x, y, r * 0.72)} f={paper} /><Line d={hands} w={2.600} t={`translate(${x} ${y})`} /></>
);
const Cup = ({ x, y, c }: { x: number; y: number; c: Tone }) => (
  <>
    <Tube d={`M${x + 8} ${y + 3}C${x + 14} ${y + 2} ${x + 13} ${y + 9} ${x + 7} ${y + 8}`} c={c} w={3} />
    <Toy d={`M${x - 9} ${y}H${x + 9}C${x + 9} ${y + 8} ${x + 6} ${y + 12} ${x + 3} ${y + 12}H${x - 3}C${x - 6} ${y + 12} ${x - 9} ${y + 8} ${x - 9} ${y}Z`} c={c} k={2} />
    <Ink d={ell(x, y + 0.300, 9, 2.400)} f={wood[1]} />
  </>
);
const Domino = ({ x, y, a, pips }: { x: number; y: number; a: number; pips: readonly (readonly [number, number])[] }) => {
  const t = `translate(${x} ${y}) rotate(${a})`;
  return (
    <>
      <Toy d={box(-7, -28, 14, 28, 2.500)} c={cream} t={t} k={2.500} /><Line d="M-5 -14H5" c={cream[1]} w={2} t={t} />
      <Ink d={pips.map(([px, py]) => circ(px, py, 1.700)).join('')} t={t} />
    </>
  );
};
const Hand = ({ x, h, c, sleeve }: { x: number; h: number; c: Tone; sleeve: Tone }) => (
  <><Tube d={`M${x} 47V${h + 12}`} c={sleeve} w={8} butt /><Tube d={`M${x + 3} ${h + 8}L${x + 5.5} ${h + 3.500}`} c={c} w={3} /><Toy d={box(x - 4, h, 7.500, 11, 3)} c={c} k={1.500} /><Line d={`M${x - 0.3} ${h + 1}V${h + 4}`} c={c[1]} w={1.300} /></>
);

export const FAVOUR_ART: Readonly<Record<FavourId, Art>> = {
  nightowl: () => (
    <>
      <Tube d="M3 41H45" c={wood} w={5} />
      <Toy d="M9 5C13 9 18 9 24 9C30 9 35 9 39 5C41 10 41 17 41 24C41 35 34 41 24 41C14 41 7 35 7 24C7 17 7 10 9 5Z" c={wood} />
      <Ink d="M24 24C31 24 34 28 34 33C34 38 29 41 24 41C19 41 14 38 14 33C14 28 17 24 24 24Z" f={cream[0]} />
      <Toy d={circ(15.500, 19, 8)} c={yellow} k={1.500} /><Toy d={circ(32.500, 19, 8)} c={yellow} k={1.500} /><Ink d={circ(16, 19, 4) + circ(32, 19, 4)} /><Ink d={circ(14.700, 17.500, 1.400) + circ(30.700, 17.500, 1.400)} f={paper} />
      <Ink d={soft(1, 20.5, 23, 27.5, 23, 24, 30)} f={orange[0]} /><Line d="M19 32L21 34L23 32M25 36L27 38L29 36" c={wood[0]} w={1.800} /><Line d="M17 41V43M21 41V43M27 41V43M31 41V43" c={orange[0]} w={2.800} />
    </>
  ),
  badge: () => (
    <>
      <Toy d={box(5, 3, 38, 42, 5)} c={wood} />
      <Toy d="M24 7L36 11C37 23 34 33 24 40C14 33 11 23 12 11Z" c={yellow} /><Ink d={star(24, 22, 9, 4.200, 5, 0.800)} f={yellow[1]} /><Ink d={circ(24, 22.500, 2.400)} f={paper} />
    </>
  ),
  encore: () => (
    <>
      <g transform="rotate(-18 24 24)">
        <Line d="M13 24V33C13 36 15 37 18 37H26C29 37 31 36 31 33V24" c={yellow[1]} w={4} />
        <Tube d="M3 24H34" c={yellow} w={5} />
        <Toy d="M30 21.500C37 21 40 17 43 12C45 11.500 46 13 46 24C46 35 45 36.500 43 36C40 31 37 27 30 26.500Z" c={yellow} />
        <Tube d="M17 28V17M22 28V17M27 28V17" c={steel} w={3.500} />
      </g>
      <Line d="M6 14V6L13 4V11" c={teal[0]} w={2.500} /><Ink d={circ(4.500, 14, 2.500) + circ(11.500, 11.500, 2.500)} f={teal[0]} />
    </>
  ),
  doubleshift: () => (
    <><ClockFace x={31} y={16} r={14} c={teal} hands="M0 0V-6M0 0H4.500" /><ClockFace x={16.500} y={30} r={15} c={orange} hands="M0 0V-7M0 0L-5 3" /></>
  ),
  whisper: () => (
    <>
      <Line d="M12 16C16 34 30 30 37 33" c={yellow[0]} w={2.800} />
      <Toy d={soft(2, 2, 7, 18, 2, 22, 16, 7, 21)} c={steel} /><Ink d={ell(10, 4.500, 8.500, 2.600)} t="rotate(-17 10 4.500)" f={slate[1]} />
      <Line d="M4.500 13L19.500 8.500" c={orange[0]} w={4.500} butt />
      <Toy d={soft(2, 27, 29, 42, 25, 46, 40, 31, 45)} c={steel} /><Line d="M29 36.500L44 32.500" c={teal[0]} w={4.500} butt />
      <Line d="M27 9C30 11 30 15 28.500 18M33 5C38 9.500 38 16 35 21" c={teal[0]} w={3} />
    </>
  ),
  aftershock: () => (
    <>
      <Tube d="M24 26V7" c={steel} w={5} butt /><Toy d={box(9, 3, 30, 8, 3.500)} c={slate} k={2} />
      <Toy d={box(8, 21, 32, 23, 3)} c={orange} /><Ink d={box(8, 26, 32, 2.500, 0.100)} f={orange[1]} />
      <Ink d={soft(0.8, 25.5, 30, 18.5, 37, 23.5, 37, 21.5, 43, 29.5, 35.5, 24.5, 35.5)} f={yellow[0]} />
      <Line d="M8 40C4 40 3 42 2 45M40 40C44 40 45 42 46 45" c={yellow[0]} w={2.800} />
    </>
  ),
  gossip: () => (
    <>
      <g transform="translate(-2 12) scale(.86)">
      <Tube d="M15 26L18 37" c={slate} w={8} />
      <Toy d="M4 18C4 10 10 6 17 6L31 9V26L17 30C10 30 4 26 4 18Z" c={teal} /><Toy d={circ(14, 18, 5.500)} c={cream} k={1.500} /><Toy d={box(29, 8, 5, 19, 1.500)} c={yellow} k={1.500} />
      </g>
      <Toy d="M20 2H42C45 2 47 4 47 7V13C47 16 45 18 42 18H37L30 23V18H20C17 18 15 16 15 13V7C15 4 17 2 20 2Z" c={orange} k={2.500} /><Ink d={circ(23.500, 10, 2.200) + circ(31, 10, 2.200) + circ(38.500, 10, 2.200)} f={paper} />
      <Toy d="M36 27H43C45.500 27 47 28.500 47 31V34C47 36.500 45.500 38 43 38H42L37 42V38H36C33.500 38 32 36.500 32 34V31C32 28.500 33.500 27 36 27Z" c={cobalt} k={1.800} />
    </>
  ),
  pickpocket: () => (
    <>
      <Note t="translate(24 23) rotate(82)" c={leaf} />
      <Toy d={soft(3, 5, 24, 43, 24, 41, 40, 24, 47, 7, 40)} c={cobalt} /><Line d="M9 28.500H39M11 38.500L24 43.500L37 38.500" c={yellow[0]} w={1.800} />
      <Tube d="M43.500 5L37 9" c={slate} w={9} butt /><Tube d="M36 8L27 14" c={skin} w={6} /><Tube d="M34 14L30 19" c={skin} w={5} /><Toy d={circ(36, 11, 5.500)} c={skin} k={1.800} />
    </>
  ),
  crowdsurf: () => (
    <>
      <Tube d="M35 21L43 12M34 23L45 24" c={orange} w={5} /><Tube d="M14 22L4 18M14 23L3 26" c={slate} w={5.500} />
      <Toy d={box(12, 16, 24, 11, 5)} c={orange} /><Toy d={circ(28, 11, 6)} c={skin} k={2} /><Line d="M25.500 12.500C26.500 14 29 14 30 12.500" w={1.800} />
      <Hand x={7} h={30} c={skin} sleeve={teal} /><Hand x={18} h={28} c={copper} sleeve={slate} /><Hand x={29} h={29} c={skin} sleeve={yellow} /><Hand x={40} h={28} c={wood} sleeve={teal} />
    </>
  ),
  coldopen: () => (
    <>
      <Toy d={soft(2, 13, 24, 36, 24, 25, 47)} c={copper} /><Line d="M17 29L28 40M22 26L31 34M32 27L22 38M27 26L19 33" c={copper[1]} w={1.700} />
      <Toy d="M11 24C7 24 7 18 11 17C11 12 15 11 17 11C18 5 24 6 27 1.500C31 5 32 8 31.500 11C36 11 38 14 37.500 17C42 18 42 24 38 24C36 27 32 27 30 24.500C28 28 21 28 19 24.500C17 27 13 27 11 24Z" c={ice} />
      <Toy d={box(33, 2, 5, 15, 1.500)} c={wood} t="rotate(24 35 9)" k={1.500} /><Line d="M15 17.500C17 19 21 19.500 24 18.500" c={paper} w={2.500} />
    </>
  ),
  insurance: () => (
    <>
      <Toy d={box(5, 2, 31, 42, 3)} c={cream} /><Line d="M11 10H29M11 16H25M11 22H19" c={cream[1]} w={2.800} />
      <Toy d="M32 18L45 22C46 33 42 41 32 46C22 41 18 33 19 22Z" c={teal} /><Line d="M26 31.500L31 36.500L39 27" c={paper} w={4} />
    </>
  ),
  hazardpay: () => (
    <>
      <Note t="translate(19 13) rotate(-14)" c={leaf} /><Note t="translate(30 13) rotate(9)" c={teal} />
      <Toy d={box(3, 17, 42, 27, 3)} c={yellow} />
      <Within d={box(3, 17, 42, 6.500, 0.100)}><Line d="M6 15L0 25M15.500 15L9.500 25M25 15L19 25M34.500 15L28.500 25M44 15L38 25" w={4.500} butt /></Within><Ink d={box(3, 23, 42, 2, 0.100)} f={yellow[1]} />
      <Toy d={circ(24, 34, 6.500)} c={orange} k={1.800} /><Line d="M24 31V34M24 37V37.100" c={paper} w={2.500} />
    </>
  ),
  espresso: () => <><Steam x={18} y={10} h={8} /><Steam x={26} y={10} h={8} /><Cup x={22} y={33} c={teal} /><Cup x={22} y={22.500} c={yellow} /><Cup x={22} y={12} c={orange} /></>,
  glasscannon: () => (
    <>
      <Toy d={box(12, 35, 23, 11, 3)} c={cream} k={2.500} />
      <Toy d="M11 36C10 31 6 28 6 19C6 8 14 3 25 3C35 3 42 9 42 18C42 27 37 30 36 36Z" c={ice} /><Toy d="M7 24C2 18 6 12 11 15C16 18 21 20 25 21C28 25 24 29 19 28Z" c={ice} k={2} />
      <Line d="M31 5L28 12L34 17L29 23L33 29M34 17L41 19M28 12L22 13" c={cobalt[1]} w={2.200} /><Line d="M13 12C15 9 18 8 21 7.500" c={paper} w={3} />
    </>
  ),
  potluck: () => (
    <>
      <Steam x={15} y={11} /><Steam x={33} y={11} /><Tube d="M8 27H3V32M40 27H45V32" c={slate} w={4} />
      <Toy d="M6 23H42V36C42 41 39 44 34 44H14C9 44 6 41 6 36Z" c={orange} /><Toy d="M7 23C7 16 15 13 24 13C33 13 41 16 41 23Z" c={yellow} k={2.500} /><Toy d={circ(24, 11, 4)} c={slate} k={1.300} />
      <Line d="M12 33C15 30 18 36 21 33C24 30 27 36 30 33C33 30 35 34 36 33" c={yellow[0]} w={2.600} />
    </>
  ),
  domino: () => (
    <>
      <g transform="translate(0.500 5) scale(.87)">
      <Domino x={33} y={43} a={38} pips={[[-3, -24], [3, -18], [0, -7]]} /><Domino x={21} y={43} a={20} pips={[[-3, -24], [3, -18], [-3, -10], [3, -4]]} />
      <Domino x={9.500} y={43} a={0} pips={[[-3, -24], [0, -21], [3, -18], [-3, -10], [3, -10], [-3, -4], [3, -4]]} /><Line d="M3 45H50" c={teal[0]} w={3.300} />
      </g>
    </>
  ),
  bodyguard: () => (
    <>
      <Toy d="M2 46V34C2 26 9 22 24 22C39 22 46 26 46 34V46Z" c={slate} /><Ink d={soft(1, 17, 22, 31, 22, 24, 36)} f={paper} /><Ink d={soft(0.6, 22, 24, 26, 24, 27.5, 34, 24, 38, 20.500, 34)} f={orange[0]} />
      <Toy d={box(12, 4, 24, 23, 9)} c={copper} /><Ink d="M12 13C11 5 17 2 24 2C31 2 37 5 36 13C33 9 15 9 12 13Z" />
      <Ink d={box(12.500, 12.500, 10, 6.500, 2.500) + box(25.500, 12.500, 10, 6.500, 2.500) + box(20, 13.500, 8, 2.500, 0.500)} /><Line d="M21 23H27.500" w={2.200} /><Ink d={circ(11.500, 21, 2.400)} f={yellow[0]} />
      <Line d="M37 17C40 20 38 24 40 28" c={yellow[0]} w={2.200} />
    </>
  ),
  compost: () => (
    <>
      <Tube d="M24 24V12" c={leaf} w={4} /><Toy d="M24 15C15 16 10 11 10 3C19 3 24 7 24 15Z" c={leaf} k={2} /><Toy d="M24 11C32 12 37 8 38 1C30 0 24 4 24 11Z" c={leaf} k={2} />
      <Toy d="M5 27C8 20 15 23 18 20C22 17 28 18 31 21C36 20 41 22 43 27Z" c={wood} k={2} /><Line d="M31 20C36 15 41 17 41 21" c={yellow[0]} w={3.500} /><Ink d={circ(14, 23.500, 2)} f={orange[0]} />
      <Toy d={soft(2.5, 4, 26, 44, 26, 40, 46, 8, 46)} c={teal} /><Line d="M10 33H37M11 39.500H36" c={teal[1]} w={2.800} />
    </>
  ),
  spotlight: () => (
    <>
      <Ink d={soft(2.5, 21, 24, 31, 14, 45.5, 31, 29, 46)} f={yellow[0]} />
      <Tube d="M4 3V11C4 14 6 15 9 15" c={steel} w={4} /><Toy d={box(7, 5, 21, 19, 5)} c={slate} t="rotate(45 17 15)" /><Toy d={soft(1, 17, 27, 32, 12, 35.5, 14.5, 19.5, 30.5)} c={orange} k={1.500} />
      <Line d="M11 13L16 8" c={steel[0]} w={2.500} />
    </>
  ),
  overtime: () => (
    <>
      <Toy d={box(16, 1, 18, 25, 2)} c={cream} k={2} /><Line d="M20 6H30M20 11H30" c={cream[1]} w={2.300} /><Ink d={circ(29, 15.500, 1.800)} f={orange[0]} />
      <Toy d={box(5, 18, 38, 28, 4)} c={slate} /><Ink d={box(13, 20.500, 24, 3, 1.400)} /><Toy d={box(10, 27, 28, 13, 2)} c={leaf} k={1.500} />
      <Line d="M17.500 30.300H13.700V36.700H17.500V33.500H14M21.300 32V32.100M21.300 35.500V35.600M25 30.300H28.500V36.700H25ZM32 30.300H35.200V36.700H32Z" w={2} />
    </>
  ),
  lostfound: () => (
    <>
      <Tube d="M35 27V10C35 4 27 4 27 10" c={orange} w={4} /><Toy d={circ(16, 17, 9)} c={copper} k={2.500} /><Toy d={circ(8.500, 10, 4) + circ(23, 10, 4)} c={copper} k={1.500} /><Ink d={circ(13, 16, 1.500) + circ(19, 16, 1.500) + ell(16, 19.500, 2.200, 1.600)} />
      <Toy d={soft(1.5, 1, 24, 8, 19, 13, 27, 6, 32)} c={wood} k={1.500} /><Toy d={soft(1.5, 47, 24, 40, 19, 35, 27, 42, 32)} c={wood} k={1.500} />
      <Toy d={box(5, 25, 38, 21, 2)} c={copper} /><Line d="M21 31.500C21 28 28 28.500 27.500 32C27 34.500 24 34 24 37M24 41V41.100" c={paper} w={3} />
    </>
  ),
  carpool: () => (
    <>
      <Toy d={box(18, 4, 14, 8, 2)} c={orange} k={1.500} /><Line d="M22 8H28" c={paper} w={2.200} /><Car c={yellow} t="translate(24 25) scale(1.2)" lamp={paper} />
      <Ink d={[0, 1, 2, 3, 4, 5].map((i) => box(8 + i * 5.400, i % 2 ? 28.300 : 25.600, 2.700, 2.700, 0.100)).join('')} /><Line d="M2 44H14M20 44H40" c={slate[0]} w={3} />
    </>
  ),
  secondwind: () => (
    <>
      <Tube d="M24 3V15L18 21M24 15L30 21" c={copper} w={5} />
      <Toy d="M20 16C14 11 4 25 4 37C4 44 9 45 14 42C18 40 21 39 21 33Z" c={orange} /><Toy d="M28 16C34 11 44 25 44 37C44 44 39 45 34 42C30 40 27 39 27 33Z" c={orange} />
      <Line d="M9 33C10 28 16 28 16 32C16 35 12.500 35 12.500 32.500M39 33C38 28 32 28 32 32C32 35 35.500 35 35.500 32.500" c={ice[0]} w={2.600} />
    </>
  ),
  pettycash: () => (
    <>
      <Toy d={soft(2, 7, 6, 41, 6, 45, 25, 3, 25)} c={slate} /><Ink d={soft(1.5, 10, 10, 38, 10, 40.5, 24, 7.5, 24)} />
      <Coin x={14} y={21} r={6} /><Coin x={33} y={20} r={6.500} /><Coin x={23} y={17} r={7} c={copper} />
      <Toy d={box(3, 24, 42, 20, 3)} c={teal} /><Toy d={circ(24, 33, 4.500)} c={yellow} k={1.500} /><Ink d={box(23, 31.500, 2, 4.500, 0.800)} />
    </>
  ),
  understudy: () => (
    <>
      <Toy d="M23 5C30 9 38 9 45 4C48 18 46 31 36 35C27 33 21 19 23 5Z" c={cobalt} /><Line d="M31 16L35 14.500M39 13L43 13.500M33 28C34 24 39 23 41 26" w={2.600} />
      <Toy d="M3 11C10 15 20 15 28 11C31 26 27 40 15.500 45C4 40 0 26 3 11Z" c={yellow} />
      <Ink d="M8 23C9 19 13 19 14 23C12 22 10 22 8 23ZM17.500 23C18.500 19 22.500 19 23.500 23C21.500 22 19.500 22 17.500 23ZM8 29C12 31 19 31 23.500 29C22.500 36 19 38.500 15.700 38.500C12 38.500 9 36 8 29Z" />
    </>
  ),
  nosleep: () => (
    <>
      <Ink d="M4 27C10 42 38 42 44 27C38 47 10 47 4 27Z" f={slate[0]} />
      <Toy d="M3 24C9 9 39 9 45 24C39 39 9 39 3 24Z" c={cream} k={2.500} /><Toy d={circ(24, 24, 9)} c={teal} k={2} /><Ink d={circ(24, 24, 4.500)} /><Ink d={circ(21, 20.500, 2)} f={paper} />
      <Line d="M7 23L12 25M9 29L14 27.500M41 23L36 25" c={orange[0]} w={1.800} />
      <Tube d="M13 38V9M35 38V9" c={wood} w={3.600} /><Toy d={circ(13, 7.500, 4) + circ(35, 7.500, 4)} c={orange} k={1.200} />
    </>
  ),
  openmic: () => (
    <>
      <Tube d="M24 33V44M14 44.500H34" c={slate} w={4} /><Tube d="M9 18V22C9 38 39 38 39 22V18" c={slate} w={4} />
      <Toy d={box(13, 2, 22, 29, 10.5)} c={steel} /><Line d="M14.500 9.500H24M14 14.500H24M24 9.500H33.500M24 14.500H34" c={steel[1]} w={2.300} butt /><Ink d={box(13, 18, 22, 4, 0.100)} f={orange[0]} /><Line d="M24 4V18" c={steel[1]} w={2.300} butt />
    </>
  ),
  neighbourhood: () => (
    <>
      <Toy d={box(4, 2, 40, 40, 3)} c={cream} k={2} /><Ink d={box(8, 6, 32, 32, 1)} f={yellow[0]} />
      <Toy d={circ(24, 13, 4.500)} c={steel} k={1.500} /><Toy d={circ(24, 21, 8)} c={skin} k={2} /><Ink d="M16 20C15 12 33 12 32 20C29 16 19 16 16 20Z" f={steel[0]} /><Ink d="M11 38C11 31 17 28.500 24 28.500C31 28.500 37 31 37 38Z" f={teal[0]} />
      <Toy d={box(15.500, 18.500, 8, 8, 3) + box(24.500, 18.500, 8, 8, 3)} c={slate} k={1.500} /><Ink d={circ(19.500, 22.500, 2) + circ(28.500, 22.500, 2)} f={ice[0]} />
      <Toy d="M8 6H18C18 18 14 26 8 30Z" c={orange} k={2} /><Toy d="M40 6H33C33 15 36 20 40 22Z" c={orange} k={2} /><Toy d={box(1, 39, 46, 7, 2)} c={cream} k={2} />
    </>
  ),
  longcoat: () => (
    <>
      <Toy d={circ(24, 5, 3.800)} c={wood} k={1.300} />
      <Toy d={soft(2.5, 15, 10, 8, 13, 4, 33, 10.5, 35, 16, 20)} c={cobalt} k={2} /><Toy d={soft(2.5, 33, 10, 40, 13, 44, 33, 37.5, 35, 32, 20)} c={cobalt} k={2} />
      <Toy d={soft(2.5, 17, 9, 31, 9, 36, 13, 33.5, 24, 40, 45, 8, 45, 14.5, 24, 12, 13)} c={cobalt} /><Ink d={soft(1, 19, 9, 29, 9, 24, 20)} f={paper} />
      <Toy d={soft(1, 17, 8.5, 24, 20, 20, 25, 13, 14)} c={slate} k={1.300} /><Toy d={soft(1, 31, 8.5, 24, 20, 28, 25, 35, 14)} c={slate} k={1.300} /><Line d="M24 21V44" c={cobalt[1]} w={2} butt />
      <Line d="M16 9.500C19 18 16 28 18.500 37M32 9.500C29 17 32 23 30 30" c={yellow[0]} w={3.800} /><Line d="M16.500 17H18.500M16.500 22H18.500M16.300 27H18.300M16.800 32H18.800M29.500 17H31.500M30 22H32" w={1.300} butt />
    </>
  ),
  bigfinish: () => (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => <Line key={a} d="M0 -7V-13" c={i % 2 ? teal[0] : yellow[0]} w={3.600} t={`translate(31 17) rotate(${a})`} />)}<Ink d={star(31, 17, 5.500, 2.600, 5, 0.500)} f={paper} />
      <Line d="M12 34L4 46" c={wood[0]} w={3} /><Toy d={box(-5, -9, 10, 19, 1.500)} c={orange} t="translate(15 31) rotate(35)" k={2} /><Toy d={soft(1, -8, 0, 0, -11, 8, 0)} c={yellow} t="translate(20 24) rotate(35)" k={1.800} />
      <Line d="M11.500 28.500L19.500 34" c={yellow[0]} w={2.500} butt />
    </>
  ),
};
