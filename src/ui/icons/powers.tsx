import type { PowerId } from '../../sim/types';
import type { JSX } from 'preact';
import { BOLT, Car, HEART, Mask, Person, Umbrella } from './motifs';
import {
  box, circ, cobalt, cream, ell, ice, ink, Ink, leaf, Line, ngon, orange, paper, skin, slate, soft, star, steel, teal, Toy, Tube, wood, yellow,
  type Art, type Tone,
} from './draw';

const RUN = ['M28 19L22.500 28', 'M28.500 19.500L34 25L40 21.500', 'M27 18.500L18 17L14 22.500', 'M23 29L31 32.500L29 42', 'M22 29L16.500 36.500L7 36'] as const;
const RunnerFlat = ({ c, t }: { c: string; t: string }): JSX.Element => (
  <g transform={t}><Ink d={circ(32, 10, 5.500)} f={c} />{RUN.map((d, i) => <Line key={d} d={d} c={c} w={i ? 5 : 9} />)}</g>
);
const Runner = ({ c, limb }: { c: Tone; limb: Tone }): JSX.Element => (
  <>
    <Tube d={RUN[2]} c={limb} /><Tube d={RUN[4]} c={limb} w={5.500} /><Tube d={RUN[3]} c={limb} w={5.500} />
    <Tube d={RUN[0]} c={c} w={9.500} /><Toy d={circ(32, 10, 6)} c={c} k={2} /><Ink d={box(33, 7.500, 5.500, 3.200, 1.500)} f={paper} />
    <Tube d={RUN[1]} c={limb} />
  </>
);

const Sign = ({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }): JSX.Element => (
  <>
    <Toy d={ngon(x, y, r, 8, 0.8, 22.5 + turn)} c={cream} k={r * 0.14} />
    <Toy d={ngon(x, y, r * 0.84, 8, 0.6, 22.5 + turn)} c={orange} k={r * 0.16} />
  </>
);

const Leaf = ({ x, y, a, s = 1, c = leaf }: { x: number; y: number; a: number; s?: number; c?: Tone }): JSX.Element => (
  <Toy d="M0 0C-6 -3 -7 -10 0 -16C7 -10 6 -3 0 0Z" c={c} t={`translate(${x} ${y}) rotate(${a}) scale(${s})`} k={2} />
);

const Shard = ({ x, y, a, s = 1, c = ice }: { x: number; y: number; a: number; s?: number; c?: Tone }): JSX.Element => (
  <Toy d={soft(0.8, 0, 0, -4.5, -13, 0, -24, 4.5, -13)} c={c} t={`translate(${x} ${y}) rotate(${a}) scale(${s})`} k={2} />
);

const Disc = ({ x, y, r, c, hub }: { x: number; y: number; r: number; c: Tone; hub: Tone }): JSX.Element => (
  <><Toy d={circ(x, y, r)} c={c} k={r * 0.2} /><Ink d={circ(x, y, r * 0.66)} f={c[1]} /><Line d={[30, 150, 270].map((a) => `M${x} ${y}l${Math.cos(a / 57.3) * r * 0.7} ${Math.sin(a / 57.3) * r * 0.7}`).join('')} c={c[0]} w={r * 0.24} butt /><Toy d={circ(x, y, r * 0.42)} c={hub} k={r * 0.12} /></>
);

const SHIRT = soft(1.5, -5, -10, -14, -6, -11, 2, -7.5, 0.5, -7.5, 12, 7.5, 12, 7.5, 0.5, 11, 2, 14, -6, 5, -10, 2.5, -7.5, -2.5, -7.5);
const SOCK = 'M-3.500 0H3.500V7C3.500 9 5 9.500 7.500 10.500C10 11.500 9.500 15.500 7 15.500H0C-3 15.500 -3.500 13 -3.500 11Z';

const Meteor = ({ x, y, s, c = yellow }: { x: number; y: number; s: number; c?: Tone }): JSX.Element => {
  const t = `translate(${x} ${y}) scale(${s})`;
  return (
    <>
      <Toy d="M-9 7C-13 -1 -4 -8 24 -28C18 -17 17 -14 25 -13C15 -7 14 -5 17 0C11 1 10 6 4 9Z" c={orange} t={t} k={2.5 * s} />
      <Toy d={star(-1, 2, 12, 6.4, 5, 2, -14)} c={c} t={t} k={2.5 * s} />
    </>
  );
};

