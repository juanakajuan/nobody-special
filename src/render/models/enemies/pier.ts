import { Part } from '../../kit';
import type { UnitLook } from '../../units';
import { Toy, type Vec3 } from './toy';

/** The Pier: pastels that were left in the sun and then the rain. */
const mint = '#87a893';
const rose = '#bd7f86';
const cream = '#d3c49c';
const lilac = '#85789c';
const plum = '#4b3d55';
const bulb = '#ffe27a';

export function mascot(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.36, gap: 0.19, r: 0.14, color: mint, shoe: mint, size: [0.42, 0.2, 0.28] });
  k.lathe([[0.001, 0.28], [0.32, 0.28], [0.38, 0.5], [0.3, 0.82], [0.001, 0.92]], mint, { seg: 9 });
  k.blob([0.12, 0.24, 0.24], cream, { at: [0.28, 0.56, 0] });
  k.arms({ y: 0.76, z: 0.28, r: 0.11, drop: 0.3, reach: 0.08, splay: 0.16, color: mint, hand: cream, fist: 0.14 });
  const head = { part: Part.Head, pivot: [0, 0.84, 0] as const };
  k.blob([0.42, 0.38, 0.45], mint, { at: [0.03, 1.18, 0], seg: 10, ...head });
  k.blob([0.2, 0.19, 0.3], cream, { at: [0.33, 1.08, 0], seg: 7, ...head });
  k.blob(0.06, plum, { at: [0.52, 1.18, 0], ...head });
  // The smile, with the stitches showing.
  k.hoop(0.2, 0.024, plum, { at: [0.51, 1.14, 0], rot: [0, Math.PI / 2, Math.PI + 0.35], arc: Math.PI - 0.7, seg: 6, ...head });
  for (const z of [-0.12, 0, 0.12]) k.bit(0.05, 0.08, 0.025, plum, { at: [0.52, 0.945 + Math.abs(z) * 0.25, z], ...head });
  k.tube(0.09, 0.09, 0.05, bulb, { at: [0.4, 1.34, -0.19], rot: [0, 0.35, -1.35], seg: 7, glow: 1, ...head });
  k.bit(0.05, 0.05, 0.17, plum, { at: [0.4, 1.34, 0.19], rot: [0.75, 0, 0.2], ...head });
  k.bit(0.05, 0.05, 0.17, plum, { at: [0.4, 1.34, 0.19], rot: [-0.75, 0, 0.2], ...head });
  // One ear still remembers.
  k.block(0.1, 0.52, 0.2, mint, { at: [-0.04, 1.7, -0.2], rot: [-0.18, 0, 0.1], r: 0.05, ...head });
  k.block(0.1, 0.24, 0.2, mint, { at: [-0.04, 1.58, 0.22], rot: [0.25, 0, 0], r: 0.05, ...head });
  k.block(0.1, 0.2, 0.34, mint, { at: [-0.02, 1.66, 0.38], rot: [0.5, 0, 0], r: 0.05, ...head });
  return { geometry: k.build(), gait: { leg: 0.6, arm: 0.7, bob: 0.06, lean: 0.03, stride: 0.75, sway: 0.24 } };
}

export function balloon(): UnitLook {
  const k = new Toy();
  const skin = '#b8707c';
  const shine = '#d9a2a4';
  const seg = 7;
  k.blob([0.3, 0.16, 0.16], skin, { at: [-0.04, 0.56, 0], seg, top: shine });
  for (const [x, z] of [[0.24, -0.13], [0.24, 0.13], [-0.32, -0.13], [-0.32, 0.13]] as const) {
    k.blob([0.12, 0.25, 0.12], skin, { at: [x, 0.25, z * 1.1], seg: 6, top: shine, part: x * z > 0 ? Part.LegR : Part.LegL, pivot: [x, 0.5, z] });
  }
  k.blob([0.12, 0.2, 0.12], skin, { at: [0.29, 0.76, 0], rot: [0, 0, -0.35], seg: 6, top: shine });
  const head = { part: Part.Head, pivot: [0.32, 0.9, 0] as const };
  k.blob([0.24, 0.13, 0.13], skin, { at: [0.5, 0.95, 0], rot: [0, 0, -0.12], seg, top: shine, ...head });
  k.mirror((s) => {
    k.blob([0.11, 0.2, 0.1], skin, { at: [0.28, 1.07, 0.13 * s], rot: [0.35 * s, 0, 0.35], seg: 6, top: shine, ...head });
    k.bit(0.06, 0.07, 0.04, plum, { at: [0.52, 1.04, 0.085 * s], ...head });
  });
  k.blob([0.09, 0.22, 0.09], skin, { at: [-0.42, 0.8, 0], rot: [0, 0, 0.45], seg: 6, top: shine });
  k.cone(0.09, 0.12, bulb, { at: [0.77, 0.92, 0], rot: [0, 0, Math.PI / 2 - 0.12], seg: 6, glow: 1, ...head });
  k.gem(0.06, bulb, { at: [-0.54, 1.03, 0], glow: 1 });
  return { geometry: k.build(), gait: { leg: 0.85, arm: 0, bob: 0.16, lean: 0.06, stride: 0.8, sway: 0.08 } };
}

