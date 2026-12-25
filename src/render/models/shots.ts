import type { PickupKind, ShotKind } from '../../sim/types';
import { Kit, Part, type PieceOptions } from '../kit';
import { STILL, WALK, type Gait, type UnitLook } from '../units';

export type AllyLookKey = 'drone' | 'bodyguard' | 'civilian:0' | 'civilian:1' | 'civilian:2' | 'van' | 'taxi' | 'treecat';
export type ObjectiveLookKey = 'o_bomb' | 'o_generator' | 'o_errand' | 'o_tree' | 'o_booth';

const INK = '#1c1a33';
const PAPER = '#f7efe0';
const HOT = '#ff3b5c';
const CORE = '#fff4d6';
/** Shots travel at chest height. */
const FLY = 0.75;

type V3 = readonly [number, number, number];
type Outline = readonly (readonly [number, number])[];

const look = (f: (k: Kit) => void, gait: Gait = STILL): UnitLook => {
  const k = new Kit();
  f(k);
  return { geometry: k.build(), gait };
};
/** Regular polygon outline. */
const poly = (n: number, r: number, turn = 0): Outline =>
  Array.from({ length: n }, (_, i) => [Math.cos(turn + (i / n) * Math.PI * 2) * r, Math.sin(turn + (i / n) * Math.PI * 2) * r] as const);
const starShape = (n: number, r: number, inner: number, turn = Math.PI / 2): Outline =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = turn + (i / (n * 2)) * Math.PI * 2;
    const q = i % 2 ? inner : r;
    return [Math.cos(a) * q, Math.sin(a) * q] as const;
  });
const FLAT: V3 = [-Math.PI / 2, 0, 0];

// ---- hero shots ------------------------------------------------------------