const Drone = ({ x, y, s, c }: { x: number; y: number; s: number; c: Tone }): JSX.Element => {
  const t = `translate(${x} ${y}) scale(${s})`;
  return (
    <>
      <Line d="M-15 -7H15M-15 -7V-10M15 -7V-10" c={slate[1]} w={3.5} t={t} />
      <Ink d={box(-22, -13, 14, 3.400, 1.700) + box(8, -13, 14, 3.400, 1.700)} f={steel[0]} t={t} />
      <Toy d={box(-11, -9, 22, 18, 8)} c={c} t={t} k={3 * s} />
      <Ink d={circ(0, 0.500, 5.500)} t={t} /><Ink d={circ(0, 0.500, 3.200)} f={yellow[0]} t={t} />
      <Line d="M-6 9L-8 14M6 9L8 14" c={slate[1]} w={3} t={t} />
    </>
  );
};

const Fist = ({ c, cuff }: { c: Tone; cuff: Tone }): JSX.Element => (
  <>
    <Toy d={box(3, 15, 13, 19, 3)} c={cuff} />
    <Toy d={box(12, 11, 24, 27, 7)} c={c} />
    {[10, 17, 24, 31].map((y) => <Toy key={y} d={box(29, y, 14, 7.500, 3.700)} c={c} k={1.800} />)}
    <Tube d="M19 19C22 26 26 27 32 26" c={c} w={7.500} />
  </>
);

const Paper = ({ a, r = 0, w = 9, c = cream }: { a: number; r?: number; w?: number; c?: Tone }): JSX.Element => {
  const t = `translate(24 45) rotate(${a}) translate(0 ${r})`;
  return (
    <>
      <Toy d={box(-w / 2, -36, w, 32, 2.500)} c={c} t={t} k={2.200} />
      <Ink d={ell(0, -35, w / 2, 2.300)} f={c[1]} t={t} />
      <Ink d={box(-w / 2, -17, w, 5, 0.100)} f={orange[0]} t={t} /><Line d="M-1.500 -29V-21M1.700 -29V-24" c={slate[0]} w={1.600} t={t} />
    </>
  );
};

const crust: Tone = ['#d58b4a', '#a4602d'];
const PAW = 'M24 45C14 45 9 39 10 31C10.500 26 9 24 9 18C9 13.500 15 12.500 16.500 16C17 10 24 9.500 25 14.500C27 10 34 11 33.500 17C36.500 14.500 41 17 40 22C39 27 38.500 29 38.500 32C38.500 40 33 45 24 45Z';
const claw = (x: number, y: number, a: number): JSX.Element => <Toy key={x} d="M-3.200 0C-3 -5 -1 -9 2.500 -11.500C3.500 -7 3.500 -3 3.200 0Z" c={cream} t={`translate(${x} ${y}) rotate(${a})`} k={1.200} />;

