import { Part } from '../../kit';
import { WALK, type UnitLook } from '../../units';
import { Toy, turned } from './toy';

/** Lantern Row: browns, ochre and brick. */
const coat = '#74503a';
const dark = '#40302f';
const brick = '#96492f';
const ochre = '#ad7c34';
const card = '#b08650';
const skin = '#c0906c';
const paper = '#fff0c4';
const lamp = '#ffc83d';

export function bailiff(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.42, gap: 0.13, r: 0.09, color: dark, shoe: dark, size: [0.34, 0.16, 0.19] });
  k.lathe([[0.001, 0.3], [0.36, 0.3], [0.38, 0.38], [0.27, 0.78], [0.27, 0.96], [0.1, 1.06], [0.001, 1.06]], coat, { seg: 9 });
  k.bit(0.05, 0.6, 0.05, dark, { at: [0.32, 0.65, 0], rot: [0, 0, 0.2] });
  k.block(0.36, 0.1, 0.4, brick, { at: [0.03, 1.03, 0], r: 0.045 });
  const head = { part: Part.Head, pivot: [0, 1.04, 0] as const };
  k.blob([0.25, 0.23, 0.25], skin, { at: [0.05, 1.25, 0], seg: 8, ...head });
  k.block(0.1, 0.09, 0.32, dark, { at: [0.28, 1.17, 0], r: 0.04, ...head });
  k.mirror((s) => k.bit(0.04, 0.06, 0.05, dark, { at: [0.285, 1.275, 0.08 * s], ...head }));
  k.tube(0.39, 0.4, 0.05, dark, { at: [0.03, 1.38, 0], seg: 11, ...head });
  k.lathe([[0.26, 0], [0.27, 0.13], [0.2, 0.26], [0.001, 0.31]], dark, { at: [0.03, 1.39, 0], seg: 9, ...head });
  k.arms({ y: 0.96, z: 0.26, r: 0.085, drop: 0.38, reach: 0.06, color: coat, hand: skin, fist: 0.1, only: -1 });
  // The paperwork goes first.
  k.arms({ y: 0.96, z: 0.26, r: 0.085, drop: 0.16, reach: 0.34, splay: 0.02, color: coat, hand: skin, fist: 0.1, only: 1 });
  const hand = { part: Part.ArmR, pivot: [0, 0.96, 0.26] as const };
  k.group({ at: [0.44, 0.95, 0.27], rot: [0, 0, 0.55] }, () => {
    k.bit(0.03, 0.46, 0.36, paper, { glow: 0.75, ...hand });
    k.bit(0.045, 0.07, 0.24, brick, { at: [0, 0.12, 0], ...hand });
    k.bit(0.045, 0.03, 0.24, coat, { at: [0, 0.0, 0], ...hand });
    k.bit(0.045, 0.03, 0.24, coat, { at: [0, -0.09, 0], ...hand });
  });
  return { geometry: k.build(), gait: { leg: 0.7, arm: 0.35, bob: 0.06, lean: 0.08, stride: 0.75, sway: 0.09 } };
}

export function mover(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.48, gap: 0.21, r: 0.15, color: brick, shoe: dark, size: [0.42, 0.2, 0.26] });
  k.lathe([[0.001, 0.38], [0.36, 0.38], [0.44, 0.62], [0.42, 1.0], [0.3, 1.24], [0.001, 1.28]], ochre, { seg: 9, scale: [0.92, 1, 1.08] });
  k.lathe([[0.001, 0.36], [0.38, 0.36], [0.46, 0.6], [0.455, 0.74], [0.001, 0.74]], brick, { seg: 9, scale: [0.93, 1, 1.09] });
  k.block(0.08, 0.34, 0.42, brick, { at: [0.38, 0.84, 0], r: 0.03 });
  k.blob([0.2, 0.19, 0.2], skin, { at: [0.42, 1.14, 0], seg: 8 });
  k.block(0.3, 0.09, 0.36, dark, { at: [0.5, 1.26, 0], r: 0.04, rot: [0, 0, -0.15] });
  k.bit(0.04, 0.04, 0.24, dark, { at: [0.61, 1.17, 0] });
  k.mirror((s) => {
    k.limb([0.05, 1.06, 0.4 * s], [0.16, 0.86, 0.6 * s], 0.13, 0.11, ochre);
    k.limb([0.16, 0.86, 0.6 * s], [0.12, 1.24, 0.56 * s], 0.11, 0.09, skin);
    k.blob([0.13, 0.13, 0.1], skin, { at: [0.12, 1.33, 0.54 * s] });
  });
  // Someone's whole life, taped shut. It wobbles with the head.
  const box = { part: Part.Head, pivot: [0, 1.2, 0] as const };
  k.block(0.94, 0.62, 1.06, card, { at: [-0.12, 1.66, 0], r: 0.04, ...box });
  k.bit(0.96, 0.015, 0.16, '#d9bd84', { at: [-0.12, 1.975, 0], ...box });
  k.bit(0.02, 0.22, 0.16, '#d9bd84', { at: [0.355, 1.86, 0], ...box });
  k.bit(0.03, 0.2, 0.26, lamp, { at: [0.355, 1.55, 0.3], glow: 0.8, ...box });
  k.bit(0.36, 0.02, 0.36, dark, { at: [-0.2, 1.975, -0.3], rot: [0, 0.5, 0], ...box });
  k.limb([-0.2, 1.97, -0.3], [-0.24, 2.12, -0.32], 0.05, 0.1, brick, box);
  return { geometry: k.build(), gait: { leg: 0.5, arm: 0, bob: 0.07, lean: 0.04, stride: 0.55, sway: 0.13 } };
}