/** A figure caught mid-sprint, all speed and no face. */
function afterimage(): UnitLook {
  const gold = '#ffc21f';
  const pale = '#ffe27a';
  const o: PieceOptions = { glow: 0.4 };
  return look((k) => {
    k.group({ rot: [0, 0, -0.5], at: [-0.25, 0.1, 0] }, () => {
      k.ball(0.28, gold, { at: [0.08, 1.42, 0], scale: [1.15, 0.9, 1], seg: 10, ...o });
      k.box(0.14, 0.12, 0.44, INK, { at: [0.3, 1.44, 0], r: 0.05, seg: 1 });
      k.capsule(0.21, 0.3, pale, { at: [0, 0.98, 0], scale: [0.85, 1, 1.1], ...o });
      // Arms and legs at full stretch: the pose has to read from above.
      k.capsule(0.09, 0.34, gold, { at: [0.36, 1.1, 0.3], rot: [0, 0, -1.35], ...o });
      k.ball(0.13, pale, { at: [0.62, 1.17, 0.3], seg: 7, ...o });
      k.capsule(0.09, 0.34, gold, { at: [-0.34, 1.05, -0.3], rot: [0, 0, -1.1], ...o });
      k.ball(0.13, pale, { at: [-0.58, 0.95, -0.3], seg: 7, ...o });
      k.capsule(0.12, 0.42, gold, { at: [0.34, 0.6, -0.15], rot: [0, 0, 1.15], ...o });
      k.box(0.32, 0.17, 0.2, pale, { at: [0.68, 0.46, -0.15], r: 0.07, seg: 1, ...o });
      k.capsule(0.12, 0.5, gold, { at: [-0.38, 0.5, 0.15], rot: [0, 0, -1.05], ...o });
      k.box(0.32, 0.17, 0.2, pale, { at: [-0.78, 0.3, 0.15], rot: [0, 0, -0.9], r: 0.07, seg: 1, ...o });
    });
  });
}
/** Pearl's sign: orange, because red belongs to the other side. */
function stopsign(): UnitLook {
  return look((k) => {
    k.plate(poly(8, 0.82, Math.PI / 8), 0.09, '#fff4e0', { at: [0, FLY, 0], rot: FLAT, glow: 0.25 });
    k.plate(poly(8, 0.7, Math.PI / 8), 0.13, '#ff7a12', { at: [0, FLY, 0], rot: FLAT, glow: 0.3 });
    // An open palm.
    k.box(0.36, 0.05, 0.36, '#fff4e0', { at: [-0.04, FLY + 0.075, 0], r: 0.02, glow: 0.3 });
    for (const z of [-0.14, -0.045, 0.05, 0.145]) k.box(0.3, 0.05, 0.072, '#fff4e0', { at: [0.27, FLY + 0.075, z], r: 0.02, seg: 1, glow: 0.3 });
    k.box(0.22, 0.05, 0.08, '#fff4e0', { at: [0.0, FLY + 0.075, 0.25], rot: [0, -0.7, 0], r: 0.02, seg: 1, glow: 0.3 });
  });
}
function wheels(k: Kit, x: number, z: number, r: number, spin: boolean, pivot?: V3): void {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const at: V3 = [x * sx, r, z * sz];
    const p: PieceOptions = spin ? { part: Part.Wheel, pivot: at } : pivot ? { part: Part.Wheel, pivot } : {};
    k.tube(r, r, 0.24, '#26233d', { at, rot: [Math.PI / 2, 0, 0], seg: 10, ...p });
    k.tube(r * 0.5, r * 0.5, 0.26, '#d9d4cc', { at, rot: [Math.PI / 2, 0, 0], seg: 6, ...p });
  }
}
/** A small hatchback that turns end over end. */
function thrownCar(): UnitLook {
  const pivot: V3 = [0, 0.8, 0];
  const p = { part: Part.Wheel, pivot } as const;
  return look((k) => {
    k.box(2.9, 0.62, 1.42, '#e8a317', { at: [0, 0.66, 0], r: 0.22, ...p });
    k.box(1.65, 0.62, 1.22, '#f0b93c', { at: [-0.15, 1.16, 0], r: 0.24, ...p });
    k.box(1.72, 0.34, 1.06, '#3d405b', { at: [-0.15, 1.17, 0], r: 0.1, ...p });
    k.box(1.2, 0.34, 1.27, '#3d405b', { at: [-0.15, 1.17, 0], r: 0.1, ...p });
    k.box(2.98, 0.16, 1.3, '#3d405b', { at: [0, 0.48, 0], r: 0.06, ...p });
    k.mirror((s) => {
      k.box(0.1, 0.18, 0.3, '#fff4d6', { at: [1.43, 0.74, 0.44 * s], r: 0.05, glow: 1, ...p });
      k.box(0.1, 0.16, 0.24, '#ff9a3d', { at: [-1.43, 0.74, 0.48 * s], r: 0.05, glow: 0.8, ...p });
    });
    wheels(k, 0.92, 0.66, 0.34, false, pivot);
  });
}
function soundwave(): UnitLook {
  return look((k) => {
    for (const [x, r] of [[-0.25, 0.3], [0, 0.48], [0.25, 0.66]] as const) k.ring(r, 0.07, '#c3a8f7', { at: [x - r, FLY, 0], rot: [Math.PI / 2, 0, -0.9], arc: 1.8, glow: 0.6 });
  });
}
function planet(): UnitLook {
  return look((k) => {
    // Banded like a gas giant, ring nearly edge-on to the camera. Open, it turns into an eyeball.
    k.group({ at: [0, 0.6, 0], rot: [-0.55, 0, 0.38] }, () => {
      k.ball(0.4, '#5b6cf0', { seg: 14, glow: 0.3 });
      for (const [y, h, c] of [[0.2, 0.1, '#a9b6ff'], [-0.04, 0.09, '#3f4cc4'], [-0.24, 0.08, '#a9b6ff']] as const) {
        const r0 = Math.sqrt(0.415 ** 2 - (y - h / 2) ** 2);
        const r1 = Math.sqrt(0.415 ** 2 - (y + h / 2) ** 2);
        k.lathe([[r0, y - h / 2], [r1, y + h / 2]], c, { seg: 16, glow: 0.35 });
      }
      k.lathe([[0.54, -0.02], [0.68, -0.02], [0.68, 0.02], [0.54, 0.02], [0.54, -0.02]], '#ffc83d', { seg: 22, glow: 0.7 });
    });
  });
}
function claw(): UnitLook {
  return look((k) => {
    for (const z of [-0.22, 0, 0.22]) k.plate([[-0.45, -0.06], [0.1, -0.1], [0.5, 0.06], [0.05, 0.1], [-0.4, 0.06]], 0.08, '#fff1d6', { at: [0, FLY, z], bevel: 0.02, glow: 0.7 });
  });
}
function disc(): UnitLook {
  return look((k) => {
    k.lathe([[0.001, -0.04], [0.3, -0.045], [0.42, 0], [0.3, 0.05], [0.001, 0.06]], '#19a5a5', { at: [0, FLY, 0], seg: 16, glow: 0.4 });
    k.lathe([[0.3, 0.05], [0.42, 0.012], [0.42, -0.012], [0.3, 0.04]], '#a6fff2', { at: [0, FLY + 0.02, 0], seg: 16, glow: 0.9 });
    k.box(0.5, 0.05, 0.13, '#ffd23f', { at: [0, FLY + 0.055, 0], r: 0.02, glow: 0.7 });
    k.tube(0.1, 0.1, 0.08, INK, { at: [0, FLY + 0.07, 0], seg: 8 });
  });
}
/** A brass washing-line hook with a peg on it. */
function hook(): UnitLook {
  return look((k) => {
    k.ring(0.24, 0.075, '#f3c14b', { at: [0.1, FLY + 0.2, 0], rot: [Math.PI / 2, 0, -2.2], arc: 4.3, glow: 0.35 });
    k.box(0.42, 0.11, 0.11, '#f3c14b', { at: [-0.24, FLY + 0.2, 0], r: 0.05, glow: 0.35 });
    k.box(0.2, 0.36, 0.14, '#6aa8e8', { at: [-0.38, FLY + 0.12, 0], r: 0.05, glow: 0.3 });
  });
}
function star(): UnitLook {
  const pivot: V3 = [0, 0.6, 0];
  const p = { part: Part.Wheel, pivot } as const;
  return look((k) => {
    k.plate(starShape(5, 0.72, 0.36), 0.3, '#ffcf3a', { at: [0, 0.6, 0], bevel: 0.07, glow: 0.85, ...p });
    k.plate(starShape(5, 0.4, 0.2), 0.48, '#fff6c8', { at: [0, 0.6, 0], bevel: 0.03, glow: 1, ...p });
  });
}
function bolt(): UnitLook {
  return look((k) => {
    k.capsule(0.095, 0.42, '#7df0e0', { at: [0, FLY + 0.15, 0], rot: [0, 0, Math.PI / 2], glow: 0.9 });
    k.ball(0.12, '#ffffff', { at: [0.2, FLY + 0.15, 0], seg: 8, glow: 1 });
  });
}
/** Bigger than the person throwing it. */
function fist(): UnitLook {
  return look((k) => {
    const c = '#ffa02a';
    const y = 0.95;
    k.box(0.82, 0.86, 0.98, c, { at: [0, y, 0], r: 0.26, glow: 0.3 });
    for (const z of [-0.36, -0.12, 0.12, 0.36]) k.box(0.42, 0.44, 0.25, '#ffb950', { at: [0.4, y + 0.16, z], r: 0.11, glow: 0.35 });
    k.box(0.4, 0.27, 0.62, '#ffb950', { at: [0.42, y - 0.24, -0.1], r: 0.12, glow: 0.35 });
    k.tube(0.4, 0.46, 0.34, PAPER, { at: [-0.56, y, 0], rot: [0, 0, Math.PI / 2], seg: 14, glow: 0.4 });
    k.tube(0.32, 0.12, 0.7, '#ff7a12', { at: [-1.0, y, 0], rot: [0, 0, Math.PI / 2], seg: 10, glow: 0.5 });
  });
}
function scrap(): UnitLook {
  return look((k) => {
    k.tube(0.3, 0.3, 0.14, '#9aa7bf', { at: [0, FLY, 0], seg: 8 });
    for (let i = 0; i < 6; i++) k.box(0.18, 0.13, 0.15, '#9aa7bf', { at: [Math.cos(i * 1.047) * 0.34, FLY, Math.sin(i * 1.047) * 0.34], rot: [0, -i * 1.047, 0], r: 0.03, seg: 1 });
    k.tube(0.13, 0.13, 0.2, '#c07f50', { at: [0, FLY, 0], seg: 8 });
  });
}
function newspaper(): UnitLook {
  return look((k) => {
    k.capsule(0.145, 0.52, PAPER, { at: [0, FLY, 0], rot: [0, 0, Math.PI / 2], glow: 0.35 });
    k.tube(0.16, 0.16, 0.1, '#4a78c9', { at: [0.02, FLY, 0], rot: [0, 0, Math.PI / 2], seg: 9 });
    k.mirror((s) => k.tube(0.09, 0.09, 0.03, '#55506e', { at: [0.4 * s, FLY, 0], rot: [0, 0, Math.PI / 2], seg: 8 }));
  });
}
function umbrella(): UnitLook {
  return look((k) => {
    // Eight panels, two colours, so the spin can be seen from above.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = a + Math.PI / 4;
      const rim = 0.66;
      k.plate([[0, 0], [rim * Math.cos(0), 0], [rim * 0.93 * Math.cos(Math.PI / 8), rim * 0.93 * Math.sin(Math.PI / 8)], [rim * Math.cos(Math.PI / 4), rim * Math.sin(Math.PI / 4)]], 0.05, i % 2 ? '#ffe27a' : '#3f7fe0',
        { at: [0, FLY + 0.32, 0], rot: [-Math.PI / 2, 0, -b], glow: 0.35 });
    }
    k.cone(0.3, 0.2, '#3f7fe0', { at: [0, FLY + 0.42, 0], seg: 8, glow: 0.3 });
    k.ball(0.07, '#fff4d6', { at: [0, FLY + 0.55, 0], seg: 6, glow: 0.6 });
    k.capsule(0.035, 0.6, '#5a4a3a', { at: [0, FLY - 0.05, 0] });
  });
}
function seed(): UnitLook {
  return look((k) => {
    k.ball(0.15, '#7a5a3a', { at: [0, 0.13, 0], scale: [1.2, 0.8, 0.9], seg: 8 });
    k.mirror((s) => k.ball(0.11, '#4cb85f', { at: [0.04, 0.33, 0.1 * s], rot: [0.7 * s, 0, 0], scale: [0.55, 0.3, 1.2], seg: 6, glow: 0.3 }));
    k.capsule(0.022, 0.14, '#4cb85f', { at: [0.02, 0.25, 0] });
  });
}
function iceshard(): UnitLook {
  return look((k) => {
    k.gem(0.16, '#bfeeff', { at: [0, FLY, 0], scale: [2.4, 0.9, 0.9], glow: 0.55 });
    k.gem(0.09, '#ffffff', { at: [0.04, FLY + 0.07, 0], scale: [2.4, 0.9, 0.9], glow: 0.9 });
  });
}

