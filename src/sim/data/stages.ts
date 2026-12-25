import { hash2 } from '../rng';
import type { EnemyId, PropId, StageId } from '../types';

export interface PropSpec {
  /** Collision box in metres before rotation. Rotation is always a multiple of 90 degrees. */
  readonly w: number;
  readonly d: number;
  readonly h: number;
  /** Undefined means it cannot be broken. */
  readonly hp?: number;
  /** Explodes when broken, hurting enemies (and you). */
  readonly explodes?: boolean;
  /** Has no collision. */
  readonly flat?: boolean;
}

export const PROPS: Readonly<Record<PropId, PropSpec>> = {
  stall: { w: 3.0, d: 1.8, h: 2.6 },
  lamp: { w: 0.35, d: 0.35, h: 4.2 },
  scooter: { w: 1.6, d: 0.6, h: 1.1, hp: 20 },
  crates: { w: 1.4, d: 1.2, h: 1.3, hp: 16 },
  fountain: { w: 3.6, d: 3.6, h: 1.6 },
  bench: { w: 1.8, d: 0.6, h: 0.8, hp: 18 },
  planter: { w: 1.5, d: 1.5, h: 1.8 },
  vending: { w: 1.1, d: 0.9, h: 2.0, hp: 30 },
  car: { w: 3.8, d: 1.8, h: 1.4, hp: 60, explodes: true },
  van: { w: 4.6, d: 2.0, h: 2.3, hp: 90, explodes: true },
  bus: { w: 9.5, d: 2.5, h: 2.9 },
  barrier_block: { w: 2.4, d: 0.6, h: 0.9 },
  roadsign: { w: 0.4, d: 0.4, h: 3.4 },
  barrels: { w: 1.3, d: 1.0, h: 1.1, hp: 14, explodes: true },
  tollbooth: { w: 2.2, d: 1.6, h: 2.8 },
  desk: { w: 2.0, d: 1.0, h: 1.1, hp: 24 },
  aircon: { w: 2.4, d: 2.0, h: 1.6 },
  copier: { w: 1.2, d: 0.9, h: 1.2, hp: 24 },
  cooler: { w: 0.6, d: 0.6, h: 1.5, hp: 12 },
  helipad_light: { w: 0.4, d: 0.4, h: 0.3, flat: true },
  skylight: { w: 4.4, d: 2.6, h: 0.8 },
  antenna: { w: 1.2, d: 1.2, h: 5.5 },
  ticketbooth: { w: 2.0, d: 1.8, h: 3.0 },
  popcorn: { w: 1.4, d: 1.0, h: 2.0, hp: 22 },
  striker: { w: 1.2, d: 1.2, h: 5.0 },
  rowboat: { w: 3.4, d: 1.4, h: 0.9, hp: 40 },
  stringpole: { w: 0.3, d: 0.3, h: 4.5 },
  teacupride: { w: 5.0, d: 5.0, h: 1.8 },
  prizewall: { w: 3.4, d: 1.4, h: 2.8 },
};

/** One line of the spawn schedule. `from` is in minutes. The latest line whose time has come is used. */
export interface WaveRow {
  readonly from: number;
  readonly mix: readonly (readonly [EnemyId, number])[];
  /** Spawns per second. */
  readonly rate: number;
  /** Keeps at least this many enemies alive. */
  readonly floor: number;
}

export interface StageDef {
  readonly id: StageId;
  readonly name: string;
  readonly text: string;
  readonly villain: EnemyId;
  readonly lieutenant: EnemyId;
  /** Playable limits in metres, or null for endless. */
  readonly halfW: number | null;
  readonly halfH: number | null;
  /** Props per 12 m cell: [prop, weight]. */
  readonly props: readonly (readonly [PropId, number])[];
  readonly density: number;
  readonly waves: readonly WaveRow[];
  /** Enemy health and damage compared with Lantern Row. */
  readonly threat: number;
  readonly wages: number;
}