/** An envelope with its mouth open. */
export function notice(): UnitLook {
  const k = new Toy();
  const at = [0, 1.12, 0] as const;
  const tilt = 0.62;
  const hinge = turned(at, tilt, 0.06, 0.27);
  k.group({ at, rot: [0, 0, tilt] }, () => {
    k.block(0.12, 0.56, 0.84, '#c9ab77', { r: 0.03 });
    // Side folds, so the back of it still says envelope.
    k.mirror((s) => k.plate([[0, -0.27], [0, 0.27], [-0.24, 0]], 0.02, '#b39560', { at: [-0.04, 0, 0.41 * s], rot: [0, (Math.PI / 2) * s, 0] }));
    k.bit(0.03, 0.2, 0.7, dark, { at: [0.06, 0.15, 0] });
    k.bit(0.03, 0.2, 0.6, paper, { at: [0.075, 0.13, 0], glow: 0.5 });
    k.mirror((s) => {
      k.bit(0.04, 0.09, 0.15, dark, { at: [0.065, -0.06, 0.18 * s], rot: [-0.4 * s, 0, 0] });
      k.bit(0.05, 0.05, 0.06, lamp, { at: [0.07, -0.075, 0.16 * s], glow: 1 });
    });
    k.bit(0.03, 0.05, 0.3, brick, { at: [0.065, -0.2, 0] });
    // Address side: a stamp, and nothing anybody can read.
    k.bit(0.02, 0.17, 0.15, brick, { at: [-0.065, 0.15, 0.28] });
    for (const [y, w] of [[0.02, 0.42], [-0.07, 0.34], [-0.16, 0.38]] as const) k.bit(0.02, 0.035, w, dark, { at: [-0.065, y, -0.04] });
  });
  const flap = { part: Part.Jaw, pivot: hinge };
  k.group({ at: hinge, rot: [0, 0, tilt + 0.95] }, () => {
    k.plate([[-0.42, 0], [0.42, 0], [0.06, -0.42], [-0.06, -0.42]], 0.035, '#d8bd8a', { rot: [0, Math.PI / 2, 0], ...flap });
    k.tube(0.1, 0.1, 0.06, '#f2542d', { at: [0.02, -0.33, 0], rot: [0, 0, Math.PI / 2], seg: 7, glow: 0.8, ...flap });
  });
  k.mirror((s) => k.drape(0.18, 0.62, paper, [-0.05, 0.92, 0.24 * s], { cuts: 4, thick: 0.025, tilt: 0.3, top: '#c9ab77' }));
  return { geometry: k.build(), gait: { leg: 0, arm: 0, bob: 0.24, lean: 0.12, stride: 0.28, sway: 0.18 } };
}