// ---- hostile shots ---------------------------------------------------------

const HB = { glow: 1 } as const;
/** Red-pink body, cream heart. The shape says who threw it; the colours say do not touch. */
const hostile = (f: (k: Kit) => void): UnitLook => look(f);

const HOSTILE: Record<Extract<ShotKind, `e_${string}`>, () => UnitLook> = {
  e_letter: () => hostile((k) => {
    k.box(0.72, 0.14, 0.5, HOT, { at: [0, FLY, 0], r: 0.05, seg: 1, ...HB });
    k.plate([[-0.3, 0.19], [0, -0.05], [0.3, 0.19]], 0.05, CORE, { at: [0, FLY + 0.07, 0], rot: FLAT, ...HB });
    k.tube(0.09, 0.09, 0.06, CORE, { at: [0, FLY + 0.08, 0.13], seg: 8, ...HB });
  }),
  e_key: () => hostile((k) => {
    k.ring(0.2, 0.085, HOT, { at: [-0.22, FLY, 0], rot: [Math.PI / 2, 0, 0], ...HB });
    k.ball(0.14, CORE, { at: [-0.22, FLY, 0], scale: [1, 0.6, 1], seg: 8, ...HB });
    k.box(0.5, 0.13, 0.15, HOT, { at: [0.22, FLY, 0], r: 0.04, seg: 1, ...HB });
    k.box(0.12, 0.13, 0.2, HOT, { at: [0.26, FLY, 0.13], r: 0.03, seg: 1, ...HB });
    k.box(0.12, 0.13, 0.26, HOT, { at: [0.43, FLY, 0.15], r: 0.03, seg: 1, ...HB });
  }),
  e_light: () => hostile((k) => {
    k.lathe([[0.001, -0.1], [0.3, -0.1], [0.36, 0], [0.3, 0.1], [0.2, 0.12]], HOT, { at: [0, FLY, 0], ...HB });
    k.ball(0.22, CORE, { at: [0, FLY + 0.06, 0], scale: [1, 0.7, 1], seg: 10, ...HB });
  }),
  e_staple: () => hostile((k) => {
    k.box(0.15, 0.15, 0.66, HOT, { at: [-0.1, FLY, 0], r: 0.04, seg: 1, ...HB });
    k.mirror((s) => k.box(0.4, 0.15, 0.15, HOT, { at: [0.12, FLY, 0.26 * s], r: 0.04, seg: 1, ...HB }));
    k.box(0.07, 0.17, 0.46, CORE, { at: [-0.1, FLY + 0.01, 0], r: 0.02, seg: 1, ...HB });
  }),
  e_paper: () => hostile((k) => {
    k.gem(0.33, HOT, { at: [0, FLY, 0], scale: [1, 0.75, 1], ...HB });
    k.gem(0.21, CORE, { at: [0, FLY + 0.13, 0], rot: [0.4, 0.3, 0], ...HB });
  }),
  e_ball: () => hostile((k) => {
    k.ball(0.32, HOT, { at: [0, FLY, 0], seg: 12, ...HB });
    k.plate(starShape(5, 0.2, 0.1), 0.06, CORE, { at: [0, FLY + 0.31, 0], rot: FLAT, ...HB });
    k.lathe([[0.3, -0.05], [0.335, 0], [0.3, 0.05]], CORE, { at: [0, FLY - 0.02, 0], ...HB });
  }),
  e_prize: () => hostile((k) => {
    k.box(0.52, 0.42, 0.52, HOT, { at: [0, FLY, 0], r: 0.07, seg: 1, ...HB });
    k.box(0.54, 0.44, 0.13, CORE, { at: [0, FLY, 0], r: 0.02, seg: 1, ...HB });
    k.box(0.13, 0.44, 0.54, CORE, { at: [0, FLY, 0], r: 0.02, seg: 1, ...HB });
    k.mirror((s) => k.ball(0.12, CORE, { at: [0, FLY + 0.27, 0.12 * s], scale: [0.7, 0.6, 1.1], seg: 7, ...HB }));
  }),
  e_brick: () => hostile((k) => {
    k.box(0.7, 0.32, 0.42, HOT, { at: [0, FLY, 0], r: 0.05, seg: 1, ...HB });
    k.mirror((s) => k.tube(0.1, 0.1, 0.34, CORE, { at: [0.17 * s, FLY + 0.01, 0], seg: 8, ...HB }));
  }),
  e_tyre: () => hostile((k) => {
    k.ring(0.29, 0.14, HOT, { at: [0, FLY, 0], rot: [Math.PI / 2, 0, 0], ...HB });
    k.tube(0.17, 0.17, 0.14, CORE, { at: [0, FLY, 0], seg: 10, ...HB });
    for (let i = 0; i < 6; i++) k.box(0.1, 0.24, 0.1, HOT, { at: [Math.cos(i * 1.047) * 0.42, FLY, Math.sin(i * 1.047) * 0.42], rot: [0, -i * 1.047, 0], r: 0.02, seg: 1, ...HB });
  }),
};

