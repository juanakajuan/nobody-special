import { Part } from '../../kit';
import type { UnitLook } from '../../units';
import { Toy } from './toy';

/** The Interchange: asphalt, hazard orange and dirty white. */
const tar = '#4c4e5a';
const dark = '#2d2e39';
const orange = '#c95f27';
const chalk = '#cdc6b6';
const hiviz = '#a3a53c';
const amber = '#ffb52e';
const skin = '#b08468';

export function cone(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.36, gap: 0.16, r: 0.075, color: tar, shoe: dark, size: [0.32, 0.17, 0.19] });
  k.block(0.78, 0.11, 0.78, orange, { at: [0, 0.41, 0], r: 0.045 });
  k.lathe([[0.001, 0.46], [0.29, 0.46], [0.235, 0.68], [0.12, 1.1], [0.065, 1.28], [0.001, 1.3]], orange, { seg: 10 });
  k.lathe([[0.16, 0.98], [0.172, 0.98], [0.125, 1.16], [0.1, 1.16]], chalk, { seg: 10 });
  k.lathe([[0.26, 0.6], [0.272, 0.6], [0.2, 0.86], [0.17, 0.86]], chalk, { seg: 10 });
  k.mirror((s) => {
    k.bit(0.05, 0.12, 0.115, dark, { at: [0.232, 0.75, 0.085 * s], rot: [0, 0.3 * -s, 0.26] });
    k.bit(0.05, 0.06, 0.06, amber, { at: [0.25, 0.735, 0.075 * s], rot: [0, 0, 0.26], glow: 1 });
    k.bit(0.09, 0.05, 0.17, orange, { at: [0.215, 0.825, 0.09 * s], rot: [-0.42 * s, 0, 0.26] });
  });
  return { geometry: k.build(), gait: { leg: 0.9, arm: 0, bob: 0.08, lean: 0.1, stride: 0.95, sway: 0.2 } };
}

/** Bonnet for a mouth. Always half a metre too close. */
export function tailgater(): UnitLook {
  const k = new Toy();
  const paint = '#85827f';
  k.block(1.24, 0.3, 0.9, paint, { at: [0, 0.42, 0], r: 0.1 });
  k.block(0.68, 0.46, 0.78, dark, { at: [-0.24, 0.8, 0], r: 0.08, taper: [0.68, 0.84] });
  k.block(0.5, 0.09, 0.7, paint, { at: [-0.24, 1.05, 0], r: 0.04 });
  k.mirror((s) => {
    for (const x of [0.38, -0.38]) {
      const w = { part: Part.Wheel, pivot: [x, 0.25, 0] as const };
      k.tube(0.25, 0.25, 0.2, dark, { at: [x, 0.25, 0.42 * s], rot: [Math.PI / 2, 0, 0], seg: 9, ...w });
      k.bit(0.26, 0.09, 0.04, chalk, { at: [x, 0.25, 0.52 * s], ...w });
    }
    k.block(0.1, 0.17, 0.22, amber, { at: [0.6, 0.49, 0.3 * s], rot: [-0.25 * s, 0, 0], r: 0.03, glow: 1 });
    k.limb([-0.6, 0.36, 0.3 * s], [-0.76, 0.42, 0.3 * s], 0.06, 0.09, tar);
  });
  k.bit(0.5, 0.05, 0.62, '#1f1a22', { at: [0.32, 0.57, 0] });
  k.bit(0.05, 0.12, 0.34, '#1f1a22', { at: [0.61, 0.42, 0] });
  for (const z of [-0.12, -0.04, 0.04, 0.12]) k.bit(0.05, 0.1, 0.055, chalk, { at: [0.625, 0.42, z] });
  k.block(0.1, 0.1, 0.84, chalk, { at: [0.63, 0.28, 0], r: 0.04 });
  k.block(0.54, 0.11, 0.84, paint, { at: [0.34, 0.66, 0], rot: [0, 0, 0.1], r: 0.045, part: Part.Jaw, pivot: [0.08, 0.62, 0] });
  k.bit(0.5, 0.02, 0.2, orange, { at: [0.33, 0.722, -0.2], rot: [0, 0, 0.1], part: Part.Jaw, pivot: [0.08, 0.62, 0] });
  k.bit(0.36, 0.02, 0.18, orange, { at: [-0.24, 1.1, -0.2] });
  k.block(0.12, 0.08, 0.3, tar, { at: [0.3, 0.74, 0], rot: [0, 0, 0.1], r: 0.03, part: Part.Jaw, pivot: [0.08, 0.62, 0] });
  k.limb([-0.44, 1.08, -0.28], [-0.56, 1.36, -0.3], 0.012, 0.012, tar, { seg: 3 });
  return { geometry: k.build(), gait: { leg: 0, arm: 0, bob: 0.035, lean: 0.03, stride: 0.9, sway: 0.03 } };
}

