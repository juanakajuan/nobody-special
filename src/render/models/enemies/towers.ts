import { Part } from '../../kit';
import type { UnitLook } from '../../units';
import { Toy } from './toy';

/** The Towers: navy, grey and cold white. */
const navy = '#435690';
const night = '#2a3350';
const grey = '#7d8798';
const steel = '#a9b4c2';
const shirt = '#c3cddb';
const skin = '#a98d86';
const cold = '#e4fbff';
const card = '#8c7a68';

export function intern(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.5, gap: 0.1, r: 0.07, color: night, shoe: grey, size: [0.29, 0.13, 0.16] });
  k.lathe([[0.001, 0.46], [0.17, 0.46], [0.2, 0.66], [0.2, 0.86], [0.08, 0.97], [0.001, 0.97]], '#8f9db4', { seg: 8 });
  const head = { part: Part.Head, pivot: [0, 0.95, 0] as const };
  k.blob([0.24, 0.23, 0.24], skin, { at: [0.04, 1.2, 0], seg: 8, ...head });
  k.blob([0.26, 0.2, 0.27], night, { at: [-0.04, 1.32, 0], seg: 7, ...head });
  // Slept on it, at the desk.
  k.block(0.22, 0.12, 0.3, night, { at: [0.17, 1.41, 0.06], rot: [0.25, 0.3, -0.35], r: 0.05, ...head });
  k.blob([0.13, 0.1, 0.15], night, { at: [-0.16, 1.47, -0.08], ...head });
  k.mirror((s) => k.bit(0.04, 0.08, 0.06, night, { at: [0.27, 1.2, 0.09 * s], ...head }));
  // Carrying everybody's everything.
  k.mirror((s) => {
    k.limb([0, 0.84, 0.21 * s], [0.12, 0.6, 0.25 * s], 0.065, 0.06, '#8f9db4');
    k.limb([0.12, 0.6, 0.25 * s], [0.34, 0.58, 0.18 * s], 0.06, 0.055, skin);
  });
  k.block(0.32, 0.17, 0.42, steel, { at: [0.36, 0.7, 0], r: 0.02 });
  k.block(0.32, 0.12, 0.42, navy, { at: [0.35, 0.845, 0.02], rot: [0, 0.15, 0], r: 0.02 });
  k.block(0.31, 0.13, 0.4, shirt, { at: [0.37, 0.97, -0.02], rot: [0, -0.12, 0], r: 0.02 });
  k.tube(0.075, 0.055, 0.18, cold, { at: [0.38, 1.12, 0.08], seg: 7, glow: 0.9 });
  k.tube(0.08, 0.08, 0.035, card, { at: [0.38, 1.22, 0.08], seg: 7 });
  k.drape(0.24, 0.34, shirt, [-0.2, 0.92, -0.05], { thick: 0.025, tilt: 0.3 });
  k.drape(0.05, 0.34, navy, [-0.18, 0.95, 0.1], { thick: 0.03 });
  return { geometry: k.build(), gait: { leg: 1.05, arm: 0, bob: 0.09, lean: 0.16, stride: 0.85, sway: 0.08 } };
}

/** Shoulders first, person later. */
export function suit(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.72, gap: 0.14, r: 0.12, color: night, shoe: '#171c2e', size: [0.38, 0.14, 0.18] });
  k.block(0.42, 0.88, 0.54, navy, { at: [0, 1.08, 0], r: 0.1, taper: [1.1, 1.75] });
  k.plate([[-0.14, 0.2], [0.14, 0.2], [0, -0.26]], 0.04, shirt, { at: [0.225, 1.28, 0], rot: [0, Math.PI / 2, 0] });
  k.plate([[-0.035, 0.16], [0.035, 0.16], [0.06, -0.24], [0, -0.32], [-0.06, -0.24]], 0.05, '#58c7dd', { at: [0.25, 1.3, 0], rot: [0, Math.PI / 2, 0], glow: 0.8 });
  const head = { part: Part.Head, pivot: [0, 1.5, 0] as const };
  k.block(0.32, 0.34, 0.3, skin, { at: [0.05, 1.66, 0], r: 0.09, ...head });
  k.block(0.34, 0.14, 0.32, night, { at: [0.01, 1.83, 0], r: 0.06, taper: [0.9, 0.85], ...head });
  k.bit(0.06, 0.08, 0.28, '#171c2e', { at: [0.2, 1.7, 0], ...head });
  k.arms({ y: 1.38, z: 0.47, r: 0.12, drop: 0.6, reach: 0.06, splay: 0.02, color: navy, hand: skin, fist: 0.11 });
  const hand = { part: Part.ArmR, pivot: [0, 1.38, 0.47] as const };
  k.block(0.62, 0.42, 0.17, '#5e5660', { at: [0.06, 0.48, 0.52], r: 0.04, ...hand });
  k.bit(0.64, 0.04, 0.18, steel, { at: [0.06, 0.55, 0.52], ...hand });
  return { geometry: k.build(), gait: { leg: 0.6, arm: 0.55, bob: 0.05, lean: 0.06, stride: 0.6, sway: 0.04 } };
}