export function shotLooks(): Record<ShotKind, UnitLook> {
  return {
    afterimage: afterimage(), stopsign: stopsign(), car: thrownCar(), soundwave: soundwave(), planet: planet(), claw: claw(), disc: disc(), hook: hook(),
    star: star(), drone_bolt: bolt(), fist: fist(), scrap: scrap(), newspaper: newspaper(), umbrella: umbrella(), seed: seed(), iceshard: iceshard(),
    e_letter: HOSTILE.e_letter(), e_key: HOSTILE.e_key(), e_light: HOSTILE.e_light(), e_staple: HOSTILE.e_staple(), e_paper: HOSTILE.e_paper(),
    e_ball: HOSTILE.e_ball(), e_prize: HOSTILE.e_prize(), e_brick: HOSTILE.e_brick(), e_tyre: HOSTILE.e_tyre(),
  };
}

// ---- pickups ---------------------------------------------------------------

/** Pickups face +x and lean back, so their front looks up at the camera when turned towards it. */
const LEAN: V3 = [0, Math.PI / 2, 0];
const badge = (k: Kit, y: number, f: () => void): void => { k.group({ at: [0, y, 0], rot: [0, 0, 0.62] }, f); };

/** Experience is enamel pin badges: a round one, a shield, and the big star nobody gives you at work. */
const pinRound = (): UnitLook => look((k) => badge(k, 0.3, () => {
  k.plate(poly(12, 0.21), 0.09, '#fff4d6', { rot: LEAN, glow: 0.5 });
  k.plate(poly(12, 0.16), 0.13, '#35d6b4', { rot: LEAN, glow: 0.75 });
}));
const pinShield = (): UnitLook => look((k) => badge(k, 0.4, () => {
  k.plate([[-0.29, 0.27], [0, 0.35], [0.29, 0.27], [0.27, -0.08], [0, -0.38], [-0.27, -0.08]], 0.11, '#fff4d6', { rot: LEAN, bevel: 0.02, glow: 0.5 });
  k.plate([[-0.2, 0.19], [0, 0.25], [0.2, 0.19], [0.18, -0.05], [0, -0.26], [-0.18, -0.05]], 0.2, '#3f93ff', { rot: LEAN, glow: 0.7 });
  k.box(0.05, 0.09, 0.26, '#fff4d6', { at: [0.1, 0.04, 0], r: 0.02, seg: 1, glow: 0.8 });
}));
const pinStar = (): UnitLook => look((k) => badge(k, 0.58, () => {
  k.plate(starShape(6, 0.56, 0.36), 0.13, '#fff4d6', { rot: LEAN, bevel: 0.03, glow: 0.6 });
  k.plate(starShape(6, 0.42, 0.27), 0.26, '#9a6bff', { rot: LEAN, glow: 0.7 });
  k.plate(poly(12, 0.17), 0.34, '#ffe27a', { rot: LEAN, glow: 0.95 });
}));