export const STAGES: Readonly<Record<StageId, StageDef>> = {
  lantern: {
    id: 'lantern', name: 'Lantern Row', text: 'The old market street. Everyone here is three weeks behind on rent.',
    villain: 'landlord', lieutenant: 'superintendent', halfW: null, halfH: 21, density: 0.62, threat: 1.06, wages: 1,
    props: [['stall', 5], ['lamp', 4], ['scooter', 3], ['crates', 5], ['bench', 3], ['planter', 3], ['vending', 2], ['fountain', 0.6]],
    waves: [
      { from: 0, mix: [['bailiff', 1]], rate: 0.93, floor: 7 },
      { from: 1, mix: [['bailiff', 5], ['notice', 2]], rate: 1.24, floor: 13 },
      { from: 2, mix: [['bailiff', 5], ['mover', 2], ['notice', 1]], rate: 1.57, floor: 21 },
      { from: 3.5, mix: [['bailiff', 4], ['mover', 3], ['locksmith', 1.2], ['spotter', 0.25]], rate: 2.3, floor: 36 },
      { from: 5.2, mix: [['bailiff', 4], ['mover', 3], ['notice', 4], ['sofa', 0.7]], rate: 2.79, floor: 49 },
      { from: 7, mix: [['mover', 5], ['locksmith', 1.4], ['bomber', 0.7], ['bailiff', 5], ['spotter', 0.25]], rate: 4.48, floor: 85 },
      { from: 8.5, mix: [['notice', 6], ['sofa', 1.4], ['mover', 4], ['spotter', 0.2]], rate: 6.9, floor: 150 },
      { from: 10.2, mix: [['bailiff', 7], ['mover', 5], ['sofa', 1.2], ['locksmith', 1.4], ['bomber', 0.7]], rate: 8.9, floor: 206 },
      { from: 12.5, mix: [['mover', 6], ['notice', 5], ['sofa', 2], ['bomber', 1], ['spotter', 0.3], ['locksmith', 1]], rate: 11.2, floor: 270 },
    ],
  },
  interchange: {
    id: 'interchange', name: 'The Interchange', text: 'Forty metres up, six lanes across, and nobody has moved since Tuesday.',
    villain: 'gridlock', lieutenant: 'roadrage', halfW: 20, halfH: null, density: 0.66, threat: 1.36, wages: 1.25,
    props: [['car', 6], ['van', 2.4], ['bus', 0.8], ['barrier_block', 3], ['roadsign', 2], ['barrels', 2.4], ['tollbooth', 0.6]],
    waves: [
      { from: 0, mix: [['cone', 1]], rate: 1.05, floor: 9 },
      { from: 1, mix: [['cone', 5], ['tailgater', 1]], rate: 1.24, floor: 14 },
      { from: 2.2, mix: [['cone', 6], ['tailgater', 2], ['barrier', 0.7]], rate: 1.71, floor: 24 },
      { from: 3.6, mix: [['cone', 6], ['signal', 1.2], ['tailgater', 2], ['spotter', 0.25]], rate: 2.46, floor: 39 },
      { from: 5.2, mix: [['cone', 6], ['clamper', 1.6], ['barrier', 1.4], ['bomber', 0.5]], rate: 2.95, floor: 52 },
      { from: 7, mix: [['tailgater', 4], ['cone', 7], ['signal', 1.4], ['clamper', 1.4], ['spotter', 0.25]], rate: 4.72, floor: 90 },
      { from: 8.6, mix: [['barrier', 3], ['cone', 7], ['tailgater', 3], ['bomber', 1]], rate: 7.2, floor: 156 },
      { from: 10.2, mix: [['cone', 8], ['clamper', 3], ['signal', 1.8], ['tailgater', 3]], rate: 9.2, floor: 211 },
      { from: 12.5, mix: [['tailgater', 6], ['cone', 7], ['barrier', 3], ['clamper', 2], ['signal', 1.4], ['spotter', 0.3]], rate: 11.5, floor: 279 },
    ],
  },
  towers: {
    id: 'towers', name: 'Meridian Towers', text: 'The roof of the tallest office in the city. The lights are always on.',
    villain: 'auditor', lieutenant: 'hr', halfW: 40, halfH: 40, density: 0.55, threat: 1.16, wages: 1.5,
    props: [['desk', 5], ['aircon', 3], ['copier', 3], ['cooler', 3], ['skylight', 1.6], ['antenna', 0.9], ['helipad_light', 2]],
    waves: [
      { from: 0, mix: [['intern', 1]], rate: 1.18, floor: 10 },
      { from: 1, mix: [['intern', 5], ['drone', 2]], rate: 1.42, floor: 16 },
      { from: 2.2, mix: [['intern', 6], ['suit', 2.4], ['drone', 1]], rate: 1.84, floor: 26 },
      { from: 3.6, mix: [['intern', 6], ['suit', 2], ['stapler', 1.2], ['spotter', 0.3]], rate: 2.62, floor: 43 },
      { from: 5.2, mix: [['intern', 8], ['suit', 3], ['manager', 0.5], ['drone', 3]], rate: 3.2, floor: 57 },
      { from: 7, mix: [['suit', 5], ['stapler', 1.6], ['bomber', 1], ['intern', 6], ['spotter', 0.3]], rate: 4.96, floor: 93 },
      { from: 8.6, mix: [['drone', 7], ['suit', 4], ['manager', 0.6], ['intern', 5]], rate: 7.5, floor: 165 },
      { from: 10.2, mix: [['intern', 10], ['suit', 5], ['stapler', 2], ['manager', 0.8]], rate: 9.6, floor: 223 },
      { from: 12.5, mix: [['suit', 7], ['drone', 5], ['stapler', 2], ['manager', 1], ['bomber', 1.2], ['spotter', 0.35]], rate: 11.9, floor: 288 },
    ],
  },
  pier: {
    id: 'pier', name: 'Harold\'s Pier', text: 'Closed for the season. The rides did not get the message.',
    villain: 'harold', lieutenant: 'carousel', halfW: null, halfH: 23, density: 0.58, threat: 2.2, wages: 1.8,
    props: [['ticketbooth', 1.6], ['popcorn', 4], ['striker', 1.6], ['rowboat', 3], ['stringpole', 4], ['teacupride', 0.9], ['prizewall', 2.4], ['crates', 3]],
    waves: [
      { from: 0, mix: [['mascot', 1]], rate: 1.12, floor: 10 },
      { from: 1, mix: [['mascot', 5], ['balloon', 1.2]], rate: 1.36, floor: 16 },
      { from: 2.2, mix: [['mascot', 6], ['clown', 1.4], ['balloon', 1.4]], rate: 1.84, floor: 26 },
      { from: 3.6, mix: [['mascot', 6], ['teacup', 1.2], ['clown', 1], ['spotter', 0.3]], rate: 2.62, floor: 43 },
      { from: 5.2, mix: [['mascot', 7], ['balloon', 4], ['claw', 0.7]], rate: 3.2, floor: 57 },
      { from: 7, mix: [['mascot', 7], ['clown', 2.4], ['teacup', 2], ['bomber', 0.8], ['spotter', 0.3]], rate: 4.96, floor: 96 },
      { from: 8.6, mix: [['balloon', 6], ['mascot', 7], ['claw', 1.2], ['teacup', 1.6]], rate: 7.5, floor: 168 },
      { from: 10.2, mix: [['mascot', 9], ['clown', 3], ['claw', 1.4], ['balloon', 3]], rate: 9.6, floor: 228 },
      { from: 12.5, mix: [['mascot', 8], ['teacup', 3], ['claw', 2], ['clown', 2.4], ['balloon', 4], ['spotter', 0.35]], rate: 12.2, floor: 297 },
    ],
  },
};