export function signal(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.62, gap: 0.12, r: 0.075, color: tar, shoe: dark, size: [0.32, 0.17, 0.19] });
  k.lathe([[0.001, 0.56], [0.2, 0.56], [0.23, 0.72], [0.25, 1.08], [0.08, 1.2], [0.001, 1.2]], hiviz, { seg: 8 });
  k.lathe([[0.235, 0.78], [0.25, 0.78], [0.258, 0.88], [0.24, 0.88]], chalk, { seg: 8 });
  k.limb([0, 1.15, 0], [0, 1.6, 0], 0.07, 0.07, tar);
  const head = { part: Part.Head, pivot: [0, 1.2, 0] as const };
  k.block(0.07, 1.14, 0.66, chalk, { at: [0.0, 2.05, 0], r: 0.03, ...head });
  k.block(0.32, 1.02, 0.46, dark, { at: [0.03, 2.05, 0], r: 0.07, ...head });
  const lights = [['#ff4a26', 1, 2.37], ['#7d5b22', 0, 2.05], ['#33584a', 0, 1.73]] as const;
  for (const [color, glow, y] of lights) {
    k.tube(0.135, 0.135, 0.05, color, { at: [0.2, y, 0], rot: [0, 0, -Math.PI / 2], seg: 9, glow, ...head });
    k.block(0.2, 0.05, 0.34, dark, { at: [0.27, y + 0.15, 0], rot: [0, 0, -0.18], r: 0.02, ...head });
  }
  k.arms({ y: 1.06, z: 0.24, r: 0.07, drop: 0.42, reach: 0.05, color: tar, hand: dark, fist: 0.1, only: -1 });
  // Halt.
  k.arms({ y: 1.06, z: 0.24, r: 0.07, drop: 0.06, reach: 0.34, splay: 0.12, color: tar, hand: chalk, fist: 0.1, only: 1 });
  k.block(0.08, 0.3, 0.26, chalk, { at: [0.42, 1.12, 0.36], r: 0.035, part: Part.ArmR, pivot: [0, 1.06, 0.24] });
  return { geometry: k.build(), gait: { leg: 0.6, arm: 0.12, bob: 0.03, lean: 0.03, stride: 0.6, sway: 0.05 } };
}