export function pickupLooks(): Record<PickupKind, UnitLook> {
  return {
    xp1: pinRound(), xp2: pinShield(), xp3: pinStar(),
    coin: look((k) => badge(k, 0.32, () => {
      k.tube(0.24, 0.24, 0.1, '#ffc83d', { rot: [0, 0, Math.PI / 2], seg: 14, glow: 0.55 });
      k.tube(0.16, 0.16, 0.13, '#e09a1f', { rot: [0, 0, Math.PI / 2], seg: 14, glow: 0.45 });
      k.box(0.06, 0.18, 0.07, '#fff0b0', { at: [0.05, 0, 0], r: 0.02, seg: 1, glow: 0.8 });
    })),
    // A brown wage envelope with notes sticking out.
    cash: look((k) => badge(k, 0.42, () => {
      k.box(0.08, 0.34, 0.62, '#8fd08a', { at: [0.01, 0.2, 0.02], rot: [0.07, 0, 0], r: 0.02, seg: 1, glow: 0.5 });
      k.box(0.14, 0.46, 0.72, '#d9a765', { at: [0, -0.05, 0], r: 0.04, glow: 0.35 });
      k.box(0.16, 0.12, 0.34, PAPER, { at: [0.01, -0.06, 0], r: 0.02, seg: 1, glow: 0.6 });
    })),
    // A triangle sandwich in its box.
    food: look((k) => {
      k.plate([[-0.38, 0], [0.38, 0], [0, 0.52]], 0.16, '#e9c48a', { at: [0, 0.12, 0.17], glow: 0.3 });
      k.plate([[-0.34, 0], [0.34, 0], [0, 0.47]], 0.12, '#7ec45a', { at: [0, 0.14, 0.04], glow: 0.45 });
      k.plate([[-0.35, 0], [0.35, 0], [0, 0.48]], 0.08, '#ffd86a', { at: [0, 0.13, -0.05], glow: 0.5 });
      k.plate([[-0.38, 0], [0.38, 0], [0, 0.52]], 0.16, '#e9c48a', { at: [0, 0.12, -0.17], glow: 0.3 });
      k.box(0.86, 0.1, 0.6, PAPER, { at: [0, 0.08, 0], r: 0.03, glow: 0.4 });
    }),
    magnet: look((k) => badge(k, 0.5, () => {
      k.ring(0.25, 0.1, '#3f93ff', { rot: [0, Math.PI / 2, 0], arc: Math.PI, glow: 0.4 });
      k.mirror((s) => {
        k.box(0.2, 0.2, 0.2, '#3f93ff', { at: [0, -0.09, 0.25 * s], r: 0.03, seg: 1, glow: 0.4 });
        k.box(0.21, 0.15, 0.21, PAPER, { at: [0, -0.25, 0.25 * s], r: 0.03, seg: 1, glow: 0.7 });
      });
    })),
    coffee: look((k) => {
      k.tube(0.25, 0.18, 0.5, PAPER, { at: [0, 0.29, 0], seg: 12, glow: 0.4 });
      k.tube(0.245, 0.215, 0.22, '#b27a48', { at: [0, 0.3, 0], scale: 1.04, seg: 12, glow: 0.2 });
      k.tube(0.24, 0.28, 0.09, '#5a4a7a', { at: [0, 0.57, 0], seg: 12, glow: 0.2 });
      k.box(0.08, 0.05, 0.12, INK, { at: [0.12, 0.62, 0], r: 0.02, seg: 1 });
    }),
    // A lost-property box, taped shut.
    chest: look((k) => {
      k.box(1.0, 0.62, 0.8, '#c78a4e', { at: [0, 0.35, 0], r: 0.05, glow: 0.2 });
      k.box(1.06, 0.2, 0.86, '#dba463', { at: [0, 0.68, 0], r: 0.05, glow: 0.25 });
      k.box(0.22, 0.86, 0.9, '#ffd23f', { at: [0, 0.39, 0], r: 0.03, glow: 0.6 });
      k.plate(starShape(5, 0.2, 0.1), 0.06, PAPER, { at: [0, 0.82, 0], rot: FLAT, glow: 0.9 });
      k.mirror((s) => k.box(0.3, 0.1, 0.05, '#6a4427', { at: [0.32, 0.45, 0.41 * s], r: 0.02, seg: 1 }));
    }),
  };
}

// ---- allies ----------------------------------------------------------------

