import type { CallId } from '../../sim/types';
import { BOLT, Note, Person } from './motifs';
import { box, circ, cobalt, copper, cream, ell, ice, ink, Ink, leaf, Line, orange, paper, skin, slate, soft, steel, teal, Toy, Tube, wood, yellow, type Art } from './draw';

export const CALL_ART: Readonly<Record<CallId, Art>> = {
  rescue: () => (
    <>
      <Tube d="M9 26L4 11M39 26L44 11" c={teal} w={5} /><Toy d={circ(4, 9, 3.500) + circ(44, 9, 3.500)} c={skin} k={1.200} />
      <Person x={14.500} y={21} s={0.85} c={teal} face={skin} hair={wood[1]} /><Person x={33.500} y={21} s={0.85} c={yellow} face={copper} hair={ink} />
      <Ink d={circ(12, 16, 1.400) + circ(17, 16, 1.400) + circ(31, 16, 1.400) + circ(36, 16, 1.400) + ell(14.500, 20, 1.700, 1.400) + ell(33.500, 20, 1.700, 1.400)} />
      <Toy d={box(-24, -4, 48, 8, 1.500)} c={wood} t="translate(24 36) rotate(16)" k={2} /><Toy d={box(-24, -4, 48, 8, 1.500)} c={copper} t="translate(24 36) rotate(-16)" k={2} />
    </>
  ),
  bomb: () => (
    <>
      <Line d="M33 14C34 5 42 11 41 4" c={cream[0]} w={3} /><Ink d="M41 -1L42.500 2.500L46 3L43 5.500L44 9L41 7L38 9L39 5.500L36 3L39.500 2.500Z" f={yellow[0]} t="translate(0 1)" />
      <Toy d={box(4, 13, 40, 32, 3)} c={copper} /><Ink d={box(10, 13, 5, 32, 0.100)} f={copper[1]} /><Ink d={box(4, 19, 40, 4, 0.100)} f={cream[0]} />
      <Toy d={circ(28, 30, 11)} c={slate} k={2.300} /><Ink d={circ(28, 30, 7.500)} f={paper} /><Line d="M28 30V25.500M28 30L31 32" c={orange[0]} w={2.500} />
    </>
  ),
  getaway: () => (
    <>
      <Note t="translate(9 9) rotate(-22) scale(.55)" c={leaf} /><Note t="translate(8 21) rotate(16) scale(.45)" c={leaf} />
      <Toy d="M11 14H33C36 14 38 15 39.500 18L43 25C45.500 26 47 27.500 47 30V38C47 39.500 46 40 45 40H11C9.500 40 9 39 9 38V16C9 15 10 14 11 14Z" c={slate} />
      <Ink d={soft(1, 31, 18, 35.500, 18, 39, 25.500, 31, 25.500)} f={paper} /><Ink d={box(9, 28.500, 38, 3.500, 0.100)} f={orange[0]} /><Ink d={circ(45, 34.500, 1.900)} f={yellow[0]} />
      <Ink d={circ(18, 40, 5.500) + circ(38, 40, 5.500)} /><Ink d={circ(18, 40, 2.300) + circ(38, 40, 2.300)} f={cream[0]} /><Line d="M3 30H6M2.500 35.500H5.500" c={cream[1]} w={2.600} />
    </>
  ),
  generator: () => (
    <>
      <Tube d="M5 45V14C5 11 6 10 9 10H39C42 10 43 11 43 14V45" c={slate} w={4.500} /><Toy d={box(13, 4, 22, 12, 3)} c={slate} k={2} />
      <Toy d={box(8, 15, 32, 24, 3)} c={orange} /><Toy d={BOLT} c={yellow} t="translate(6.500 15.500) scale(.48)" k={1.200} />
      <Line d="M30 21H36M30 26H36M30 31H36" c={orange[1]} w={2.600} /><Toy d={circ(12, 41, 5.500)} c={slate} k={1.700} /><Ink d={circ(12, 41, 2)} f={steel[0]} /><Toy d={box(34, 38, 6, 8, 1)} c={slate} k={1.300} />
    </>
  ),
  errand: () => (
    <>
      <Line d="M6 14C3 20 3 28 6 34M42 14C45 20 45 28 42 34" c={yellow[0]} w={3} /><Toy d={box(11, 2, 26, 44, 5)} c={cobalt} /><Ink d={box(14, 7, 20, 31, 1.500)} f={ink} />
      <Toy d={circ(24, 17, 7)} c={orange} k={1.800} /><Line d="M24 13.500V17.300M24 20.500V20.600" c={paper} w={2.600} /><Line d="M18.500 27.500H29.500" c={ice[0]} w={2.300} />
      <Ink d={circ(19, 33.500, 2.500)} f={orange[0]} /><Ink d={circ(29, 33.500, 2.500)} f={leaf[0]} /><Ink d={box(21, 41, 6, 2, 0.900)} f={cobalt[1]} />
    </>
  ),
  cattree: () => (
    <>
      <Toy d="M20 47C22 40 21 34 20 28H28C27 34 27 40 29 47Z" c={wood} k={2} />
      <Toy d="M10 34C2 34 0 25 5 20C3 11 11 5 17 6C22 -1 34 0 36 7C44 8 48 17 43 22C47 28 42 35 35 34C30 38 15 38 10 34Z" c={leaf} />
      <Line d="M8 17C8 14.500 9.500 13 11.500 12.500M41 26C40.500 28 39 29 37.500 29" c={leaf[1]} w={2.600} />
      <Toy d="M15 34C14 28 18 24 24 24C30 24 34 28 33 34Z" c={orange} k={2} /><Tube d="M5 34.500H43" c={wood} w={4.500} />
      <Tube d="M31 33C38 33 34 43 41 42.500" c={orange} w={4} /><Toy d={circ(20, 33, 2.800) + circ(27, 33, 2.800)} c={cream} k={0.800} />
      <Toy d="M12.500 6.500L19 10C22 9.200 26 9.200 29 10L35.500 6.500C36.500 11 36.700 15 36 18.500C34.500 25 29.500 27.500 24 27.500C18.500 27.500 13.500 25 12 18.500C11.300 15 11.500 11 12.500 6.500Z" c={orange} k={2.500} />
      <Ink d={ell(24, 22, 5.500, 3.800)} f={cream[0]} /><Ink d={ell(18.500, 16.500, 2, 2.600) + ell(29.500, 16.500, 2, 2.600) + soft(0.5, 22.3, 20, 25.7, 20, 24, 22.200)} /><Line d="M24 10.500V13.500M20.800 11V12.500M27.200 11V12.500" c={orange[1]} w={1.800} />
    </>
  ),
};