const base: Readonly<Record<PowerId, Art>> = {
  slipstream: () => (
    <>
      <g transform="translate(6.500 3) scale(.86)">
      <RunnerFlat c={slate[1]} t="translate(-10.500 0)" /><RunnerFlat c={teal[0]} t="translate(-3.500 0)" /><g transform="translate(4 0)"><Runner c={orange} limb={yellow} /></g>
      </g>
    </>
  ),
  arcflash: () => (
    <>
      <Line d="M31 18L38 24L35 30L42 36" c={ice[1]} w={3} /><Ink d={circ(42, 37, 3.500)} f={ice[0]} />
      <Line d="M16 26L9 31L12 36L6 41" c={ice[1]} w={3} /><Ink d={circ(6.500, 41, 3)} f={ice[0]} />
      <Toy d={BOLT} c={yellow} />
    </>
  ),
  heartbeat: () => (
    <>
      <Line d="M8 9C2 16 2 29 8 38M40 9C46 16 46 29 40 38" c={yellow[0]} w={3} />
      <Toy d={HEART} c={orange} t="translate(5.500 6) scale(.77)" />
      <Line d="M11.500 23H18L21 17L26 30L29 23H36.500" c={paper} w={2.800} />
    </>
  ),
  stopsign: () => (
    <>
      <Line d="M4 25C5 36 13 43 23 44" c={yellow[0]} w={3} /><Line d="M10 21C11 29 15 34 21 36" c={yellow[1]} w={3} />
      <Tube d="M24 26L37 45" c={steel} w={4} />
      <Sign x={26} y={19} r={17.500} />
      <Line d="M18.500 15.500C15.500 14 13.500 18 16.500 19C19 20 18 24 14.500 22.800M20.500 15.200H25.500M23 15.200V23M36 23V15.200H37.500C39.800 15.200 39.800 19.300 37.500 19.300H36" c={paper} w={2} />
      <Line d={ell(30, 19.100, 2.700, 3.900)} c={paper} w={2} />
    </>
  ),
  creepers: () => (
    <>
      <Tube d="M23 42C20 32 30 28 26 18C24 13 17 13 17 18C17 21 20.500 21.500 21 19" c={leaf} w={4.500} />
      <Tube d="M30 42C31 35 39 34 38 26C37 21.500 32.500 23 33.500 26" c={leaf} w={4} />
      <Tube d="M17 42C17 37 9 36 10 29C11 26 14 27 13.500 29.500" c={leaf} w={4} />
      <Leaf x={27} y={24} a={58} s={0.9} /><Leaf x={23} y={32} a={-70} s={0.75} /><Leaf x={28} y={17} a={20} s={0.75} c={yellow} />
      <Toy d={soft(2, 5, 40, 13, 38, 18, 41, 25, 37, 31, 41, 38, 38, 44, 41, 41, 45, 8, 45)} c={wood} k={2} />
    </>
  ),
  cartoss: () => (
    <>
      <Line d="M4 41C5 31 9 25 15 22M12 43C13 37 15 34 19 31" c={yellow[0]} w={3} />
      <Ink d={ell(33, 43, 11, 2.500)} f={slate[1]} />
      <Car c={teal} t="translate(26 20) rotate(-24) scale(1.08)" />
    </>
  ),
  quiet: () => (
    <>
      <Toy d="M3 24C9 17 15 12 19 13C21 13.500 22.500 15 24 15C25.500 15 27 13.500 29 13C33 12 39 17 45 24C39 33 32 37 24 37C16 37 9 33 3 24Z" c={orange} />
      <Line d="M7.500 24C14 23 18 25 24 25C30 25 34 23 40.500 24" c={ink} w={2.600} />
      <Toy d="M19.500 8C19.500 2.500 28.500 2.500 28.500 8V31C33 31 37 33 37 38V46H15V38C15 35 16.500 32.500 19.500 31Z" c={skin} />
      <Ink d={box(21.500, 5.500, 5, 6, 2.300)} f={paper} />
      <Line d="M21 38V42M26 37V42M31 38V42" c={skin[1]} w={2} />
    </>
  ),
  substitute: () => <><Person x={31} y={18} s={1.05} c={slate} face={steel} mask={slate[1]} /><Person x={17} y={25} s={1.15} c={orange} face={skin} mask={ink} hair={wood[1]} /></>,
  orbit: () => (
    <>
      <Line d="M40.500 12C32 6 13 15 6.500 27C5.500 30 6 32.500 7.500 35" c={slate[0]} w={3} />
      <Toy d={circ(24, 24, 9.500)} c={yellow} />
      <Line d="M7.500 35C14 41 35 32 41.500 21C43 18 42.500 14.500 40.500 12" c={slate[0]} w={3} />
      <Toy d={circ(38, 12, 7)} c={teal} k={2.500} /><Toy d={circ(10.500, 36, 6)} c={orange} k={2.200} />
    </>
  ),
  claws: () => (
    <>
      {claw(12, 16, -14)}{claw(21, 12.500, -4)}{claw(30, 13, 4)}{claw(38, 18.500, 14)}
      <Toy d={PAW} c={orange} />
      <Ink d="M24 27C29 27 33 32 32 36C31 39.500 27.500 38 24 38C20.500 38 17 39.500 16 36C15 32 19 27 24 27Z" f={yellow[0]} />
      <Ink d={ell(14.500, 23, 2.500, 3.200) + ell(21.500, 20, 2.500, 3.200) + ell(29, 20.500, 2.500, 3.200) + ell(35.500, 24.500, 2.300, 3)} f={yellow[0]} />
    </>
  ),
  heatvision: () => (
    <>
      <Toy d={soft(2, 12, 12, 40, 27, 32, 42, 8, 18)} c={orange} /><Toy d={star(36, 35, 11.500, 7, 8, 1, 10)} c={orange} k={2.500} />
      <Ink d={soft(2, 12, 14, 37, 30, 32, 38, 10, 18) + star(36, 35, 6.5, 4, 8, 0.8, 10)} f={yellow[0]} />
      <Toy d="M2 15C7 6 21 4 28 13C23 24 8 26 2 15Z" c={cream} k={2} />
      <Toy d={circ(15.500, 14, 6)} c={orange} k={1.800} /><Ink d={circ(15.500, 14, 2.600)} />
      <Line d="M4 8C10 2 20 1.500 26 6.500" c={slate[0]} w={3.500} />
    </>
  ),
  coldsnap: () => (
    <>
      {([[0, 0.95, ice], [90, 0.95, ice], [23, 1.35, cobalt], [67, 1.35, cobalt], [45, 1.75, ice]] as const).map(([a, s, c]) => <Shard key={a} x={5 + Math.sin(a / 57.3) * 5} y={43 - Math.cos(a / 57.3) * 5} a={a} s={s} c={c} />)}
      <Line d="M16 32L27 21" c={paper} w={2.500} />
      <Ink d={circ(43, 27, 1.900) + circ(21, 5, 1.900) + circ(45, 19, 1.300) + circ(29, 3.500, 1.300)} f={ice[1]} />
    </>
  ),
  discs: () => (
    <><Line d="M3 26H12M6 34H14M12 42H20" c={slate[0]} w={3} /><Disc x={28} y={22} r={17} c={teal} hub={yellow} /><Line d="M17.500 17C19 13.500 21.500 11.500 25 10.500" c={paper} w={2.500} /></>
  ),
  clothesline: () => (
    <>
      <Line d="M3 7C14 14 28 15 40 9" c={steel[0]} w={2.800} />
      <Tube d="M40 9C46 9 46 18 40.500 18C38 18 36.500 16.500 36.500 14.500" c={steel} w={3.600} />
      <Toy d={SHIRT} c={orange} t="translate(20 26.500) scale(1.35)" />
      <Ink d={soft(0.8, 16.6, 16.4, 23.4, 16.4, 20, 21)} f={orange[1]} />
      <Toy d={box(11.500, 8, 4, 9, 1.300)} c={yellow} k={1.300} /><Toy d={box(25, 9.500, 4, 9, 1.300)} c={yellow} k={1.300} />
    </>
  ),
  fallingstar: () => <><Meteor x={18} y={30} s={1.05} /><Line d="M5 44H8M14 45H27M33 44H36" c={slate[0]} w={3} /></>,
  forcefield: () => (
    <>
      <Ink d={circ(24, 24, 21)} f={cobalt[1]} /><Ink d={circ(24, 24, 17.500)} f={cobalt[0]} />
      <Person x={24} y={24} s={0.85} c={orange} face={skin} mask={ink} hair={wood[1]} />
      <Line d="M24 3A21 21 0 1 0 45 24" c={ice[0]} w={3.500} /><Line d="M24 3A21 21 0 0 1 45 24" c={ice[1]} w={3.500} />
      <Line d="M10 19C11 15 13.500 12 17 10.500" c={paper} w={3} />
    </>
  ),
  sidekick: () => <><Drone x={24} y={22} s={1.05} c={teal} /><Line d="M24 32V36M24 41V44" c={yellow[0]} w={3.500} /></>,
  longshadow: () => (
    <>
      <Toy d="M36 40C30 45 14 46 8 41C1 35 2 22 10 17C16 13 24 17 27 24C29 30 31 34 36 35Z" c={slate} />
      <Ink d={soft(0.6, 5.5, 29, 9, 31.5, 12, 29.5, 15, 32.5, 18, 30, 21, 33, 23.5, 30.5, 22, 37, 16, 40, 9.5, 38)} f={ink} />
      <Ink d={soft(1, 8, 21, 13.5, 23.5, 9, 26) + soft(1, 23, 22.5, 17.5, 24, 21.5, 27)} f={yellow[0]} />
      <Tube d="M35 38L36 28M41 38L40 28" c={yellow} w={4.500} /><Toy d={box(32, 16, 12, 14, 4)} c={orange} k={2.200} /><Toy d={circ(38, 10.500, 6)} c={skin} k={2} /><Ink d={box(32, 8, 12, 3.800, 1.800)} />
    </>
  ),
  haymaker: () => <><g transform="translate(-2.500 0)"><Fist c={orange} cuff={yellow} /></g><Line d="M43 8L45.500 5M44.500 24H46M43 41L45.500 44" c={yellow[0]} w={3} /></>,
  junkyard: () => (
    <>
      <Tube d="M30 14L40 4" c={wood} w={5} /><Tube d="M12 33L4 42" c={steel} w={5} />
      <Toy d={star(37, 34, 9, 6.500, 8, 1)} c={yellow} k={2} /><Ink d={circ(37, 34, 2.500)} />
      <Toy d={soft(4, 12, 9, 26, 6, 39, 15, 41, 30, 31, 42, 15, 41, 6, 28)} c={steel} />
      <Toy d={circ(17, 19, 8)} c={slate} k={2} /><Ink d={circ(17, 19, 3.500)} f={steel[0]} />
      <Toy d={soft(1.5, 25, 13, 36, 17, 33, 27, 23, 23)} c={orange} k={1.800} />
      <Toy d={soft(1.5, 13, 29, 25, 27, 29, 37, 17, 39)} c={teal} k={1.800} />
      <Line d="M16.500 33L25 31.500" c={teal[1]} w={2} />
    </>
  ),
  extra: () => (
    <>
      {[-33, 33, 0].map((a) => <Paper key={a} a={a} r={a ? 0 : -4} w={11} />)}
    </>
  ),
  umbrella: () => <><Umbrella t="translate(26 25) rotate(24)" a={orange} b={yellow} /><Line d="M4 43L9 35L14 43" c={teal[0]} w={3} /></>,
};