interface Person { height: number; wide: number; top: string; legs: string; skin: string; hair: string; shoes: string }
/** Civilians and staff: the hero proportions with quieter clothes. */
function person(k: Kit, p: Person): void {
  const s0 = p.height / 1.8;
  const w = p.wide;
  k.group({ scale: s0 }, () => {
    k.mirror((s) => {
      const part = s < 0 ? Part.LegL : Part.LegR;
      const pivot: V3 = [0, 0.62 * s0, 0.14 * w * s * s0];
      k.capsule(0.11 * w, 0.26, p.legs, { at: [0, 0.4, 0.14 * w * s], part, pivot });
      k.box(0.32, 0.17, 0.2, p.shoes, { at: [0.05, 0.09, 0.14 * w * s], r: 0.07, part, pivot });
      const arm = s < 0 ? Part.ArmL : Part.ArmR;
      const sh: V3 = [0, 1.12 * s0, 0.32 * w * s * s0];
      k.capsule(0.09 * w, 0.24, p.top, { at: [0.02, 0.93, 0.36 * w * s], rot: [0.16 * s, 0, 0.1], part: arm, pivot: sh });
      k.ball(0.115, p.skin, { at: [0.05, 0.7, 0.4 * w * s], seg: 8, part: arm, pivot: sh });
    });
    k.lathe([[0.001, 0.5], [0.21, 0.5], [0.25, 0.75], [0.27, 1.02], [0.24, 1.16], [0.1, 1.22], [0.001, 1.22]], p.top, { scale: [0.85 * w, 1, 1.12 * w], seg: 12 });
    k.ball(0.29, p.skin, { at: [0.02, 1.48, 0], part: Part.Head, pivot: [0, 1.2 * s0, 0], seg: 12 });
    k.mirror((s) => k.box(0.04, 0.09, 0.055, INK, { at: [0.295, 1.5, 0.1 * s], r: 0.02, seg: 1, part: Part.Head, pivot: [0, 1.2 * s0, 0] }));
    k.ball(0.305, p.hair, { at: [-0.045, 1.55, 0], scale: [0.98, 0.86, 1.02], part: Part.Head, pivot: [0, 1.2 * s0, 0], seg: 12 });
  });
}
const headOf = (h: number): PieceOptions => ({ part: Part.Head, pivot: [0, 1.2 * (h / 1.8), 0] });

