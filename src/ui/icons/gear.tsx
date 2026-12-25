import type { GearId } from '../../sim/types';
import {
  box, circ, cobalt, copper, cream, ell, ice, ink, Ink, leaf, Line, orange, paper, slate, soft, star, steel, teal, Toy, Tube, Within, wood, yellow, type Art,
} from './draw';

export const GEAR_ART: Readonly<Record<GearId, Art>> = {
  thermos: () => (
    <>
      <Tube d="M33 20H37C40 20 41 21.500 41 24V32C41 34.500 40 36 37 36H33" c={steel} w={4} />
      <Toy d={box(12, 12, 23, 34, 4)} c={teal} /><Ink d={box(12, 21, 23, 4, 0.100) + box(12, 34, 23, 2.500, 0.100)} f={yellow[0]} />
      <Toy d={box(14, 3, 19, 12, 3)} c={steel} k={2.500} /><Ink d={box(12, 12.500, 23, 3, 0.500)} f={slate[1]} />
      <Line d="M17 28V31" c={paper} w={2.500} />
    </>
  ),
  glasses: () => (
    <g transform="translate(0 3)">
      <Line d="M5 20L9 9M43 20L39 9" c={teal[1]} w={4} />
      <Ink d={circ(13.500, 23, 9.500) + circ(34.500, 23, 9.500)} f={ice[0]} />
      <Line d="M8.500 23L14 17.500M29.500 23L35 17.500" c={paper} w={2.500} />
      <Toy d={circ(13.500, 23, 11.500) + circ(13.500, 23, 7.700) + circ(34.500, 23, 11.500) + circ(34.500, 23, 7.700)} c={teal} k={1.500} holes />
      <Line d="M22.500 20C23.500 18.800 24.500 18.800 25.500 20" c={teal[0]} w={4} />
    </g>
  ),
  boots: () => (
    <>
      <Toy d="M12 5H27C28 5 29 6 29 7V20C31 24 36 25 40 26C44 27 46 30 46 35V39H8V26C10 20 11 12 10.500 7C10.500 6 11 5 12 5Z" c={wood} />
      <Toy d="M33 24.500C37 25.500 45 26 46 35V39H31C30 33 31 28 33 24.500Z" c={steel} k={2.500} />
      <Toy d={box(6, 37, 41, 7, 2.500)} c={slate} k={2} />
      <Line d="M22 12H28M22 17H28.500M24 22L29.500 20.500" c={yellow[0]} w={2.800} /><Ink d={box(9, 3, 21, 5, 2.200)} f={wood[1]} />
    </>
  ),
  gym: () => (
    <>
      <Tube d="M15 19C11 6 37 6 33 19" c={slate} w={6} />
      <Toy d="M24 14C35 14 42 21 42 30C42 36 39 41 35 44H13C9 41 6 36 6 30C6 21 13 14 24 14Z" c={slate} />
      <Toy d={circ(24, 29, 9)} c={orange} k={2} /><Line d="M19 29H29M20 26V32M28 26V32" c={paper} w={2.500} />
    </>
  ),
  cord: () => (
    <>
      <Tube d="M30 38C38 40 38 32 38 24" c={orange} w={5} />
      <Tube d={ell(20, 29, 15.500, 13.500)} c={orange} w={5.500} /><Tube d={ell(21, 27.500, 9.500, 7.500)} c={orange} w={5} />
      <Toy d={box(5, 25.500, 11, 7, 2)} c={slate} k={1.700} />
      <Line d="M34 12V4M42 12V4" c={steel[0]} w={3.500} butt /><Toy d={soft(3, 29, 10, 47, 10, 46, 20, 42, 26, 34, 26, 30, 20)} c={yellow} k={2.500} />
    </>
  ),
  rubberbands: () => (
    <>
      <Line d="M31 9C35 0 46 3 43.500 10C41.500 15 35 13.500 33 11" c={teal[0]} w={3.200} />
      <Within d={circ(23, 26, 19.500)}>
      <Ink d={circ(23, 26, 20)} f={orange[0]} />
      <Line d="M2 14C18 18 33 29 40 46" c={yellow[0]} w={5} /><Line d="M8 5C27 14 38 24 45 38" c={teal[0]} w={5} />
      <Line d="M0 28C15 32 28 28 42 10" c={cream[0]} w={5} /><Line d="M6 43C24 38 37 29 46 18" c={cobalt[0]} w={5} /><Line d="M22 2C14 17 12 32 18 50" c={yellow[0]} w={4.500} />
      <path d={circ(23, 26, 20) + circ(19, 22, 20)} fill={ink} opacity={0.28} fill-rule="evenodd" /><Ink d={circ(19, 22, 0.100)} />
      </Within>
    </>
  ),
  bigcoat: () => (
    <>
      <Line d="M24 9V6C24 3 28 3 28 5.500" c={steel[0]} w={2.800} />
      <Toy d={soft(3, 14, 12, 3, 20, 5, 37, 11, 37, 12, 26)} c={wood} k={2} /><Toy d={soft(3, 34, 12, 45, 20, 43, 37, 37, 37, 36, 26)} c={wood} k={2} />
      <Toy d={soft(3, 16, 8, 32, 8, 38, 14, 39, 46, 9, 46, 10, 14)} c={wood} />
      <Toy d={soft(1.5, 16, 7, 24, 18, 19, 25, 11, 13)} c={copper} k={1.500} /><Toy d={soft(1.5, 32, 7, 24, 18, 29, 25, 37, 13)} c={copper} k={1.500} />
      <Line d="M24 19V45" c={wood[1]} w={2} butt /><Ink d={circ(20, 29, 1.900) + circ(20, 37, 1.900) + circ(28, 29, 1.900) + circ(28, 37, 1.900)} f={yellow[0]} />
    </>
  ),
  lunchbox: () => (
    <>
      <Toy d={circ(34, 15, 8.500)} c={orange} k={2.500} /><Line d="M34 8C34 5 36 3.500 38 3.500" c={leaf[0]} w={3} />
      <Toy d={soft(2, 5, 25, 15, 5, 28, 25)} c={cream} k={2.500} /><Line d="M11.500 17.500L21 19.500" c={leaf[0]} w={3.500} /><Line d="M9.500 21.500L23.500 23" c={orange[0]} w={3} />
      <Toy d={box(3, 22, 42, 22, 4)} c={teal} /><Ink d={box(3, 27.500, 42, 2.800, 0.100)} f={teal[1]} />
      <Toy d={box(19, 24.500, 10, 9, 2)} c={yellow} k={1.800} />
    </>
  ),
  firstaid: () => (
    <>
      <Tube d="M17 13V10C17 7 18 6 21 6H27C30 6 31 7 31 10V13" c={steel} w={4} />
      <Toy d={box(3, 12, 42, 31, 5)} c={leaf} /><Ink d={box(3, 18, 42, 2.500, 0.100)} f={leaf[1]} />
      <Toy d={circ(24, 29, 11)} c={cream} k={1.500} /><Ink d={box(21.500, 21.500, 5, 15, 1) + box(16.500, 26.500, 15, 5, 1)} f={leaf[1]} /><Ink d={box(21.500, 26.500, 5, 5, 0.100)} f={leaf[1]} />
      <Ink d={box(9, 15, 4, 7, 1) + box(35, 15, 4, 7, 1)} f={steel[0]} />
    </>
  ),
  magnet: () => (
    <>
      <Toy d={soft(1.5, 9, 20, 40, 16, 43, 42, 12, 46)} c={cream} k={2.500} /><Line d="M17 37L36 34.500M18 41.500L30 40" c={cream[1]} w={2.500} />
      <Toy d="M6 27V16C6 -2 40 -2 40 16V27H29V16C29 9 17 9 17 16V27Z" c={orange} t="rotate(-7 23 16)" />
      <Toy d={box(6, 22, 11, 8, 0.800) + box(29, 22, 11, 8, 0.800)} c={steel} t="rotate(-7 23 16)" k={2} />
    </>
  ),
  librarycard: () => (
    <>
      <Toy d={box(5, 2, 29, 37, 3)} c={teal} /><Ink d={box(9.500, 2, 2.800, 37, 0.100)} f={teal[1]} /><Ink d={box(5, 34.500, 29, 4.500, 2)} f={cream[0]} /><Line d="M17 9H28M17 14H24" c={paper} w={2.500} />
      <Toy d={box(11, 20, 35, 25, 3.500)} c={yellow} t="rotate(-5 28 32)" />
      <g transform="rotate(-5 28 32)"><Ink d={box(15, 24, 10, 11, 1.500)} f={paper} /><Ink d={circ(20, 27.700, 2.300) + 'M16.500 35C16.500 32 18 31 20 31C22 31 23.500 32 23.500 35Z'} f={orange[0]} /><Line d="M29 26H40M29 31H37" w={2.400} /><Line d="M16 40H18M21 40H24M27 40H28M31 40H35M38 40H40" w={3.200} butt /></g>
    </>
  ),
  luckycoin: () => (
    <>
      <Toy d={circ(24, 24, 21)} c={copper} k={3.500} /><Line d={circ(24, 24, 16.500)} c={copper[1]} w={2} />
      <Line d="M24 24C25 29 28 32.500 31 33.500" c={leaf[1]} w={2.800} />
      {[0, 90, 180, 270].map((a) => <Toy key={a} d="M0 -0.500C-2 -2.500 -6.500 -5 -6 -9C-5.500 -12 -1.800 -12.500 0 -9.500C1.800 -12.500 5.500 -12 6 -9C6.500 -5 2 -2.500 0 -0.500Z" c={leaf} k={1.400} t={`translate(24 23.500) rotate(${a})`} />)}
    </>
  ),
  sparekey: () => (
    <>
      <Line d="M13 17C5 20 3 28 7 32" c={orange[0]} w={2.500} />
      <Toy d={soft(2, 3, 32, 12, 30, 16, 42, 7, 45)} c={orange} k={2} />
      <Toy d={`${circ(17, 15, 11.500)}${soft(1.5, 22, 21, 27, 16, 45, 34, 45, 40, 39, 40, 39, 35.5, 34.5, 35.5, 34.5, 31.5)}`} c={yellow} /><Ink d={circ(14.500, 12.500, 4)} />
    </>
  ),
  burner: () => (
    <>
      <Tube d="M32 14V5" c={slate} w={5} /><Toy d={box(11, 9, 26, 37, 5)} c={slate} />
      <Toy d={box(15, 13.500, 18, 12, 2)} c={leaf} k={1.500} /><Line d="M18.500 18H26M18.500 21.500H23" c={ink} w={2} />
      {[30, 35, 40].map((y) => <Ink key={y} d={box(15, y, 4.500, 3, 1) + box(21.700, y, 4.500, 3, 1) + box(28.500, y, 4.500, 3, 1)} f={y === 30 ? yellow[0] : cream[0]} />)}
    </>
  ),
  nametag: () => (
    <>
      <Line d="M24 11V3" c={steel[1]} w={5} butt /><Ink d={box(19, 2, 10, 6, 2)} f={steel[0]} />
      <Toy d={box(3, 9, 42, 35, 5)} c={orange} /><Ink d={box(3, 19, 42, 18, 0.100)} f={paper} />
      <Line d="M11 14.300H37" c={paper} w={3} /><Line d="M9 31C11 22 14 22 13 28C12.500 32 17 24 19 26C21 28 18 32 22 30C25 28 25 24 28 26C30 28 27 32 31 30.500C34 29.500 35 27 39 28" c={ink} w={2.700} />
    </>
  ),
  buspass: () => (
    <>
      <Toy d={box(7, 2, 34, 44, 4)} c={cobalt} /><Toy d={box(11, 6, 26, 27, 2)} c={cream} k={1.500} />
      <Toy d={box(14, 9, 20, 18, 3.500)} c={yellow} k={2} /><Ink d={box(16.500, 14, 15, 6, 1)} /><Ink d={circ(18, 23.500, 1.500) + circ(30, 23.500, 1.500)} f={paper} />
      <Ink d={box(16, 26, 4, 4, 1) + box(28, 26, 4, 4, 1)} /><Line d="M13 38H27M13 42H21" c={ice[0]} w={2.400} /><Ink d={circ(33.500, 39.500, 3.500)} f={orange[0]} />
    </>
  ),
  loyalty: () => (
    <>
      <Toy d={box(2, 9, 44, 31, 4)} c={cream} t="rotate(-6 24 24)" />
      <g transform="rotate(-6 24 24)">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Ink key={i} d={circ(10 + (i % 4) * 9.300, 19 + (i > 3 ? 11 : 0), 3.700)} f={i < 6 ? orange[0] : cream[1]} />)}
        <Ink d={star(37.900, 30, 6.500, 3, 5, 0.600)} f={teal[0]} />
      </g>
    </>
  ),
  sneakers: () => (
    <>
      <Toy d="M5 13C8 16 13 16 17 11C22 18 27 24 36 26C42 27.500 46 30 46 36V39H4C3 30 3 20 5 13Z" c={orange} />
      <Toy d="M34 25.500C41 27 46 29 46 36V38H33C31 33 32 28 34 25.500Z" c={cream} k={2} />
      <Toy d={box(2, 35, 45, 8, 3.500)} c={cream} k={2.500} /><Line d="M7 41H41" c={orange[0]} w={2} />
      <Line d="M19 20L24.500 15.500M23 24.500L28.500 20M28 28L33 23.500" c={paper} w={3} /><Line d="M9 31C15 31 19 29 21 25" c={yellow[0]} w={4} />
    </>
  ),
};