const evolved: Readonly<Record<PowerId, Art>> = {
  slipstream: () => (
    <>
      {[0, 90, 180, 270].map((a) => <Toy key={a} d={soft(1.5, 24, 0.5, 34, 10.5, 14, 10.5)} c={orange} t={`rotate(${a} 24 24)`} k={2} />)}
      <Toy d={circ(24, 24, 17)} c={yellow} />
      <g transform="translate(6.700 7) scale(.7)"><RunnerFlat c={yellow[1]} t="translate(-7 0)" /><RunnerFlat c={ink} t="translate(1 0)" /></g>
    </>
  ),
  arcflash: () => (
    <>
      <Ink d={ell(24, 38, 21, 8)} f={ice[1]} /><Ink d={ell(24, 37, 15, 5)} f={ice[0]} />
      <Toy d={BOLT} c={yellow} t="translate(5 -1) scale(.86)" />
      <Toy d={BOLT} c={orange} t="translate(-3 8) scale(.54)" k={2} /><Toy d={BOLT} c={orange} t="translate(27 9) scale(.52)" k={2} />
    </>
  ),
  heartbeat: () => (
    <>
      <Toy d={star(24, 24, 24, 18.500, 12, 1)} c={yellow} />
      <Toy d={HEART} c={cream} t="translate(3.600 4.300) scale(.85)" /><Toy d={HEART} c={orange} t="translate(6.700 7.500) scale(.72)" />
      <Line d="M12 21H16L18.500 15L22.500 28L25.500 19L28 25L29.500 21H36" c={paper} w={2.600} />
    </>
  ),
  stopsign: () => (
    <>
      <Tube d="M12 12L36 36M36 12L12 36" c={steel} w={4} />
      {[[24, 11], [37, 24], [24, 37], [11, 24]].map(([x = 0, y = 0]) => <g key={`${x} ${y}`}><Sign x={x} y={y} r={11} /><Ink d={box(x - 5, y - 1.700, 10, 3.400, 0.800)} f={paper} /></g>)}
      <Toy d={ngon(24, 24, 5, 4, 1)} c={yellow} k={1.500} />
    </>
  ),
  creepers: () => (
    <>
      <Tube d="M24 44C22 38 25 33 24 25" c={leaf} w={5} />
      <Tube d="M20 44C18 37 8 38 7 31C6.500 27.500 11 27 11 30.500" c={leaf} w={4} /><Tube d="M28 44C30 37 40 38 41 31C41.500 27.500 37 27 37 30.500" c={leaf} w={4} />
      <Leaf x={24} y={41} a={-62} s={1.05} /><Leaf x={24} y={41} a={62} s={1.05} />
      {[0, 60, 120, 180, 240, 300].map((a) => <Toy key={a} d="M0 0C-7 -4 -7 -14 0 -16C7 -14 7 -4 0 0Z" c={orange} t={`translate(24 18) rotate(${a}) scale(1.05)`} k={2} />)}
      <Toy d={circ(24, 18, 6.500)} c={yellow} k={2} />
    </>
  ),
  cartoss: () => (
    <>
      <Toy d={star(24, 25.500, 22.500, 14, 9, 1.500, 8)} c={orange} /><Ink d={star(24, 29, 17, 10, 9, 1.500, 28)} f={yellow[0]} />
      <Car c={teal} t="translate(25 21) rotate(52) scale(1)" />
    </>
  ),
  quiet: () => (
    <>
      <Line d={ell(24, 37, 21, 8)} c={slate[1]} w={3} /><Line d={ell(24, 37, 12.500, 4.300)} c={slate[0]} w={3} />
      <Toy d={soft(0.4, 22.6, 8, 25.6, 8, 24.3, 38)} c={steel} t="rotate(12 24 38)" k={1} />
      <Toy d={circ(24, 8, 6)} c={orange} t="rotate(12 24 38)" k={2} /><Ink d={circ(28, 6, 1.500)} f={paper} />
      <Line d="M17 30L14.500 27M29 31.500L32.500 29.500" c={yellow[0]} w={3} />
    </>
  ),
  substitute: () => (
    <>
      <Person x={24} y={11.500} s={0.85} c={teal} face={ice} mask={ink} /><Person x={10.500} y={18} s={0.85} c={slate} face={steel} mask={ink} /><Person x={37.500} y={18} s={0.85} c={yellow} face={cream} mask={ink} />
      <Person x={24} y={27} s={1.05} c={orange} face={skin} mask={ink} hair={wood[1]} />
    </>
  ),
  orbit: () => (
    <>
      <Line d={ell(24, 24, 22, 8.500)} c={slate[0]} w={2.800} t="rotate(-28 24 24)" /><Line d={ell(24, 24, 22, 8.500)} c={cobalt[0]} w={2.800} t="rotate(52 24 24)" />
      <Toy d={star(24, 24, 13, 9.500, 10, 1)} c={yellow} /><Ink d={circ(24, 24, 6)} f={paper} />
      <Toy d={circ(41, 14, 6)} c={teal} k={2.200} /><Toy d={circ(7, 33, 6)} c={orange} k={2.200} />
      <Toy d={circ(12, 8, 5)} c={cream} k={1.800} /><Toy d={circ(36, 40, 5.500)} c={leaf} k={2} />
    </>
  ),
  claws: () => (
    <>
      {[1, 0.76].map((s) => <g key={s} transform={`translate(24 24) scale(${s}) rotate(28)`}><Ink d="M-4 -23C-31 -17 -31 17 -4 23C-19 12 -19 -12 -4 -23Z" f={yellow[0]} /><Ink d="M4 -23C31 -17 31 17 4 23C19 12 19 -12 4 -23Z" f={teal[0]} /></g>)}
      <g transform="translate(8 7.500) scale(.66)">{claw(12, 16, -14)}{claw(21, 12.500, -4)}{claw(30, 13, 4)}{claw(38, 18.500, 14)}</g>
      <Toy d={PAW} c={orange} t="translate(8 7.500) scale(.66)" k={2.300} />
      <Ink d="M24 27C29 27 33 32 32 36C31 39.500 27.500 38 24 38C20.500 38 17 39.500 16 36C15 32 19 27 24 27Z" f={yellow[0]} t="translate(8 7.500) scale(.66)" />
      <Ink d={ell(14.500, 23, 2.500, 3.200) + ell(21.500, 20, 2.500, 3.200) + ell(29, 20.500, 2.500, 3.200) + ell(35.500, 24.500, 2.300, 3)} f={yellow[0]} t="translate(8 7.500) scale(.66)" />
    </>
  ),
  heatvision: () => (
    <>
      <Toy d={star(24, 24, 18, 13, 12, 1)} c={yellow} />
      <Toy d={box(1, 17.500, 46, 13, 4)} c={orange} t="rotate(-24 24 24)" k={2} />
      <Ink d={box(4, 21.200, 40, 5.500, 2.500)} f={yellow[0]} t="rotate(-24 24 24)" />
      <Toy d="M9 24C14 14 34 14 39 24C34 34 14 34 9 24Z" c={cream} k={2.200} /><Toy d={circ(24, 24, 7)} c={orange} k={2} /><Ink d={circ(24, 24, 3)} />
    </>
  ),
  coldsnap: () => (
    <>
      <Toy d={soft(1, 1, 13, 6, 5, 9, 12)} c={cobalt} k={1} /><Toy d={soft(1, 1, 32, 6, 25, 7, 36)} c={ice} k={1} /><Toy d={soft(1, 40, 1, 46, 3, 41, 7)} c={ice} k={1} /><Toy d={soft(1, 43, 36, 47, 42, 40, 44)} c={cobalt} k={1} />
      <Ink d={soft(1.5, 8, 17, 15, 8, 43, 8, 37, 17)} f={ice[0]} /><Ink d={soft(1.5, 36, 17, 43, 8, 43, 35, 36, 45)} f={cobalt[1]} />
      <Toy d={box(8, 16, 29.500, 29, 2)} c={[ice[1], cobalt[0]]} />
      <Ink d="M22 19.500C28 19.500 30.500 23.500 30.500 28C30.500 31 29.500 33 28 34.500C32 36 33.500 38.500 33.500 42H11.500C11.500 38.500 13 36 16 34.500C14.500 33 13.500 31 13.500 28C13.500 23.500 16 19.500 22 19.500Z" f={slate[1]} /><Ink d={circ(18.500, 27.500, 2.500) + circ(26, 27.500, 2.500)} f={yellow[0]} />
      <Line d="M30 9L27 17L33 23L29 29L34 36" c={paper} w={2.300} /><Line d="M12 37V28" c={ice[0]} w={2.600} />
    </>
  ),
  discs: () => (
    <>
      <Line d="M4 7L18 24L34 8M34 42L20 26" c={slate[0]} w={3} />
      <Disc x={35} y={11} r={9.500} c={orange} hub={cream} /><Disc x={37} y={37} r={8.500} c={slate} hub={cream} />
      <Toy d={star(18, 26, 17, 13.500, 10, 1)} c={teal} /><Ink d={circ(18, 26, 9)} f={teal[1]} /><Toy d={circ(18, 26, 6)} c={yellow} k={2} />
    </>
  ),
  clothesline: () => (
    <>
      <Line d="M6 7C16 13 32 13 42 7M6 27C16 33 32 33 42 27" c={slate[0]} w={2.800} />
      {['M7 7C1 5 0 14 5 14', 'M41 7C47 5 48 14 43 14', 'M7 27C1 25 0 34 5 34', 'M41 27C47 25 48 34 43 34'].map((d) => <Tube key={d} d={d} c={steel} w={3.400} />)}
      <Toy d={SHIRT} c={yellow} t="translate(18 19) scale(.8)" k={2} /><Toy d={SOCK} c={orange} t="translate(33 9.500) scale(.95)" k={1.800} /><Ink d={box(29.700, 14.500, 6.600, 2.200, 0.100)} f={paper} />
      <Toy d={soft(1, -8, 0, 8, 0, 10, 13, 2, 13, 0, 6, -2, 13, -10, 13)} c={teal} t="translate(30 31)" k={2} /><Toy d={SOCK} c={cream} t="translate(13 30) scale(.95)" k={1.800} /><Ink d={box(9.700, 34, 6.600, 2.200, 0.100)} f={orange[0]} />
      {[[12.500, 7.500], [23.500, 9], [33, 7.500], [13, 28], [25, 29.500], [35, 28.500]].map(([x = 0, y = 0]) => <Ink key={x} d={box(x - 1.300, y - 1, 2.600, 5, 0.800)} f={wood[0]} />)}
    </>
  ),
  fallingstar: () => (
    <><Meteor x={8} y={16} s={0.5} c={cream} /><Meteor x={34} y={16} s={0.5} c={cream} /><Meteor x={15} y={33} s={0.95} /><Meteor x={35} y={40} s={0.5} c={cream} /></>
  ),
  forcefield: () => (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <Toy key={a} d={soft(1, 24, 0.3, 30, 7.500, 18, 7.500)} c={yellow} t={`rotate(${a} 24 24)`} k={1.500} />)}
      <Toy d={ngon(24, 24, 19.500, 8, 2, 22.5)} c={ice} /><Ink d={ngon(24, 24, 15.500, 8, 2, 22.5)} f={cobalt[0]} />
      <Person x={24} y={23} s={0.72} c={orange} face={skin} mask={ink} hair={wood[1]} />
    </>
  ),
  sidekick: () => (
    <>
      <Drone x={12} y={15} s={0.5} c={slate} /><Drone x={36} y={15} s={0.5} c={slate} /><Drone x={24} y={32} s={0.95} c={teal} />
      <Toy d="M12 26C12 17 17 13.500 24 13.500C31 13.500 36 17 36 26H38.500V29H9.500V26Z" c={yellow} k={2.500} /><Ink d={box(22, 13, 4, 9, 1.500)} f={yellow[1]} />
    </>
  ),
  longshadow: () => (
    <>
      <Toy d="M27 3C18 3 15 10 18 15C21 20 29 20 32 15C25 16 22 9 27 3Z" c={yellow} k={1.500} t="translate(24 -1.500) scale(.7)" />
      <Toy d="M3 46C3 38 6 36 5 28C1 26 0 18 2 13C4 16 5 16 6 11C8 15 9 15 11 12C13 17 12 21 13 23C14 14 18 8 24 8C30 8 34 14 35 23C36 21 35 17 37 12C39 15 40 15 42 11C43 16 44 16 46 13C48 18 47 26 43 28C42 36 45 38 45 46Z" c={slate} />
      <Ink d={soft(1, 16.5, 16, 22.5, 19, 17.5, 21.5) + soft(1, 31.5, 16, 25.5, 19, 30.5, 21.5)} f={yellow[0]} />
      <Ink d={soft(0.6, 14, 25, 17, 27, 20.5, 25.5, 24, 28, 27.5, 25.5, 31, 27, 34, 25, 32, 34, 16, 34)} />
      <Person x={24} y={36} s={0.62} c={orange} face={skin} mask={ink} hair={wood[1]} />
    </>
  ),
  haymaker: () => (
    <>
      <Toy d="M6 12C1 6 9 2 24 2C39 2 47 6 42 12L41 15H7Z" c={crust} /><Ink d="M9 11C7 7 13 5 24 5C35 5 41 7 39 11Z" f={cream[0]} />
      <Toy d="M4 36C8 33 11 38 15 35C19 33 22 38 26 35C30 33 33 38 37 35C40 33 43 34 44 36L42 40H6Z" c={leaf} k={2} />
      <g transform="translate(4.500 8) scale(.82)"><Fist c={orange} cuff={yellow} /></g>
      <Toy d={box(5, 38, 38, 8, 3.500)} c={crust} k={2.500} />
    </>
  ),
  junkyard: () => (
    <>
      <Tube d="M11 11L4 4M37 37L44 44" c={wood} w={5} /><Toy d={star(39, 9, 7.500, 5.300, 8, 1)} c={yellow} k={1.800} /><Ink d={circ(39, 9, 2)} />
      <Toy d={soft(1, 3, 36, 11, 34, 12, 43, 5, 44)} c={teal} k={1.500} /><Toy d={circ(43, 26, 3.500)} c={orange} k={1.200} /><Toy d={circ(5, 21, 3)} c={cream} k={1} />
      <Toy d={box(10, 10, 28, 28, 3)} c={steel} />
      <Toy d={soft(1, 13, 13, 24, 13, 21, 22, 13, 23)} c={orange} k={1.500} /><Toy d={soft(1, 26, 13, 35, 13, 35, 24, 24, 22)} c={slate} k={1.500} />
      <Toy d={soft(1, 13, 26, 21, 25, 25, 35, 13, 35)} c={yellow} k={1.500} /><Toy d={soft(1, 24, 25, 35, 27, 35, 35, 28, 35)} c={teal} k={1.500} />
      <Line d="M10 23.500H38" c={steel[1]} w={2} butt />
    </>
  ),
  extra: () => (
    <>
      {[-34, 34, -17, 17, 0].map((a) => <Paper key={a} a={a} r={a ? 0 : -3} c={Math.abs(a) === 17 ? yellow : cream} />)}
      <Toy d={soft(1.5, 9, 23, 39, 23, 41, 46, 7, 46)} c={cream} k={2.500} />
      <Ink d={soft(0.5, 12, 26.500, 36, 26.500, 36.400, 31, 11.600, 31)} f={ink} />
      <Mask c={orange} t="translate(10.500 30) scale(.29)" k={0.8} />
      <Line d="M27.500 35.500H35.500M27.500 39.500H36" c={cream[1]} w={2} />
    </>
  ),
  umbrella: () => (
    <>
      <Umbrella t="translate(24 25.500) scale(1.03)" a={yellow} b={orange} />
      {[[8, 32], [16, 38], [41, 32], [38, 42], [6, 42]].map(([x = 0, y = 0]) => <Toy key={`${x}${y}`} d="M0 -6C3 -2 4 0 4 2A4 4 0 0 1 -4 2C-4 0 -3 -2 0 -6Z" c={ice} t={`translate(${x} ${y}) scale(.95)`} k={1.200} />)}
    </>
  ),
};

export const powerArt = (id: PowerId, up: boolean): Art => (up ? evolved : base)[id];