export function drone(): UnitLook {
  const k = new Toy();
  k.block(0.5, 0.17, 0.38, navy, { at: [0, 1.98, 0], r: 0.07 });
  k.blob([0.11, 0.1, 0.12], cold, { at: [0.26, 1.94, 0], glow: 1 });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    const hub = [0.36 * x, 2.08, 0.4 * z] as const;
    k.limb([0.12 * x, 1.99, 0.12 * z], [hub[0], 2.0, hub[2]], 0.04, 0.035, grey, { seg: 5 });
    k.tube(0.05, 0.06, 0.13, night, { at: [hub[0], 2.04, hub[2]], seg: 6 });
    k.bit(0.58, 0.02, 0.07, steel, { at: [hub[0], 2.13, hub[2]], rot: [0, x * z * 0.6, 0], part: Part.Spin, pivot: hub });
  }
  // The parcel. Handle with whatever.
  const swing = { part: Part.Head, pivot: [0, 1.95, 0] as const };
  k.mirror((s) => k.limb([0, 1.92, 0.12 * s], [0, 1.66, 0.2 * s], 0.025, 0.025, night, { seg: 4, ...swing }));
  k.block(0.56, 0.44, 0.52, card, { at: [0, 1.46, 0], r: 0.03, ...swing });
  k.bit(0.575, 0.45, 0.1, '#b7a58c', { at: [0, 1.46, 0], ...swing });
  k.bit(0.02, 0.14, 0.17, cold, { at: [0.285, 1.52, 0.15], ...swing });
  return { geometry: k.build(), gait: { leg: 0, arm: 0, bob: 0.1, lean: 0.12, stride: 0.22, sway: 0.05 } };
}

export function stapler(): UnitLook {
  const k = new Toy();
  for (const [x, z] of [[0.34, -0.2], [0.34, 0.2], [-0.36, -0.2], [-0.36, 0.2]] as const) {
    const move = { part: x * z > 0 ? Part.LegR : Part.LegL, pivot: [x, 0.3, z] as const };
    k.limb([x, 0.34, z], [x, 0.08, z], 0.055, 0.05, night, move);
    k.bit(0.18, 0.09, 0.13, night, { at: [x + 0.03, 0.045, z], ...move });
  }
  k.block(1.3, 0.12, 0.48, night, { at: [0.02, 0.36, 0], r: 0.045 });
  k.bit(0.26, 0.05, 0.3, steel, { at: [0.46, 0.44, 0] });
  k.block(0.26, 0.36, 0.4, night, { at: [-0.5, 0.52, 0], r: 0.08 });
  const hinge = [-0.52, 0.6, 0] as const;
  const top = { part: Part.Jaw, pivot: hinge };
  k.group({ at: hinge, rot: [0, 0, 0.26] }, () => {
    k.block(1.1, 0.12, 0.3, steel, { at: [0.56, -0.01, 0], r: 0.03, ...top });
    k.block(1.24, 0.24, 0.46, navy, { at: [0.54, 0.15, 0], r: 0.1, taper: [0.9, 0.78], ...top });
    k.bit(0.05, 0.1, 0.26, night, { at: [1.13, 0.02, 0], ...top });
    // One staple, ready.
    k.bit(0.05, 0.05, 0.3, cold, { at: [1.1, -0.09, 0], glow: 1, ...top });
    k.mirror((s) => {
      k.bit(0.05, 0.15, 0.05, cold, { at: [1.1, -0.16, 0.13 * s], glow: 1, ...top });
      k.blob([0.09, 0.1, 0.05], shirt, { at: [0.86, 0.24, 0.2 * s], ...top });
      k.bit(0.07, 0.07, 0.04, night, { at: [0.89, 0.24, 0.245 * s], ...top });
      k.block(0.22, 0.07, 0.1, night, { at: [0.85, 0.335, 0.2 * s], rot: [0, 0, -0.3], r: 0.03, ...top });
    });
  });
  return { geometry: k.build(), gait: { leg: 0.7, arm: 0, bob: 0.06, lean: 0.05, stride: 1.0, sway: 0.08 } };
}

