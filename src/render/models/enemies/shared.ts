import { Part } from '../../kit';
import { WALK, type UnitLook } from '../../units';
import { Toy } from './toy';

/** The four that turn up in every district: near-black, one red-pink accent. */
const ink = '#2e2942';
const soft = '#453d5e';
const pale = '#8d84a6';
const hot = '#ff3b5c';
const core = '#fff0dc';

/** A lamp for a head, a chimney for a hat. */
export function spotter(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.42, gap: 0.12, r: 0.08, color: ink, shoe: ink, size: [0.3, 0.14, 0.17] });
  k.lathe([[0.001, 0.3], [0.32, 0.3], [0.34, 0.38], [0.2, 0.9], [0.24, 1.06], [0.08, 1.14], [0.001, 1.14]], ink, { seg: 8, top: soft });
  k.mirror((s) => k.block(0.1, 0.24, 0.26, soft, { at: [0.0, 1.1, 0.15 * s], rot: [0.5 * s, 0, 0], r: 0.04 }));
  const head = { part: Part.Head, pivot: [0, 1.12, 0] as const };
  k.group({ at: [0.04, 1.42, 0], rot: [0, 0, -0.22] }, () => {
    k.tube(0.42, 0.24, 0.56, ink, { rot: [0, 0, -Math.PI / 2], seg: 12, ...head });
    k.tube(0.49, 0.49, 0.1, soft, { at: [0.3, 0, 0], rot: [0, 0, -Math.PI / 2], seg: 12, ...head });
    k.tube(0.4, 0.4, 0.04, hot, { at: [0.35, 0, 0], rot: [0, 0, -Math.PI / 2], seg: 12, glow: 1, ...head });
    k.tube(0.2, 0.2, 0.04, core, { at: [0.37, 0, 0], rot: [0, 0, -Math.PI / 2], seg: 8, glow: 1, ...head });
  });
  k.tube(0.33, 0.33, 0.05, soft, { at: [-0.08, 1.8, 0], rot: [0, 0, 0.14], seg: 10, ...head });
  k.tube(0.2, 0.19, 0.09, hot, { at: [-0.09, 1.87, 0], rot: [0, 0, 0.14], seg: 8, glow: 0.8, ...head });
  k.tube(0.23, 0.18, 0.34, ink, { at: [-0.12, 2.05, 0], rot: [0, 0, 0.14], seg: 8, ...head });
  // The torch is a separate, silly amount of torch.
  k.limb([0, 1.0, 0.24], [0.2, 0.76, 0.36], 0.075, 0.07, soft);
  k.limb([-0.2, 0.84, 0.4], [0.46, 0.72, 0.4], 0.08, 0.08, pale);
  k.limb([0.44, 0.724, 0.4], [0.68, 0.68, 0.4], 0.09, 0.2, soft, { seg: 8 });
  k.limb([0.675, 0.681, 0.4], [0.7, 0.676, 0.4], 0.165, 0.165, hot, { seg: 8, glow: 1 });
  k.arms({ y: 1.0, z: 0.24, r: 0.075, drop: 0.4, reach: 0.04, color: soft, hand: ink, fist: 0.09, only: -1 });
  return { geometry: k.build(), gait: { ...WALK, leg: 0.5, arm: 0.3, bob: 0.03, lean: 0.02, stride: 0.6, sway: 0.02 } };
}

/** All sack, very little thief. */
export function thief(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.55, gap: 0.12, r: 0.085, color: ink, shoe: soft, size: [0.32, 0.14, 0.17], x: 0.05 });
  k.lathe([[0.001, 0.48], [0.18, 0.48], [0.23, 0.68], [0.22, 0.92], [0.09, 1.04], [0.001, 1.04]], ink, { at: [0.0, 0, 0], rot: [0, 0, -0.12], seg: 8 });
  const head = { part: Part.Head, pivot: [0.12, 1.0, 0] as const };
  k.blob([0.24, 0.22, 0.24], pale, { at: [0.24, 1.18, 0], seg: 8, ...head });
  k.blob([0.255, 0.2, 0.255], ink, { at: [0.215, 1.27, 0], seg: 8, ...head });
  k.blob(0.07, ink, { at: [0.12, 1.5, 0], ...head });
  k.block(0.12, 0.12, 0.42, ink, { at: [0.41, 1.17, 0], r: 0.04, ...head });
  k.mirror((s) => k.bit(0.04, 0.06, 0.1, core, { at: [0.475, 1.175, 0.09 * s], glow: 0.9, ...head }));
  // Sack: over the shoulder, one loose end, one thing you will miss.
  k.blob([0.43, 0.46, 0.45], soft, { at: [-0.32, 1.0, 0.02], seg: 9, rot: [0, 0, 0.35], top: '#5c5279' });
  k.limb([-0.14, 1.32, 0.05], [0.0, 1.5, 0.09], 0.15, 0.06, soft, { seg: 7 });
  k.hoop(0.12, 0.045, hot, { at: [-0.07, 1.4, 0.07], rot: [Math.PI / 2 - 0.3, 0.6, 0], glow: 0.8, seg: 8 });
  k.limb([0, 1.52, 0.1], [0.0, 1.62, 0.12], 0.05, 0.15, soft, { seg: 6 });
  k.bit(0.05, 0.2, 0.2, pale, { at: [-0.7, 1.14, 0.12], rot: [0, 0.2, 0.0] });
  k.limb([0.04, 0.94, 0.2], [0.12, 1.28, 0.22], 0.07, 0.07, ink);
  k.blob(0.095, soft, { at: [0.1, 1.38, 0.16] });
  k.arms({ y: 0.92, z: 0.2, x: 0.06, r: 0.07, drop: 0.24, reach: 0.26, color: ink, hand: soft, fist: 0.1, only: -1 });
  return { geometry: k.build(), gait: { leg: 1.15, arm: 0.9, bob: 0.1, lean: 0.24, stride: 0.55, sway: 0.03 } };
}