/** A board with somebody hiding behind it. */
export function barrier(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.42, gap: 0.17, r: 0.11, color: dark, shoe: dark, size: [0.34, 0.17, 0.22], x: -0.12 });
  k.lathe([[0.001, 0.34], [0.27, 0.34], [0.32, 0.56], [0.27, 0.88], [0.001, 0.98]], hiviz, { at: [-0.14, 0, 0], seg: 8 });
  k.lathe([[0.31, 0.56], [0.33, 0.56], [0.322, 0.66], [0.3, 0.66]], chalk, { at: [-0.14, 0, 0], seg: 8 });
  const head = { part: Part.Head, pivot: [-0.12, 0.96, 0] as const };
  k.blob(0.21, skin, { at: [-0.08, 1.1, 0], seg: 8, ...head });
  k.lathe([[0.001, 0], [0.33, 0], [0.33, 0.04], [0.25, 0.06], [0.22, 0.2], [0.001, 0.28]], chalk, { at: [-0.08, 1.14, 0], seg: 9, ...head });
  const wide = 1.56;
  for (const [y, lean] of [[0.93, 0], [0.45, 0]] as const) {
    k.block(0.1, 0.36, wide, chalk, { at: [0.45, y, 0], rot: [0, 0, lean], r: 0.03 });
    for (let i = 0; i < 4; i++) {
      const c = -0.57 + i * 0.38;
      k.plate([[c - 0.17, -0.18], [c + 0.03, -0.18], [c + 0.17, 0.18], [c - 0.03, 0.18]], 0.13, orange, { at: [0.45, y, 0], rot: [0, Math.PI / 2, 0] });
    }
  }
  k.mirror((s) => {
    k.bit(0.13, 1.06, 0.1, dark, { at: [0.36, 0.56, 0.58 * s] });
    k.bit(0.5, 0.08, 0.12, dark, { at: [0.36, 0.05, 0.58 * s] });
    k.bit(0.16, 0.08, 0.18, dark, { at: [0.44, 1.14, 0.58 * s] });
    k.blob([0.12, 0.13, 0.12], '#ff8c1a', { at: [0.44, 1.26, 0.58 * s], glow: 1 });
    k.limb([-0.14, 0.8, 0.26 * s], [0.34, 0.98, 0.32 * s], 0.09, 0.08, tar);
    k.block(0.16, 0.12, 0.17, dark, { at: [0.44, 1.12, 0.32 * s], r: 0.05 });
  });
  return { geometry: k.build(), gait: { leg: 0.55, arm: 0, bob: 0.05, lean: 0.04, stride: 0.8, sway: 0.07 } };
}

/** A parking warden who is mostly pincers. */
export function clamper(): UnitLook {
  const k = new Toy();
  const boot = '#dda625';
  k.legs({ hip: 0.5, gap: 0.2, r: 0.12, color: dark, shoe: tar, size: [0.38, 0.19, 0.24] });
  k.block(0.5, 0.4, 0.56, dark, { at: [0, 0.62, 0], r: 0.14 });
  k.block(0.52, 0.56, 0.66, tar, { at: [0.02, 0.98, 0], rot: [0, 0, -0.12], r: 0.16, taper: [1, 1.2] });
  k.mirror((s) => k.bit(0.1, 0.06, 0.18, boot, { at: [0.02, 1.27, 0.26 * s] }));
  const head = { part: Part.Head, pivot: [0.1, 1.24, 0] as const };
  k.blob([0.22, 0.2, 0.22], skin, { at: [0.16, 1.4, 0], seg: 8, ...head });
  k.tube(0.3, 0.23, 0.14, dark, { at: [0.13, 1.6, 0], rot: [0, 0, -0.08], seg: 9, top: tar, ...head });
  k.block(0.2, 0.045, 0.34, dark, { at: [0.4, 1.5, 0], rot: [0, 0, -0.3], r: 0.02, ...head });
  k.bit(0.05, 0.09, 0.1, boot, { at: [0.375, 1.59, 0], ...head });
  k.bit(0.05, 0.04, 0.2, dark, { at: [0.37, 1.32, 0], ...head });
  k.mirror((s) => {
    const move = { part: s < 0 ? Part.ArmL : Part.ArmR, pivot: [0, 1.14, 0.4 * s] as const };
    k.limb([0, 1.14, 0.4 * s], [0.12, 0.76, 0.56 * s], 0.13, 0.11, tar, move);
    k.group({ at: [0.24, 0.55, 0.6 * s], rot: [0, -0.25 * s, 0.55] }, () => {
      k.hoop(0.25, 0.085, boot, { arc: 4.4, rot: [0, 0, -0.5], seg: 8, glow: 0.25, ...move });
      k.tube(0.13, 0.13, 0.2, boot, { rot: [Math.PI / 2, 0, 0], at: [-0.22, 0.12, 0], seg: 7, glow: 0.25, ...move });
      k.bit(0.07, 0.07, 0.22, dark, { at: [-0.22, 0.12, 0], ...move });
    });
  });
  return { geometry: k.build(), gait: { leg: 0.7, arm: 0.35, bob: 0.08, lean: 0.14, stride: 0.65, sway: 0.12 } };
}