/** Dot. Works the door. Has never raised her voice, or needed to. */
function dot(): UnitLook {
  const h = 2.25;
  return look((k) => {
    person(k, { height: h, wide: 1.55, top: '#2b2946', legs: '#211f38', skin: '#b8805a', hair: '#d9d6e2', shoes: '#15132a' });
    const o = headOf(h);
    k.ball(0.17, '#d9d6e2', { at: [-0.16, 2.24, 0], seg: 8, ...o });
    k.box(0.12, 0.13, 0.54, '#15132a', { at: [0.32, 1.89, 0], r: 0.04, ...o });
    k.box(0.05, 0.05, 0.06, '#35d6b4', { at: [0.1, 1.82, 0.38], r: 0.02, seg: 1, glow: 1, ...o });
    k.plate([[-0.12, 0.2], [0.12, 0.2], [0.05, -0.22], [-0.05, -0.22]], 0.05, PAPER, { at: [0.35, 1.2, 0], rot: [0, Math.PI / 2, 0], glow: 0.2 });
    k.box(0.06, 0.12, 0.17, '#ffc83d', { at: [0.36, 1.12, 0.26], r: 0.02, seg: 1, glow: 0.6 });
    k.box(0.75, 0.12, 0.92, '#1f8a8a', { at: [0, 0.78, 0], r: 0.05 });
  }, { ...WALK, leg: 0.6, arm: 0.5, sway: 0.06, lean: 0.08 });
}
const civilians: readonly (() => UnitLook)[] = [
  // Off to the late shift, tote bag and all.
  () => look((k) => {
    person(k, { height: 1.72, wide: 1, top: '#5fa8c9', legs: '#4a4a70', skin: '#e3b08a', hair: '#7a4a2c', shoes: PAPER });
    k.box(0.12, 0.38, 0.36, '#f0d9a8', { at: [-0.05, 0.72, 0.52], r: 0.04 });
    k.ball(0.16, '#7a4a2c', { at: [-0.3, 1.52, 0], scale: [0.8, 1.3, 0.8], seg: 8, ...headOf(1.72) });
  }, WALK),
  // Pyjamas, dressing gown, came down to see what the noise was.
  () => look((k) => {
    person(k, { height: 1.78, wide: 1.15, top: '#c9a2d8', legs: '#e8e2f0', skin: '#8d5a3a', hair: '#3a3048', shoes: '#c9a2d8' });
    k.box(0.4, 0.1, 0.72, PAPER, { at: [0, 0.8, 0], r: 0.04 });
    k.box(0.1, 0.34, 0.08, PAPER, { at: [0.22, 0.66, 0.05], r: 0.03, seg: 1 });
    k.tube(0.09, 0.075, 0.15, PAPER, { at: [0.17, 0.72, 0.45], seg: 8, part: Part.ArmR, pivot: [0, 1.1, 0.36] });
  }, WALK),
  // Bobble hat, short, holding on to it.
  () => look((k) => {
    person(k, { height: 1.45, wide: 1.05, top: '#7fb069', legs: '#5a4a68', skin: '#f0c4a0', hair: '#ffb04a', shoes: '#4a3a50' });
    const o = headOf(1.45);
    k.tube(0.24, 0.27, 0.13, PAPER, { at: [-0.02, 1.33, 0], rot: [0, 0, 0.14], seg: 12, ...o });
    k.ball(0.1, PAPER, { at: [-0.06, 1.56, 0], seg: 8, ...o });
    k.box(0.3, 0.12, 0.42, '#ffb04a', { at: [0.02, 0.96, 0], r: 0.05 });
  }, WALK),
];
function drone(): UnitLook {
  return look((k) => {
    const f = { part: Part.Float } as const;
    k.box(0.44, 0.24, 0.4, '#8ff5e6', { at: [0, 0.2, 0], r: 0.11, glow: 0.25, ...f });
    k.box(0.12, 0.13, 0.26, INK, { at: [0.2, 0.2, 0], r: 0.05, ...f });
    k.ball(0.06, '#fff4d6', { at: [0.27, 0.2, 0], seg: 7, glow: 1, ...f });
    k.box(0.3, 0.07, 0.42, '#ffd23f', { at: [-0.05, 0.32, 0], r: 0.03, glow: 0.3, ...f });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      k.box(0.24, 0.05, 0.06, '#2b8fb0', { at: [0.22 * sx, 0.24, 0.24 * sz], rot: [0, -0.78 * sx * sz, 0], r: 0.02, seg: 1 });
      const c: V3 = [0.32 * sx, 0.33, 0.34 * sz];
      k.box(0.36, 0.025, 0.06, PAPER, { at: c, r: 0.01, seg: 1, part: Part.Spin, pivot: c, glow: 0.3 });
    }
  });
}
/** Rolling vehicles. Wheels turn with distance. */
function getawayVan(): UnitLook {
  return look((k) => {
    k.box(3.1, 1.72, 1.94, '#57607f', { at: [-0.62, 1.24, 0], r: 0.2 });
    k.box(1.5, 1.1, 1.86, '#6d7796', { at: [1.45, 0.92, 0], r: 0.24 });
    k.box(0.75, 0.62, 1.66, '#1e1c36', { at: [1.12, 1.56, 0], rot: [0, 0, 0.42], r: 0.14 });
    k.box(4.5, 0.24, 1.98, '#2b2946', { at: [0, 0.5, 0], r: 0.08 });
    k.box(3.12, 0.26, 1.98, '#ffc83d', { at: [-0.62, 1.12, 0], r: 0.03 });
    // Doors burst open, sacks of wages showing.
    k.mirror((s) => k.box(0.08, 1.3, 0.9, '#6d7796', { at: [-2.42, 1.3, 1.12 * s], rot: [0, 0.65 * s, 0], r: 0.03 }));
    k.ball(0.42, '#e8d9a8', { at: [-2.05, 1.0, 0.35], seg: 9 });
    k.ball(0.36, '#d8c690', { at: [-2.12, 0.95, -0.4], seg: 9 });
    k.ball(0.38, '#e8d9a8', { at: [-0.9, 2.24, 0.1], scale: [1.2, 0.8, 1], seg: 9 });
    k.mirror((s) => k.box(0.1, 0.22, 0.34, '#fff4d6', { at: [2.18, 0.86, 0.6 * s], r: 0.05, glow: 1 }));
    wheels(k, 1.42, 0.92, 0.42, true);
  }, { ...STILL, lean: 0.03, bob: 0.03, stride: 0.6 });
}
function taxi(): UnitLook {
  return look((k) => {
    k.box(3.7, 0.68, 1.68, '#ffc21f', { at: [0, 0.72, 0], r: 0.24 });
    k.box(2.0, 0.66, 1.46, '#ffd04a', { at: [-0.2, 1.28, 0], r: 0.26 });
    k.box(2.08, 0.38, 1.26, INK, { at: [-0.2, 1.29, 0], r: 0.12 });
    k.box(1.5, 0.38, 1.52, INK, { at: [-0.2, 1.29, 0], r: 0.12 });
    k.box(3.76, 0.18, 1.56, INK, { at: [0, 0.48, 0], r: 0.06 });
    k.mirror((s) => { for (let i = 0; i < 7; i++) k.box(0.19, 0.12, 0.06, i % 2 ? PAPER : INK, { at: [-0.78 + i * 0.2, 0.84, 0.83 * s], r: 0.01, seg: 1 }); });
    k.box(0.36, 0.24, 0.7, '#fff4d6', { at: [-0.2, 1.72, 0], r: 0.07, glow: 1 });
    k.mirror((s) => {
      k.box(0.1, 0.22, 0.34, '#fff4d6', { at: [1.83, 0.8, 0.52 * s], r: 0.06, glow: 1 });
      k.box(0.1, 0.16, 0.3, '#ff9a3d', { at: [-1.83, 0.8, 0.54 * s], r: 0.05, glow: 0.9 });
    });
    wheels(k, 1.18, 0.78, 0.38, true);
  }, { ...STILL, lean: 0.05, bob: 0.03, stride: 0.6 });
}
/** It has been up there for twenty minutes and is not sorry. */
function treecat(): UnitLook {
  return look((k) => {
    const fur = '#ffb866';
    const o = { part: Part.Head, pivot: [0.08, 0.5, 0] } as const;
    k.ball(0.3, fur, { at: [-0.05, 0.3, 0], scale: [0.95, 1.05, 0.85], seg: 10 });
    k.ball(0.19, PAPER, { at: [0.12, 0.27, 0], scale: [0.8, 1, 0.8], seg: 8 });
    k.ball(0.26, fur, { at: [0.1, 0.72, 0], scale: [0.95, 0.88, 1.08], seg: 12, ...o });
    k.mirror((s) => {
      k.cone(0.1, 0.2, fur, { at: [0.08, 0.98, 0.16 * s], rot: [0.25 * s, 0, 0], seg: 4, ...o });
      k.ball(0.055, '#9ff5dc', { at: [0.31, 0.75, 0.1 * s], seg: 6, glow: 1, ...o });
      k.ball(0.08, PAPER, { at: [0.2, 0.07, 0.1 * s], seg: 6 });
    });
    k.capsule(0.06, 0.42, fur, { at: [-0.34, 0.12, 0.12], rot: [0.5, 0, 0.5], part: Part.Cloth, pivot: [-0.25, 0.3, 0.05] });
  });
}
export function allyLooks(): Record<AllyLookKey, UnitLook> {
  return {
    drone: drone(), bodyguard: dot(), 'civilian:0': civilians[0](), 'civilian:1': civilians[1](), 'civilian:2': civilians[2](),
    van: getawayVan(), taxi: taxi(), treecat: treecat(),
  };
}