export function claw(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.52, gap: 0.36, r: 0.13, color: plum, shoe: cream, size: [0.56, 0.24, 0.34] });
  k.block(1.12, 0.56, 1.3, rose, { at: [-0.06, 0.8, 0], r: 0.09 });
  k.block(1.0, 0.92, 1.16, '#31485a', { at: [-0.06, 1.5, 0], r: 0.03, glow: 0.6, top: '#6fa39d' });
  for (const x of [-0.56, 0.44]) k.mirror((s) => k.bit(0.1, 0.96, 0.1, cream, { at: [x, 1.52, 0.58 * s] }));
  k.block(1.2, 0.22, 1.36, rose, { at: [-0.06, 2.04, 0], r: 0.08 });
  k.block(0.2, 0.36, 1.1, plum, { at: [0.28, 2.3, 0], rot: [0, 0, 0.18], r: 0.07 });
  for (const z of [-0.36, -0.12, 0.12, 0.36]) k.blob(0.07, bulb, { at: [0.39, 2.33, z], seg: 5, glow: 1 });
  // Prizes nobody has ever touched.
  const heap: readonly (readonly [Vec3, string, number])[] = [[[0.4, 1.16, -0.32], mint, 0.18], [[0.42, 1.13, 0.05], bulb, 0.15], [[0.4, 1.18, 0.36], lilac, 0.19]];
  for (const [at, color, r] of heap) k.blob(r, color, { at });
  k.block(0.3, 0.1, 0.96, cream, { at: [0.56, 0.98, 0], rot: [0, 0, -0.25], r: 0.04 });
  k.limb([0.6, 1.0, -0.22], [0.62, 1.16, -0.22], 0.025, 0.025, plum, { seg: 4 });
  k.blob(0.06, plum, { at: [0.62, 1.18, -0.22], seg: 5 });
  k.bit(0.04, 0.2, 0.4, plum, { at: [0.51, 0.72, 0.22] });
  // The claw hangs from the roof like an arm, so it winds up and grabs like one.
  const pivot = [0.62, 2.08, 0] as const;
  const grab = { part: Part.ArmR, pivot };
  k.block(0.5, 0.12, 0.2, cream, { at: [0.56, 2.1, 0], r: 0.04 });
  k.limb(pivot, [0.72, 1.62, 0], 0.03, 0.03, plum, { seg: 4, ...grab });
  k.tube(0.09, 0.15, 0.16, cream, { at: [0.74, 1.58, 0], seg: 7, ...grab });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const out = (r: number, y: number): Vec3 => [0.74 + Math.cos(a) * r, y, Math.sin(a) * r];
    k.limb(out(0.08, 1.54), out(0.27, 1.38), 0.04, 0.04, cream, { seg: 4, ...grab });
    k.limb(out(0.27, 1.4), out(0.1, 1.16), 0.04, 0.02, cream, { seg: 4, ...grab });
  }
  return { geometry: k.build(), gait: { leg: 0.55, arm: 0.25, bob: 0.07, lean: 0.04, stride: 0.55, sway: 0.13 } };
}