export const CELL = 12;

export interface PropPlacement {
  readonly key: number;
  readonly prop: PropId;
  readonly x: number;
  readonly y: number;
  /** Quarter turns. */
  readonly rot: 0 | 1 | 2 | 3;
}

/** Scenery for one 12 m cell. Same answer every time, so streets stay put when you walk away and return. */
export function propsInCell(stage: StageDef, seed: number, cx: number, cy: number, out: PropPlacement[]): void {
  const h = hash2(seed, cx, cy);
  const r = (n: number): number => (hash2(h, n, 77) % 10007) / 10007;
  if (cx === 0 && cy === 0) return; // the hero starts here
  const tries = r(0) < stage.density ? (r(1) < 0.3 ? 2 : 1) : 0;
  for (let i = 0; i < tries; i++) {
    let total = 0;
    for (const [, w] of stage.props) total += w;
    let roll = r(10 + i) * total;
    let prop: PropId = stage.props[0]![0];
    for (const [p, w] of stage.props) {
      roll -= w;
      prop = p;
      if (roll <= 0) break;
    }
    const spec = PROPS[prop];
    const rotates = Math.abs(spec.w - spec.d) > 0.3;
    const vertical = stage.id === 'interchange' ? r(20 + i) < 0.85 : r(20 + i) < 0.25;
    const rot = (rotates && vertical ? (r(24 + i) < 0.5 ? 1 : 3) : r(24 + i) < 0.5 ? 0 : 2) as 0 | 1 | 2 | 3;
    const big = Math.max(spec.w, spec.d) / 2;
    const half = CELL / 2 - big - 0.4;
    const ox = i === 0 ? r(30 + i) - 0.5 : r(30 + i) * 0.5;
    const oy = r(40 + i) - 0.5;
    const x = cx * CELL + ox * 2 * Math.max(0, half);
    const y = cy * CELL + (tries === 2 ? (i === 0 ? -0.5 : 0.5) * CELL * 0.5 + oy * 2 : oy * 2 * Math.max(0, half));
    if (stage.halfW !== null && Math.abs(x) + big > stage.halfW - 1.2) continue;
    if (stage.halfH !== null && Math.abs(y) + big > stage.halfH - 1.2) continue;
    out.push({ key: (hash2(h, i, 5) & 0x3fffffff) | 0, prop, x, y, rot });
  }
}
