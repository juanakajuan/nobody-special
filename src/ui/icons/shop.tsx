import type { ShopId } from '../../meta/shop';
import { Coin, Mask, Steam } from './motifs';
import {
  box, circ, cobalt, copper, cream, ell, ice, Ink, leaf, Line, orange, paper, slate, soft, steel, teal, Toy, Tube, wood, yellow, type Art,
} from './draw';

const Trainer = ({ t, lace }: { t: string; lace: string }) => (
  <>
    <Toy d="M-19 -9C-16 -6 -11 -6 -7 -11C-3 -4 3 2 11 4C17 5.500 20 8 20 13V15H-20C-21 6 -21 -2 -19 -9Z" c={teal} t={t} k={2.300} /><Toy d={box(-21.500, 11, 43, 7, 3)} c={cream} t={t} k={2} />
    <Line d="M-4.500 -2L0 -6M0 3L4.500 -1.500" c={lace} w={2.800} t={t} />
  </>
);

export const SHOP_ART: Readonly<Record<ShopId, Art>> = {
  dumbbells: () => (
    <>
      <Tube d="M12 34L36 14" c={steel} w={5} />
      <Toy d={box(-4, -11, 8, 22, 3)} c={orange} t="translate(13 33) rotate(-40)" k={2.300} /><Toy d={box(-3.500, -8, 7, 16, 3)} c={slate} t="translate(7.500 37.500) rotate(-40)" k={2} />
      <Toy d={box(-4, -11, 8, 22, 3)} c={orange} t="translate(35 15) rotate(-40)" k={2.300} /><Toy d={box(-3.500, -8, 7, 16, 3)} c={slate} t="translate(40.500 10.500) rotate(-40)" k={2} />
    </>
  ),
  kettle: () => (
    <>
      <Steam x={43} y={13} h={9} /><Tube d="M14 17C14 1 34 1 34 17" c={slate} w={4.500} /><Tube d="M34 32C40 31 38 21 43 18" c={yellow} w={6} />
      <Toy d="M10 20C12 14 17 12 24 12C31 12 36 14 38 20C41 28 41 36 40 42H8C7 36 7 28 10 20Z" c={yellow} /><Toy d={circ(24, 11, 3.500)} c={slate} k={1.300} /><Line d="M12 20.500H36" c={yellow[1]} w={2.300} /><Ink d={box(6, 40, 36, 5, 2)} f={slate[1]} />
      <Line d="M13.500 33V27" c={paper} w={3} />
    </>
  ),
  mattress: () => (
    <>
      <Toy d={box(2, 17, 6, 27, 2)} c={wood} k={2} /><Toy d={box(41, 26, 5, 18, 2)} c={wood} k={2} /><Toy d={box(5, 36, 38, 5, 1)} c={wood} k={1.500} />
      <Toy d={box(5, 25, 39, 13, 4)} c={cream} /><Line d="M13 32V37M21 32V37M29 32V37M37 32V37" c={cobalt[0]} w={2.600} butt /><Toy d={box(8, 18, 15, 9, 4)} c={ice} k={2} />
      <Toy d="M21 24C21 21 24 20 27 20H38C42 20 45 22 45 26V31H21Z" c={cobalt} k={2.500} /><Line d="M28 13H33L28 7H33M36 9H41L36 3H41" c={yellow[0]} w={2.500} t="translate(1 2)" />
    </>
  ),
  plasters: () => (
    <>
      <Toy d={box(-6, -17, 12, 34, 5.900)} c={copper} t="translate(32 17) rotate(30) scale(.86)" k={2} /><Toy d={box(-6, -17, 12, 34, 5.900)} c={cream} t="translate(17 17) rotate(-14) scale(.86)" k={2} />
      <Ink d={box(-3.500, -7, 7, 9, 1.500)} f={cream[1]} t="translate(17 17) rotate(-14) scale(.86)" /><Ink d={box(-3.500, -7, 7, 9, 1.500)} f={cream[0]} t="translate(32 17) rotate(30) scale(.86)" />
      <Toy d={box(5, 21, 38, 24, 3)} c={teal} /><Toy d={box(-10, -3.700, 20, 7.400, 3.600)} c={cream} t="translate(24 34) rotate(-20)" k={1.500} /><Ink d={box(-3, -3.700, 6, 7.400, 0.500)} f={cream[1]} t="translate(24 34) rotate(-20)" />
    </>
  ),
  doormat: () => (
    <>
      <Line d="M4 41V44M10 41V44M16 41V44M22 41V44M28 41V44M34 41V44M40 41V44M44 41V44" c={copper[0]} w={2.600} />
      <Toy d={soft(2, 9, 13, 39, 13, 47, 41, 1, 41)} c={wood} /><Line d={soft(1.5, 11.5, 17, 36.500, 17, 42, 37, 6, 37)} c={copper[0]} w={2.300} />
      <Toy d="M24 18L31 24H28.500V32H19.500V24H17Z" c={yellow} k={1.500} t="translate(0 1)" /><Ink d={box(22.500, 27.500, 3, 5.500, 0.500)} f={wood[1]} />
    </>
  ),
  wardrobe: () => (
    <>
      <Ink d={box(9, 42, 6, 5, 1) + box(33, 42, 6, 5, 1)} f={wood[1]} /><Toy d={box(5, 2, 38, 42, 3)} c={wood} /><Ink d={box(23, 7, 16, 32, 1)} />
      <Line d="M24 11H39" c={steel[0]} w={2.300} /><Toy d={soft(1.5, 26, 14, 31, 14, 32.500, 34, 24.500, 34)} c={orange} k={1.500} /><Toy d={soft(1.5, 34, 14, 38, 14, 39, 30, 33, 30)} c={teal} k={1.300} />
      <Toy d={soft(1.5, 9, 7, 24, 7, 24, 39, 9, 39)} c={copper} k={2} /><Ink d={circ(20.500, 23, 1.900)} f={yellow[0]} /><Toy d={box(3, 1, 42, 6, 2)} c={copper} k={1.800} />
    </>
  ),
  radiator: () => (
    <>
      <Steam x={13} y={13} c={orange[0]} h={10} /><Steam x={24} y={11} c={orange[0]} h={10} /><Steam x={35} y={13} c={orange[0]} h={10} />
      <Tube d="M3 38H8M40 38H45V45" c={copper} w={4} /><Ink d={box(6, 21, 36, 4, 0.500) + box(6, 36, 36, 4, 0.500)} f={cream[1]} />
      {[5, 12.800, 20.600, 28.400, 36.200].map((x) => <Toy key={x} d={box(x, 17, 7, 28, 3.200)} c={cream} k={1.800} />)}
    </>
  ),
  trainers: () => <><Trainer t="translate(28 14) scale(.82)" lace={yellow[0]} /><Trainer t="translate(21 31) scale(.92)" lace={yellow[0]} /></>,
  hoover: () => (
    <>
      <Tube d="M20 27C14 8 33 0 38 12L41 34" c={slate} w={4} /><Toy d={soft(2, 34, 37, 46, 37, 47, 44, 32, 44)} c={slate} k={1.800} />
      <Toy d="M3 38V30C3 23 9 20 16 20C25 20 30 26 30 34V38Z" c={orange} /><Ink d={box(3, 33, 27, 3, 0.100)} f={orange[1]} /><Toy d={circ(10, 39, 5.500)} c={slate} k={1.700} /><Toy d={circ(25, 40, 4)} c={slate} k={1.300} />
      <Ink d={ell(11, 26, 2.200, 2.900) + ell(18, 26, 2.200, 2.900)} f={paper} /><Ink d={circ(11.700, 26.500, 1.200) + circ(18.700, 26.500, 1.200)} />
    </>
  ),
  desk: () => (
    <>
      <Ink d={soft(1, 25, 20, 40, 11, 46, 44, 16, 44)} f={yellow[0]} /><Tube d="M10 42L6 25L21 11" c={teal} w={4.500} /><Toy d={circ(6.500, 25, 3.500)} c={slate} k={1.200} />
      <Toy d="M20 7C27 -1 39 3 41 13L23 23C18 19 16 12 20 7Z" c={teal} /><Toy d={box(2, 40, 16, 6, 2.500)} c={teal} k={2} />
      <Toy d={soft(1, 21, 37, 32, 39, 32, 45, 21, 43)} c={cream} k={1} /><Toy d={soft(1, 43, 37, 32, 39, 32, 45, 43, 43)} c={cream} k={1} />
    </>
  ),
  horseshoe: () => (
    <>
      <Toy d="M8 6L17 4C18 10 14 17 14 24C14 31 18 35 24 35C30 35 34 31 34 24C34 17 30 10 31 4L40 6C41 11 44 17 44 25C44 37 36 45 24 45C12 45 4 37 4 25C4 17 7 11 8 6Z" c={steel} />
      <Ink d={circ(9.500, 19, 1.700) + circ(9.500, 28, 1.700) + circ(14.500, 36, 1.700) + circ(33.500, 36, 1.700) + circ(38.500, 28, 1.700) + circ(38.500, 19, 1.700) + circ(24, 40, 1.700)} />
      <Ink d={box(6.500, 2.500, 11.500, 5, 1.500)} f={slate[0]} t="rotate(-10 12 5)" /><Ink d={box(30, 2.500, 11.500, 5, 1.500)} f={slate[0]} t="rotate(10 36 5)" />
    </>
  ),
  jar: () => (
    <>
      <Coin x={24} y={7} r={5.500} /><Toy d="M12 14H36C40 17 41 20 41 24V40C41 43.500 39 46 35 46H13C9 46 7 43.500 7 40V24C7 20 8 17 12 14Z" c={ice} />
      <Ink d="M10 29H38V40C38 42 36.500 43.300 34.500 43.300H13.500C11.500 43.300 10 42 10 40Z" f={yellow[1]} /><Coin x={15} y={30} r={5} /><Coin x={33} y={30} r={5} /><Coin x={24} y={28.500} r={5} />
      <Toy d={box(11, 12, 26, 5.500, 2)} c={steel} k={1.500} /><Toy d={box(13, 32, 22, 9.500, 1.500)} c={cream} k={1.200} /><Line d="M17.500 36.700C20 34.500 21 39 24 36.500C26 35 27 38.500 30.500 36.500" w={2} />
    </>
  ),
  mirror: () => (
    <>
      <Toy d={ell(24, 24, 18, 22.500)} c={wood} /><Ink d={ell(24, 24, 13.500, 18)} f={ice[0]} /><Ink d="M36.500 17C39 30 32 42 24 42C19 42 15 39 12.500 34C22 35 32 29 36.500 17Z" f={ice[1]} />
      <Mask c={orange} t="translate(12.500 14) scale(.48)" k={1.300} /><Line d="M15 14.500C16.500 11.500 18.500 9.500 21 8.500" c={paper} w={2.500} />
    </>
  ),
  curtains: () => (
    <>
      <Ink d={box(9, 7, 30, 34, 1)} f={cobalt[1]} /><Ink d="M27 12C21 12 19 18 22 22C25 25.500 30 24 31 20C27 21.500 24 17 27 12Z" f={yellow[0]} t="translate(-1.500 0)" />
      <Toy d="M5 7H22C22 20 17 27 14 30C16 35 17 40 17 45H5Z" c={orange} k={2.500} /><Toy d="M43 7H26C26 20 31 27 34 30C32 35 31 40 31 45H43Z" c={orange} k={2.500} />
      <Line d="M11 10V26M16 10C16 16 14.500 21 12.500 25M37 10V26M32 10C32 16 33.500 21 35.500 25M9.500 34V43M38.500 34V43" c={orange[1]} w={2.200} />
      <Line d="M5.500 30H14.500M33.500 30H42.500" c={yellow[0]} w={3.500} /><Tube d="M4 5.500H44" c={wood} w={5} /><Toy d={circ(3.700, 5.500, 3.500) + circ(44.300, 5.500, 3.500)} c={yellow} k={1.200} />
    </>
  ),
  answerphone: () => (
    <>
      <Toy d={soft(4, 6, 19, 42, 19, 46, 44, 2, 44)} c={cream} /><Toy d={box(16, 24, 25, 11, 2)} c={slate} k={1.500} /><Ink d={circ(22.500, 29.500, 3) + circ(34.500, 29.500, 3)} f={paper} /><Ink d={circ(22.500, 29.500, 1.200) + circ(34.500, 29.500, 1.200)} />
      <Ink d={circ(9.500, 29, 2.800)} f={orange[0]} /><Line d="M8 39H12M18 39H24M30 39H39" c={cream[1]} w={3} />
      <Toy d="M4 12C4 7 7 4 12 4H36C41 4 44 7 44 12V15C44 17 43 18 41 18H35C33 18 32 17 32 15V13H16V15C16 17 15 18 13 18H7C5 18 4 17 4 15Z" c={teal} />
    </>
  ),
  calendar: () => (
    <>
      <Toy d={box(5, 7, 38, 38, 3)} c={cream} /><Toy d="M5 10C5 8 6 7 8 7H40C42 7 43 8 43 10V18H5Z" c={orange} k={2} /><Line d="M14 3V10M24 3V10M34 3V10" c={slate[0]} w={3.500} />
      <Ink d={[0, 1, 2, 3, 4, 5, 6, 7].map((i) => box(9.500 + (i % 4) * 7.700, 22 + (i > 3 ? 7.500 : 0), 5, 5, 1)).join('') + box(9.500, 37, 5, 4.500, 1) + box(17.200, 37, 5, 4.500, 1)} f={cream[1]} />
      <Line d="M23 27.500L32 36.500M32 27.500L23 36.500" c={orange[0]} w={3.500} />
    </>
  ),
  shredder: () => (
    <>
      <Toy d={soft(1, 13, 2, 35, 2, 35, 20, 13, 20)} c={cream} k={2} /><Line d="M18 7H30M18 11.500H27" c={cream[1]} w={2.300} />
      {[12, 17.500, 23, 28.500, 34].map((x, i) => <Line key={x} d={`M${x} 30C${x + 2} 34 ${x - 2} 38 ${x + (i % 2 ? 1.5 : -1)} ${i % 2 ? 45 : 42}`} c={i % 2 ? cream[1] : cream[0]} w={3.300} />)}
      <Toy d={box(3, 15, 42, 17, 4)} c={slate} /><Ink d={box(10, 18, 28, 3, 1.400)} /><Ink d={circ(37, 26, 2)} f={leaf[0]} /><Line d="M10 26H22" c={slate[1]} w={2.800} />
    </>
  ),
  spareroom: () => (
    <>
      <Toy d={box(9, 14, 30, 32, 3)} c={orange} /><Ink d={box(9, 14, 30, 11, 0.100)} f={slate[0]} /><Ink d="M36 14H39V25H36Z" f={slate[1]} />
      <Toy d={box(12, 8, 24, 8, 2)} c={slate} k={1.800} /><Toy d={circ(17.500, 6, 4)} c={steel} k={1.300} /><Toy d={soft(1, 25, 3, 35, 3, 34, 10, 26, 10)} c={steel} k={1.300} />
      <Line d="M17.500 17.500V21.500M15.500 19.500H19.500M28 19.500H32" c={paper} w={2.200} />
      <Line d="M28 31.500C28 27 20 27 20 31.500C20 35.500 28 35.500 28 31.500V36C28 40 24 41 21 40" c={paper} w={3.200} />
    </>
  ),
};