export function clown(): UnitLook {
  const k = new Toy();
  k.legs({ hip: 0.52, gap: 0.14, r: 0.14, color: lilac, shoe: rose, size: [0.46, 0.15, 0.2], thin: 1.1 });
  k.lathe([[0.001, 0.46], [0.24, 0.46], [0.25, 0.62], [0.17, 0.98], [0.001, 1.02]], cream, { seg: 8 });
  for (const y of [0.64, 0.8]) k.blob(0.05, plum, { at: [0.24 - (y - 0.64) * 0.3, y, 0], seg: 5 });
  k.lathe([[0.001, 0.92], [0.34, 0.94], [0.36, 1.0], [0.1, 1.08], [0.001, 1.08]], rose, { seg: 7 });
  const head = { part: Part.Head, pivot: [0, 1.04, 0] as const };
  k.blob([0.23, 0.24, 0.22], '#ddd2c0', { at: [0.03, 1.28, 0], seg: 8, ...head });
  k.mirror((s) => {
    k.blob([0.15, 0.15, 0.14], '#b5673f', { at: [-0.04, 1.33, 0.25 * s], seg: 6, ...head });
    k.bit(0.04, 0.12, 0.05, plum, { at: [0.25, 1.32, 0.09 * s], ...head });
  });
  k.blob(0.07, '#c2503f', { at: [0.28, 1.24, 0], ...head });
  k.cone(0.16, 0.38, rose, { at: [-0.03, 1.64, 0], rot: [0, 0, 0.16], seg: 7, ...head });
  k.arms({ y: 0.94, z: 0.18, r: 0.07, drop: 0.2, reach: 0.22, splay: 0.22, color: cream, hand: '#ddd2c0', fist: 0.1 });
  // Never catches: they just go round.
  const orbit = { part: Part.Spin, pivot: [0.02, 0, 0] as const };
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    k.blob(0.125, i === 0 ? bulb : i === 1 ? rose : mint, { at: [0.02 + Math.cos(a) * 0.46, 1.62 + i * 0.09, Math.sin(a) * 0.46], glow: i === 0 ? 1 : 0.1, ...orbit });
  }
  return { geometry: k.build(), gait: { leg: 0.7, arm: 0.5, bob: 0.1, lean: 0.02, stride: 0.8, sway: 0.14 } };
}

export function teacup(): UnitLook {
  const k = new Toy();
  const spin = { part: Part.Spin, pivot: [0, 0, 0] as const };
  k.lathe([[0.001, 0.04], [0.4, 0.04], [0.8, 0.17], [0.8, 0.21], [0.36, 0.13], [0.001, 0.13]], cream, { seg: 12, ...spin });
  k.lathe([[0.28, 0.12], [0.34, 0.2], [0.55, 0.42], [0.66, 0.92], [0.6, 0.92], [0.55, 0.78], [0.001, 0.78]], lilac, { seg: 12, ...spin });
  k.lathe([[0.6, 0.9], [0.68, 0.9], [0.685, 0.96], [0.6, 0.96]], bulb, { seg: 12, glow: 0.5, ...spin });
  k.lathe([[0.56, 0.5], [0.6, 0.5], [0.638, 0.68], [0.6, 0.68]], cream, { seg: 12, ...spin });
  k.tube(0.56, 0.56, 0.02, '#6d4a3a', { at: [0, 0.8, 0], seg: 12, ...spin });
  k.hoop(0.2, 0.06, lilac, { at: [-0.7, 0.58, 0], seg: 8, ...spin });
  // Previous passenger.
  for (const [z, x, bend] of [[-0.16, -0.04, -0.36], [0.17, 0.06, 0.38]] as const) {
    const knee: Vec3 = [x * 2, 1.2, z * 1.35];
    const foot: Vec3 = [x * 2 + bend, 1.46, z * 2];
    k.limb([x, 0.76, z], knee, 0.14, 0.12, plum, spin);
    k.limb(knee, foot, 0.11, 0.1, cream, spin);
    k.block(0.22, 0.42, 0.22, rose, { at: [foot[0] + Math.sign(bend) * 0.04, foot[1] + 0.09, foot[2]], rot: [0, 0, -Math.sign(bend) * 0.4], r: 0.06, ...spin });
  }
  return { geometry: k.build(), gait: { leg: 0, arm: 0, bob: 0.04, lean: 0.05, stride: 0.5, sway: 0.1 } };
}