export function bomber(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.45, gap: 0.17, r: 0.08, color: soft, shoe: soft, size: [0.34, 0.17, 0.2] });
  k.blob([0.45, 0.44, 0.45], ink, { at: [0, 0.78, 0], seg: 11, top: '#3a3352' });
  k.tube(0.17, 0.2, 0.12, soft, { at: [-0.03, 1.22, 0], rot: [0, 0, 0.1], seg: 8 });
  k.limb([-0.03, 1.26, 0], [-0.1, 1.38, 0.02], 0.045, 0.04, pale);
  k.limb([-0.1, 1.37, 0.02], [-0.02, 1.46, 0.04], 0.04, 0.035, pale);
  k.gem(0.13, hot, { at: [0.0, 1.5, 0.05], glow: 1, part: Part.Float });
  k.gem(0.075, core, { at: [0.03, 1.55, 0.07], glow: 1, part: Part.Float });
  k.mirror((s) => {
    k.bit(0.06, 0.1, 0.13, hot, { at: [0.43, 0.86, 0.13 * s], rot: [-0.3 * s, 0, 0.1], glow: 1 });
    k.blob(0.1, soft, { at: [0.08, 0.66, 0.47 * s], part: s < 0 ? Part.ArmL : Part.ArmR, pivot: [0, 0.85, 0.4 * s] });
  });
  // A grin with gaps.
  for (const z of [-0.15, -0.05, 0.05, 0.15]) k.bit(0.05, 0.07, 0.075, pale, { at: [0.435 - Math.abs(z) * 0.2, 0.66 + Math.abs(z) * 0.25, z] });
  return { geometry: k.build(), gait: { leg: 1.0, arm: 0.8, bob: 0.09, lean: 0.14, stride: 0.9, sway: 0.16 } };
}

export function enforcer(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.92, gap: 0.34, r: 0.23, color: ink, shoe: soft, size: [0.62, 0.26, 0.38], thin: 0.75 });
  k.block(0.72, 0.6, 0.9, ink, { at: [0, 1.1, 0], r: 0.18 });
  k.block(0.82, 1.0, 1.02, ink, { at: [0.02, 1.8, 0], r: 0.24, taper: [1.15, 1.42], top: '#3d3656' });
  k.plate([[-0.22, 0.42], [0.22, 0.42], [0.02, -0.5], [-0.02, -0.5]], 0.06, pale, { at: [0.45, 1.85, 0], rot: [0, Math.PI / 2, 0] });
  k.plate([[-0.07, 0.36], [0.07, 0.36], [0.05, 0.2], [0.13, -0.42], [0, -0.58], [-0.13, -0.42], [-0.05, 0.2]], 0.07, hot, { at: [0.5, 1.86, 0], rot: [0, Math.PI / 2, 0], glow: 0.8 });
  const head = { part: Part.Head, pivot: [0.1, 2.2, 0] as const };
  k.block(0.42, 0.46, 0.44, pale, { at: [0.22, 2.44, 0], r: 0.12, taper: [0.8, 0.8], ...head });
  k.block(0.16, 0.16, 0.46, soft, { at: [0.4, 2.29, 0], r: 0.06, ...head });
  k.bit(0.06, 0.07, 0.34, ink, { at: [0.42, 2.5, 0], ...head });
  k.tube(0.36, 0.36, 0.05, soft, { at: [0.18, 2.66, 0], seg: 10, ...head });
  k.lathe([[0.25, 0], [0.26, 0.14], [0.17, 0.28], [0.001, 0.32]], ink, { at: [0.18, 2.67, 0], seg: 9, ...head });
  k.mirror((s) => {
    const move = { part: s < 0 ? Part.ArmL : Part.ArmR, pivot: [0, 2.05, 0.74 * s] as const };
    k.blob([0.36, 0.34, 0.34], '#3d3656', { at: [0, 2.05, 0.74 * s], seg: 8, ...move });
    k.limb([0, 2.0, 0.78 * s], [0.16, 1.1, 0.92 * s], 0.25, 0.27, ink, { seg: 8, ...move });
    k.tube(0.29, 0.29, 0.1, pale, { at: [0.17, 1.04, 0.93 * s], rot: [0, 0, 0.15], seg: 8, ...move });
    k.block(0.46, 0.42, 0.42, soft, { at: [0.22, 0.8, 0.94 * s], r: 0.14, ...move });
  });
  return { geometry: k.build(), gait: { leg: 0.6, arm: 0.45, bob: 0.12, lean: 0.12, stride: 0.34, sway: 0.1 } };
}