/** Has not stood up since the merger. */
export function manager(): UnitLook {
  const k = new Toy();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    const x = Math.cos(a) * 0.46; const z = Math.sin(a) * 0.46;
    k.limb([0, 0.2, 0], [x, 0.13, z], 0.05, 0.035, night, { seg: 4 });
    k.bit(0.14, 0.14, 0.08, '#171c2e', { at: [x, 0.07, z] });
  }
  k.limb([0, 0.15, 0], [0, 0.6, 0], 0.06, 0.06, grey, { seg: 4 });
  k.block(0.72, 0.14, 0.76, night, { at: [0.02, 0.62, 0], r: 0.06 });
  k.block(0.16, 1.36, 0.8, night, { at: [-0.4, 1.38, 0], rot: [0, 0, 0.1], r: 0.08, taper: [1, 0.8], top: '#38425f' });
  k.lathe([[0.001, 0.68], [0.3, 0.68], [0.36, 0.86], [0.3, 1.14], [0.2, 1.36], [0.001, 1.42]], '#66728b', { at: [-0.04, 0, 0], seg: 9, scale: [1, 1, 1.06] });
  k.bit(0.05, 0.4, 0.1, navy, { at: [0.28, 1.1, 0], rot: [0, 0, 0.38] });
  k.mirror((s) => {
    k.limb([0.05, 0.76, 0.17 * s], [0.46, 0.74, 0.2 * s], 0.13, 0.1, night);
    const kick = { part: s < 0 ? Part.LegL : Part.LegR, pivot: [0.46, 0.74, 0.2 * s] as const };
    k.limb([0.46, 0.76, 0.2 * s], [0.5, 0.3, 0.2 * s], 0.095, 0.075, night, kick);
    k.block(0.3, 0.13, 0.16, '#171c2e', { at: [0.55, 0.26, 0.2 * s], r: 0.05, ...kick });
  });
  const head = { part: Part.Head, pivot: [0, 1.38, 0] as const };
  k.blob([0.23, 0.25, 0.23], skin, { at: [0.03, 1.62, 0], seg: 9, ...head });
  k.lathe([[0.2, 0], [0.245, 0.02], [0.24, 0.12], [0.2, 0.14]], grey, { at: [0.0, 1.58, 0], seg: 9, ...head });
  k.bit(0.05, 0.05, 0.22, night, { at: [0.24, 1.68, 0], ...head });
  // The announcement.
  k.limb([0, 1.24, 0.28], [0.26, 1.24, 0.42], 0.09, 0.075, '#66728b');
  k.blob(0.09, skin, { at: [0.28, 1.26, 0.42] });
  k.limb([0.22, 1.42, 0.36], [0.72, 1.52, 0.4], 0.055, 0.25, shirt, { seg: 9 });
  k.limb([0.715, 1.519, 0.4], [0.735, 1.523, 0.4], 0.21, 0.21, '#ffc83d', { seg: 9, glow: 1 });
  k.arms({ y: 1.24, z: 0.28, r: 0.09, drop: 0.32, reach: 0.18, color: '#66728b', hand: skin, fist: 0.09, only: -1 });
  return { geometry: k.build(), gait: { leg: 0.5, arm: 0.6, bob: 0.0, lean: 0.1, stride: 0.45, sway: 0.08 } };
}