/** The thing standing in the middle of each objective ring. */
export function objectiveLooks(): Record<ObjectiveLookKey, UnitLook> {
  return {
    o_bomb: look((k) => {
      // A gift-wrapped alarm clock with far too much enthusiasm.
      k.box(0.9, 0.5, 0.7, '#d8b27a', { at: [0, 0.28, 0], r: 0.06 });
      for (const z of [-0.18, 0, 0.18]) k.tube(0.1, 0.1, 0.8, '#ff9a3d', { at: [0, 0.6, z], rot: [0, 0, Math.PI / 2], seg: 8 });
      k.tube(0.3, 0.3, 0.12, PAPER, { at: [0, 0.76, 0], seg: 14, glow: 0.7 });
      k.box(0.2, 0.05, 0.05, INK, { at: [0.08, 0.84, 0], r: 0.01, seg: 1 });
      k.box(0.05, 0.05, 0.16, INK, { at: [0, 0.84, 0.06], r: 0.01, seg: 1 });
      k.mirror((s) => k.ball(0.12, '#ffc83d', { at: [-0.2, 0.86, 0.2 * s], seg: 8 }));
    }),
    o_generator: look((k) => {
      k.box(1.9, 1.1, 1.1, '#1f8a8a', { at: [0, 0.75, 0], r: 0.12 });
      k.box(2.05, 0.16, 1.2, '#2b2946', { at: [0, 0.16, 0], r: 0.05 });
      k.box(0.7, 0.62, 1.16, '#ffc83d', { at: [0.45, 0.8, 0], r: 0.06 });
      k.plate([[-0.05, 0.26], [0.14, 0.26], [0.04, 0.05], [0.16, 0.05], [-0.1, -0.28], [-0.01, -0.04], [-0.13, -0.04]], 0.05, INK, { at: [0.45, 0.8, 0.6] });
      for (const x of [-0.75, -0.55, -0.35]) k.box(0.08, 0.6, 1.14, '#14605f', { at: [x, 0.78, 0], r: 0.02, seg: 1 });
      k.tube(0.11, 0.11, 0.5, '#8f96a8', { at: [-0.7, 1.5, -0.3], seg: 8 });
      k.ball(0.12, '#9ff5dc', { at: [0.45, 1.36, 0], seg: 8, glow: 1 });
      k.box(1.3, 0.1, 0.1, '#8f96a8', { at: [0, 1.4, 0.4], r: 0.04, seg: 1 });
    }),
    o_errand: look((k) => {
      // The boss's desk phone on a folding table, ringing.
      k.box(1.2, 0.09, 0.85, '#a97c50', { at: [0, 0.8, 0], r: 0.03 });
      k.mirror((s) => { k.capsule(0.045, 0.72, '#5b5670', { at: [0.42, 0.4, 0.3 * s], rot: [0, 0, 0.2] }); k.capsule(0.045, 0.72, '#5b5670', { at: [-0.42, 0.4, 0.3 * s], rot: [0, 0, -0.2] }); });
      k.box(0.5, 0.18, 0.44, '#2fb5a8', { at: [0.15, 0.94, 0], r: 0.07, glow: 0.2 });
      k.capsule(0.075, 0.36, '#2fb5a8', { at: [0.05, 1.12, 0], rot: [Math.PI / 2, 0, 0], glow: 0.2 });
      k.box(0.2, 0.04, 0.22, PAPER, { at: [0.26, 1.035, 0], r: 0.01, seg: 1, glow: 0.5 });
      k.box(0.32, 0.14, 0.42, PAPER, { at: [-0.36, 0.9, 0.05], r: 0.02, seg: 1 });
      k.tube(0.09, 0.07, 0.2, '#ffc83d', { at: [-0.36, 0.95, -0.3], seg: 8 });
    }),
    o_tree: look((k) => {
      k.tube(0.16, 0.27, 2.0, '#8a5d3b', { at: [0, 1.0, 0], seg: 9 });
      k.group({ at: [0.5, 1.78, 0.4], rot: [0, -0.67, 0] }, () => { k.capsule(0.1, 1.15, '#8a5d3b', { rot: [0, 0, Math.PI / 2 - 0.12] }); });
      k.gem(1.0, '#3f9a5a', { at: [-0.4, 3.05, -0.5], detail: 1, scale: [1.1, 0.85, 1] });
      k.gem(0.75, '#4fb068', { at: [0.45, 3.45, -0.8], detail: 1, scale: [1.1, 0.8, 1] });
      k.gem(0.6, '#4fb068', { at: [-0.9, 2.55, 0.35], detail: 1, scale: [1.1, 0.8, 1] });
      k.box(1.3, 0.22, 1.3, '#9aa0b4', { at: [0, 0.1, 0], r: 0.06 });
    }),
    o_booth: look((k) => {
      k.box(1.0, 2.2, 1.0, '#1f8a8a', { at: [0, 1.15, 0], r: 0.08 });
      k.box(0.7, 1.5, 1.04, '#bfe8e0', { at: [0, 1.2, 0], r: 0.04, glow: 0.5 });
      k.box(1.1, 0.24, 1.1, '#ffc83d', { at: [0, 2.3, 0], r: 0.06, glow: 0.3 });
    }),
  };
}