export function locksmith(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.66, gap: 0.11, r: 0.075, color: dark, shoe: brick, size: [0.32, 0.15, 0.17] });
  k.lathe([[0.001, 0.58], [0.17, 0.58], [0.2, 0.8], [0.22, 1.05], [0.08, 1.16], [0.001, 1.16]], '#7d6a4a', { seg: 8 });
  k.block(0.08, 0.56, 0.34, brick, { at: [0.2, 0.74, 0], r: 0.03 });
  const head = { part: Part.Head, pivot: [0, 1.14, 0] as const };
  k.blob([0.2, 0.25, 0.2], skin, { at: [0.08, 1.36, 0], seg: 8, ...head });
  k.block(0.36, 0.09, 0.42, brick, { at: [0.12, 1.56, 0], r: 0.04, rot: [0, 0, -0.12], ...head });
  k.tube(0.08, 0.06, 0.12, dark, { at: [0.3, 1.4, 0.08], rot: [0, 0, -Math.PI / 2], seg: 7, ...head });
  k.bit(0.04, 0.05, 0.05, dark, { at: [0.27, 1.4, -0.08], ...head });
  // One key, for one very large door.
  k.group({ at: [-0.26, 1.16, 0], rot: [-0.52, 0, 0.1] }, () => {
    k.limb([0, -0.62, 0], [0, 0.42, 0], 0.055, 0.055, lamp, { glow: 0.35 });
    k.hoop(0.22, 0.07, lamp, { at: [0, 0.62, 0], rot: [0, Math.PI / 2, 0], glow: 0.35 });
    k.block(0.08, 0.1, 0.26, lamp, { at: [0, -0.54, -0.15], r: 0.02, glow: 0.35 });
    k.block(0.08, 0.1, 0.18, lamp, { at: [0, -0.36, -0.12], r: 0.02, glow: 0.35 });
  });
  k.limb([0.18, 1.06, 0.14], [0.2, 0.86, -0.16], 0.03, 0.03, dark, { seg: 4 });
  k.arms({ y: 1.06, z: 0.22, r: 0.07, drop: 0.42, reach: 0.1, splay: 0.09, color: '#7d6a4a', hand: skin, fist: 0.1 });
  const hand = { part: Part.ArmR, pivot: [0, 1.06, 0.22] as const };
  k.hoop(0.1, 0.022, ochre, { at: [0.12, 0.52, 0.31], seg: 8, ...hand });
  k.bit(0.05, 0.2, 0.03, ochre, { at: [0.08, 0.36, 0.32], rot: [0, 0, -0.2], ...hand });
  k.bit(0.05, 0.18, 0.03, ochre, { at: [0.18, 0.38, 0.3], rot: [0, 0, 0.3], ...hand });
  return { geometry: k.build(), gait: { ...WALK, leg: 0.65, arm: 0.5, bob: 0.05, lean: 0.06, stride: 0.7 } };
}

/** Seat for a lower lip, cushions for an upper one. */
export function sofa(): UnitLook {
  const k = new Toy();
  const cloth = '#8c4a35';
  const piping = '#6c3529';
  for (const [x, z] of [[0.36, -0.62], [0.36, 0.62], [-0.32, -0.62], [-0.32, 0.62]] as const) {
    const part = x * z > 0 ? Part.LegR : Part.LegL;
    k.limb([x, 0.32, z], [x, 0, z], 0.1, 0.06, dark, { part, pivot: [x, 0.34, z] });
  }
  k.block(0.98, 0.3, 1.5, piping, { at: [0.02, 0.38, 0], r: 0.07 });
  k.block(0.34, 0.92, 1.44, cloth, { at: [-0.36, 0.84, 0], rot: [0, 0, 0.14], r: 0.13 });
  k.mirror((s) => {
    k.block(0.96, 0.46, 0.26, cloth, { at: [0.02, 0.56, 0.72 * s], r: 0.08 });
    k.limb([-0.44, 0.8, 0.74 * s], [0.52, 0.8, 0.74 * s], 0.17, 0.17, cloth, { seg: 8 });
    k.limb([0.52, 0.8, 0.74 * s], [0.535, 0.8, 0.74 * s], 0.1, 0.1, piping, { seg: 8 });
    // Buttons that watch, under a crease that frowns.
    k.block(0.08, 0.13, 0.17, paper, { at: [-0.13, 1.0, 0.26 * s], rot: [0, 0, 0.14], r: 0.04, glow: 1 });
    k.bit(0.05, 0.09, 0.07, dark, { at: [-0.085, 0.985, 0.23 * s], rot: [0, 0, 0.14] });
    k.block(0.11, 0.09, 0.36, piping, { at: [-0.13, 1.11, 0.28 * s], rot: [-0.32 * s, 0, 0.14], r: 0.035 });
  });
  k.bit(0.72, 0.04, 1.14, '#2a1a1e', { at: [0.12, 0.55, 0] });
  const seat = { part: Part.Jaw, pivot: [-0.2, 0.62, 0] as const };
  k.group({ at: [-0.2, 0.62, 0], rot: [0, 0, 0.12] }, () => {
    for (const z of [-0.385, 0, 0.385]) k.block(0.76, 0.2, 0.37, '#a8603f', { at: [0.4, 0.05, z], r: 0.07, ...seat });
    for (const z of [-0.45, -0.27, -0.09, 0.09, 0.27, 0.45]) k.cone(0.06, 0.14, '#e8d6a8', { at: [0.7, -0.1, z], rot: [Math.PI, 0, 0], seg: 4, ...seat });
  });
  k.drape(0.22, 0.4, lamp, [0.5, 0.74, 0.92], { glow: 0.8, thick: 0.03 });
  return { geometry: k.build(), gait: { leg: 0.7, arm: 0, bob: 0.13, lean: 0.1, stride: 0.6, sway: 0.1 } };
}
