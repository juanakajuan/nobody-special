import { LatheGeometry, Vector2 } from 'three';
import { Part, type PieceOptions } from '../../kit';
import type { UnitLook } from '../../units';
import { Toy, type Vec3 } from './toy';

/** Fat, slow, and carrying the wrong tool. */
export function superintendent(): UnitLook {
  const k = new Toy();
  const denim = '#5d4636';
  const seam = '#47342b';
  const vest = '#a88a55';
  const skin = '#bd8a68';
  const hair = '#3d2e2d';
  const rubber = '#a8432c';
  const brass = '#ffc83d';
  k.legs({ hip: 0.98, gap: 0.46, r: 0.4, color: denim, shoe: hair, size: [0.98, 0.38, 0.6], thin: 0.8 });
  k.mirror((s) => k.tube(0.4, 0.42, 0.14, seam, { at: [0, 0.4, 0.46 * s], seg: 10, part: s < 0 ? Part.LegL : Part.LegR, pivot: [0, 0.98, 0.46 * s] }));
  k.lathe([[0.001, 0.8], [0.7, 0.8], [1.02, 1.2], [1.08, 1.6], [0.92, 2.1], [0.6, 2.46], [0.001, 2.56]], vest, { seg: 16, scale: [0.98, 1, 1.05] });
  k.lathe([[0.001, 0.76], [0.74, 0.76], [1.07, 1.2], [1.12, 1.56], [1.08, 1.64], [0.001, 1.64]], denim, { seg: 16, scale: [0.98, 1, 1.05] });
  k.lathe([[1.08, 1.2], [1.13, 1.24], [1.13, 1.38], [1.08, 1.42]], seam, { seg: 16, scale: [0.98, 1, 1.05] });
  k.block(0.18, 0.72, 0.96, denim, { at: [0.99, 1.86, 0], rot: [0, 0, 0.22], r: 0.07 });
  k.block(0.08, 0.3, 0.44, seam, { at: [1.1, 1.8, 0], rot: [0, 0, 0.22], r: 0.03 });
  k.mirror((s) => {
    k.limb([0.86, 2.18, 0.4 * s], [0.3, 2.52, 0.5 * s], 0.08, 0.08, denim);
    k.limb([0.3, 2.52, 0.5 * s], [-0.85, 1.7, 0.3 * s], 0.08, 0.08, denim);
    k.tube(0.08, 0.08, 0.06, brass, { at: [0.94, 2.13, 0.38 * s], rot: [0, 0, -1.3], seg: 7 });
  });
  const head = { part: Part.Head, pivot: [0.05, 2.42, 0] as const };
  k.blob([0.54, 0.54, 0.56], skin, { at: [0.16, 2.88, 0], seg: 13, ...head });
  k.blob([0.5, 0.34, 0.54], '#8d6a56', { at: [0.2, 2.66, 0], seg: 12, ...head });
  k.blob([0.17, 0.15, 0.16], '#c97f63', { at: [0.72, 2.9, 0], seg: 8, ...head });
  k.mirror((s) => {
    k.limb([0.7, 2.76, 0.04 * s], [0.58, 2.62, 0.4 * s], 0.13, 0.05, hair, { seg: 7, ...head });
    k.blob([0.07, 0.09, 0.1], '#f3e6cf', { at: [0.62, 3.03, 0.19 * s], ...head });
    k.bit(0.04, 0.07, 0.06, hair, { at: [0.69, 3.0, 0.18 * s], ...head });
    // Half shut. It is always nearly Monday.
    k.block(0.13, 0.1, 0.26, skin, { at: [0.64, 3.09, 0.19 * s], rot: [0.15 * s, 0, 0], r: 0.04, ...head });
    k.block(0.12, 0.08, 0.28, hair, { at: [0.62, 3.2, 0.2 * s], rot: [0.12 * s, 0, 0], r: 0.03, ...head });
    k.blob([0.09, 0.14, 0.06], skin, { at: [0.12, 2.88, 0.56 * s], ...head });
  });
  k.lathe([[0.001, 0], [0.55, 0], [0.57, 0.1], [0.5, 0.3], [0.001, 0.38]], rubber, { at: [0.1, 3.2, 0], rot: [0, 0, 0.12], seg: 13, ...head });
  k.block(0.42, 0.07, 0.62, rubber, { at: [-0.52, 3.2, 0], rot: [0, 0, 0.3], r: 0.03, ...head });
  // Back pocket of the building: pipe, tap, somebody's toilet seat.
  k.limb([-0.75, 1.0, -0.75], [-0.7, 3.1, -0.62], 0.1, 0.1, '#9a7a4a', { seg: 8 });
  k.blob(0.14, '#9a7a4a', { at: [-0.7, 3.14, -0.62], seg: 7 });
  k.limb([-0.7, 3.14, -0.62], [-0.2, 3.24, -0.7], 0.1, 0.1, '#9a7a4a', { seg: 8 });
  k.tube(0.15, 0.15, 0.1, '#7c6240', { at: [-0.25, 3.23, -0.69], rot: [0, 0, Math.PI / 2], seg: 8 });
  k.group({ at: [-1.12, 2.0, 0.16], rot: [0, 0, -0.18], scale: [1, 1.2, 1] }, () => {
    k.hoop(0.4, 0.09, '#dccfae', { rot: [0.25, Math.PI / 2, 0], seg: 14 });
    k.block(0.1, 0.12, 0.4, '#dccfae', { at: [0, 0.48, 0], r: 0.04 });
  });
  // Tool belt.
  k.block(0.16, 0.34, 0.4, seam, { at: [0.66, 1.18, -0.88], rot: [0, 0.9, 0], r: 0.05 });
  k.limb([0.7, 1.2, -0.92], [0.74, 1.62, -0.96], 0.05, 0.05, '#8c8a86');
  k.block(0.08, 0.16, 0.22, '#8c8a86', { at: [0.74, 1.68, -0.96], rot: [0, 0.9, 0], r: 0.03 });
  k.hoop(0.24, 0.035, brass, { at: [0.86, 1.3, 0.86], rot: [0.1, 0.75, 0], seg: 12, glow: 0.8 });
  for (const [dx, a] of [[-0.12, -0.4], [0, 0], [0.12, 0.4]] as const) k.bit(0.09, 0.34, 0.04, brass, { at: [0.9 + dx, 0.98, 0.9 - dx], rot: [0, 0.75, a], glow: 0.8 });

  const right = { part: Part.ArmR, pivot: [0, 2.16, 0.92] as const };
  k.blob([0.34, 0.36, 0.3], vest, { at: [0, 2.14, 0.94], seg: 9, ...right });
  k.limb([0, 2.1, 0.98], [0.2, 1.62, 1.2], 0.25, 0.22, skin, { seg: 9, ...right });
  k.limb([0.2, 1.62, 1.2], [0.6, 1.3, 1.16], 0.22, 0.17, skin, { seg: 9, ...right });
  k.blob([0.25, 0.24, 0.24], skin, { at: [0.66, 1.26, 1.15], seg: 8, ...right });
  k.limb([0.3, 1.66, 1.15], [1.36, 0.46, 1.1], 0.08, 0.08, '#c39a5f', { seg: 8, ...right });
  k.group({ at: [1.36, 0.46, 1.1], rot: [0, 0, 0.724] }, () => {
    k.lathe([[0.3, -0.42], [0.47, -0.44], [0.52, -0.34], [0.42, -0.1], [0.18, 0.02], [0.13, 0.16], [0.001, 0.16]], rubber, { seg: 14, ...right });
    k.tube(0.46, 0.46, 0.02, '#3b1a18', { at: [0, -0.4, 0], seg: 12, ...right });
  });
  const left = { part: Part.ArmL, pivot: [0, 2.16, -0.92] as const };
  k.blob([0.34, 0.36, 0.3], vest, { at: [0, 2.14, -0.94], seg: 9, ...left });
  k.limb([0, 2.1, -0.98], [0.1, 1.3, -1.26], 0.25, 0.18, skin, { seg: 9, ...left });
  k.blob([0.24, 0.24, 0.22], skin, { at: [0.12, 1.18, -1.28], seg: 8, ...left });
  k.lathe([[0.001, 0.42], [0.26, 0.42], [0.36, 0.88], [0.31, 0.88], [0.27, 0.72], [0.001, 0.72]], '#7f7a72', { at: [0.14, 0, -1.3], seg: 12, ...left });
  k.hoop(0.32, 0.025, hair, { at: [0.14, 0.86, -1.3], arc: Math.PI, seg: 8, ...left });
  return { geometry: k.build(), gait: { leg: 0.42, arm: 0.28, bob: 0.13, lean: 0.03, stride: 0.3, sway: 0.13 } };
}

export function roadrage(): UnitLook {
  const k = new Toy();
  const paint = '#b8481f';
  const deep = '#8c3318';
  const tar = '#2c2c36';
  const metal = '#8f8d8c';
  const chalk = '#d2cab8';
  const flame = '#ffa22e';
  k.block(2.7, 0.52, 1.46, paint, { at: [-0.05, 0.92, 0], r: 0.16 });
  k.block(1.4, 0.3, 1.62, deep, { at: [-0.6, 0.86, 0], r: 0.1 });
  k.block(1.16, 0.5, 1.26, tar, { at: [-0.52, 1.36, 0], r: 0.12, taper: [0.66, 0.84] });
  k.block(0.8, 0.12, 1.1, paint, { at: [-0.52, 1.62, 0], r: 0.05 });
  k.block(0.24, 0.1, 0.24, chalk, { at: [-1.25, 1.22, 0], r: 0.04 });
  // Spoiler, for the school run.
  k.mirror((s) => k.limb([-1.2, 1.12, 0.5 * s], [-1.36, 1.55, 0.5 * s], 0.05, 0.05, tar));
  k.block(0.44, 0.08, 1.7, paint, { at: [-1.38, 1.58, 0], rot: [0, 0, 0.2], r: 0.035 });
  k.mirror((s) => {
    for (const [x, r, w] of [[0.86, 0.46, 0.4], [-0.82, 0.6, 0.5]] as const) {
      const wheel = { part: Part.Wheel, pivot: [x, r, 0] as const };
      const z = (0.72 + w / 2) * s;
      k.tube(r, r, w, tar, { at: [x, r, z], rot: [Math.PI / 2, 0, 0], seg: 14, ...wheel });
      k.tube(r * 0.55, r * 0.5, w + 0.05, metal, { at: [x, r, z], rot: [Math.PI / 2, 0, 0], seg: 8, ...wheel });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        k.bit(0.13, 0.13, w + 0.02, '#3b3b47', { at: [x + Math.cos(a) * r, r + Math.sin(a) * r, z], rot: [0, 0, a], ...wheel });
      }
      k.block(r * 2.1, 0.14, w + 0.12, deep, { at: [x, r * 2 + 0.03, z - 0.04 * s], r: 0.06 });
    }
    // Headlights narrowed.
    k.block(0.16, 0.32, 0.46, flame, { at: [1.25, 1.02, 0.44 * s], rot: [-0.3 * s, 0, 0], r: 0.06, glow: 1 });
    k.bit(0.1, 0.13, 0.13, tar, { at: [1.31, 1.0, 0.36 * s], rot: [-0.3 * s, 0, 0] });
    k.block(0.34, 0.15, 0.68, deep, { at: [1.24, 1.21, 0.44 * s], rot: [-0.36 * s, 0, 0], r: 0.05 });
    for (const [i, x] of [-0.2, -0.45, -0.7].entries()) k.limb([x + 0.1, 0.62, 0.84 * s], [x - 0.16, 0.5 + i * 0.02, 1.0 * s], 0.09, 0.09, metal, { seg: 7 });
    k.limb([-1.2, 0.6, 0.52 * s], [-1.6, 0.78, 0.56 * s], 0.12, 0.15, metal, { seg: 9 });
    k.cone(0.16, 0.5, flame, { at: [-1.82, 0.88, 0.58 * s], rot: [0, 0, 1.15], seg: 7, glow: 1, part: Part.Float });
    k.cone(0.09, 0.3, '#fff0c8', { at: [-1.75, 0.85, 0.58 * s], rot: [0, 0, 1.15], seg: 6, glow: 1, part: Part.Float });
  });
  // The mouth: radiator below, bonnet above.
  k.block(0.3, 0.56, 1.3, '#1d161d', { at: [1.2, 0.76, 0], r: 0.05 });
  for (let i = 0; i < 7; i++) {
    const z = -0.51 + i * 0.17;
    k.cone(0.105, 0.3, chalk, { at: [1.37, 0.6, z], rot: [0, 0, -0.15], seg: 4 });
    if (i < 6) k.cone(0.09, 0.22, chalk, { at: [1.36, 0.9, z + 0.085], rot: [Math.PI, 0, 0.15], seg: 4 });
  }
  k.block(0.26, 0.2, 1.66, metal, { at: [1.34, 0.38, 0], r: 0.07 });
  k.block(0.06, 0.18, 0.5, chalk, { at: [1.48, 0.38, 0], r: 0.02 });
  k.bit(0.94, 0.03, 1.1, '#1d161d', { at: [0.66, 1.185, 0] });
  for (const z of [-0.3, 0, 0.3]) k.bit(0.6, 0.03, 0.09, flame, { at: [0.66, 1.2, z], glow: 1 });
  const lid = { part: Part.Jaw, pivot: [0.14, 1.14, 0] as const };
  k.block(1.06, 0.16, 1.24, paint, { at: [0.68, 1.19, 0], rot: [0, 0, -0.04], r: 0.06, ...lid });
  k.mirror((s) => k.bit(1.0, 0.02, 0.14, chalk, { at: [0.68, 1.275, 0.34 * s], rot: [0, 0, -0.04], ...lid }));
  k.block(0.56, 0.3, 0.52, metal, { at: [0.62, 1.4, 0], r: 0.06, ...lid });
  k.block(0.3, 0.2, 0.62, tar, { at: [0.74, 1.62, 0], r: 0.06, ...lid });
  k.bit(0.06, 0.12, 0.46, flame, { at: [0.9, 1.62, 0], glow: 1, ...lid });
  // Driver, mostly out of the sunroof.
  const man: Vec3 = [-0.5, 1.6, 0];
  k.lathe([[0.001, 0], [0.34, 0], [0.4, 0.24], [0.26, 0.46], [0.001, 0.5]], chalk, { at: man, seg: 10 });
  k.bit(0.05, 0.34, 0.1, tar, { at: [-0.13, 1.84, 0], rot: [0, 0, 0.25] });
  const head = { part: Part.Head, pivot: [-0.45, 2.02, 0] as const };
  k.blob([0.31, 0.3, 0.32], '#c4553a', { at: [-0.4, 2.24, 0], seg: 11, ...head });
  k.blob([0.12, 0.15, 0.18], '#3b1218', { at: [-0.13, 2.14, 0], seg: 8, ...head });
  k.bit(0.05, 0.05, 0.2, chalk, { at: [-0.04, 2.23, 0], ...head });
  k.mirror((s) => {
    k.blob([0.06, 0.08, 0.08], '#fff3da', { at: [-0.13, 2.35, 0.12 * s], ...head });
    k.bit(0.04, 0.04, 0.04, tar, { at: [-0.06, 2.34, 0.11 * s], ...head });
    k.bit(0.09, 0.06, 0.2, tar, { at: [-0.12, 2.45, 0.13 * s], rot: [-0.5 * s, 0, 0], ...head });
    k.blob([0.2, 0.12, 0.09], tar, { at: [-0.46, 2.32, 0.27 * s], ...head });
  });
  k.limb([-0.5, 1.94, 0.3], [-0.12, 1.74, 0.62], 0.12, 0.1, chalk, { seg: 7 });
  k.limb([-0.14, 1.74, 0.6], [0.02, 1.68, 0.62], 0.09, 0.1, '#c4553a', { seg: 7 });
  const fist = { part: Part.ArmL, pivot: [-0.5, 1.94, -0.32] as const };
  k.limb([-0.5, 1.94, -0.32], [-0.1, 2.16, -0.66], 0.12, 0.1, chalk, { seg: 7, ...fist });
  k.limb([-0.1, 2.14, -0.66], [0.0, 2.42, -0.64], 0.09, 0.08, '#c4553a', { seg: 7, ...fist });
  k.block(0.24, 0.24, 0.24, '#c4553a', { at: [0.02, 2.54, -0.64], r: 0.08, ...fist });
  return { geometry: k.build(), gait: { leg: 0, arm: 0.5, bob: 0.07, lean: 0.05, stride: 0.7, sway: 0.03 } };
}

/** Half person, half shredder. The smile is on a stick. */
export function hr(): UnitLook {
  const k = new Toy();
  const blazer = '#4a5478';
  const bin = '#363d52';
  const trim = '#8a94a6';
  const paper = '#dfe6ee';
  const skin = '#b39590';
  const hair = '#2a2338';
  const cold = '#e9fbff';
  k.block(1.36, 1.0, 1.62, bin, { at: [0, 0.98, 0], r: 0.14, taper: [0.86, 0.88] });
  k.block(1.3, 0.2, 1.56, trim, { at: [0, 1.52, 0], r: 0.07 });
  k.bit(0.14, 0.03, 1.1, '#141726', { at: [0.4, 1.63, 0] });
  for (let i = 0; i < 8; i++) k.cone(0.06, 0.12, cold, { at: [0.33, 1.66, -0.49 + i * 0.14], seg: 4 });
  k.bit(0.1, 0.3, 0.72, paper, { at: [0.4, 1.78, 0.04], rot: [0, 0, -0.1] });
  k.block(0.05, 0.42, 0.9, '#20263a', { at: [0.66, 1.0, 0], r: 0.02 });
  for (const z of [-0.3, -0.1, 0.1, 0.3]) k.bit(0.05, 0.3, 0.07, trim, { at: [0.68, 1.0, z] });
  k.bit(0.05, 0.08, 0.08, '#ff9a3c', { at: [0.62, 1.36, 0.6], glow: 1 });
  // Former employees.
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const at: Vec3 = [Math.cos(a) * 0.66, 0.62, Math.sin(a) * 0.78];
    k.drape(0.17, 0.52 + (i % 3) * 0.05, i % 4 === 1 ? trim : paper, at, { cuts: 3, thick: 0.03, rot: [0, -a, 0] });
  }
  k.block(0.56, 0.86, 0.72, blazer, { at: [-0.06, 2.0, 0], r: 0.15, taper: [0.95, 1.42] });
  k.plate([[-0.17, 0.32], [0.17, 0.32], [0, -0.32]], 0.05, paper, { at: [0.225, 2.14, 0], rot: [0, Math.PI / 2, 0] });
  k.mirror((s) => k.limb([0.18, 2.42, 0.18 * s], [0.27, 1.92, 0.02 * s], 0.025, 0.025, '#58c7dd', { seg: 4 }));
  k.block(0.05, 0.24, 0.2, cold, { at: [0.29, 1.82, 0], r: 0.02, glow: 1 });
  k.limb([-0.02, 2.36, 0], [0.02, 2.62, 0], 0.12, 0.11, skin, { seg: 8 });
  const head = { part: Part.Head, pivot: [0, 2.5, 0] as const };
  k.blob([0.34, 0.4, 0.34], skin, { at: [0.06, 2.86, 0], seg: 12, ...head });
  k.blob([0.42, 0.42, 0.48], hair, { at: [-0.08, 3.0, 0], seg: 13, ...head });
  k.mirror((s) => {
    k.block(0.46, 0.5, 0.17, hair, { at: [0.0, 2.72, 0.36 * s], rot: [0.12 * s, 0, 0], r: 0.07, ...head });
    k.bit(0.04, 0.04, 0.12, hair, { at: [0.4, 2.9, 0.14 * s], ...head });
  });
  k.block(0.22, 0.14, 0.66, hair, { at: [0.26, 3.13, 0], rot: [0, 0, -0.35], r: 0.05, ...head });
  k.bit(0.04, 0.03, 0.16, '#6b3f4a', { at: [0.38, 2.66, 0], ...head });

  const arm = (s: -1 | 1, from: Vec3, elbow: Vec3, to: Vec3): Pick<PieceOptions, 'part' | 'pivot'> => {
    const move = { part: s < 0 ? Part.ArmL : Part.ArmR, pivot: from };
    k.limb(from, elbow, 0.12, 0.1, blazer, { seg: 7, ...move });
    k.limb(elbow, to, 0.1, 0.08, blazer, { seg: 7, ...move });
    k.blob([0.12, 0.12, 0.11], skin, { at: to, seg: 7, ...move });
    return move;
  };
  // Right: a pleasant expression, held slightly to one side.
  const mask = arm(1, [0, 2.3, 0.5], [0.24, 1.98, 0.92], [0.66, 2.26, 0.6]);
  k.limb([0.67, 2.14, 0.6], [0.74, 2.56, 0.5], 0.03, 0.03, trim, { seg: 5, ...mask });
  k.group({ at: [0.76, 2.86, 0.42], rot: [0, -0.3, 0.1] }, () => {
    k.tube(0.37, 0.37, 0.05, '#f0e3c0', { rot: [0, 0, -Math.PI / 2], seg: 16, glow: 0.45, ...mask });
    k.hoop(0.21, 0.035, hair, { at: [0.035, 0.0, 0], rot: [0, Math.PI / 2, Math.PI], arc: Math.PI, seg: 9, ...mask });
    k.mirror((s) => k.bit(0.05, 0.13, 0.06, hair, { at: [0.02, 0.13, 0.12 * s], ...mask }));
  });
  // Left: your file. It is quite thick.
  const file = arm(-1, [0, 2.3, -0.5], [0.12, 1.96, -0.98], [0.5, 2.1, -1.0]);
  for (const [i, c] of [paper, '#58708f', trim, blazer].entries()) k.block(0.07, 0.62, 0.48, c, { at: [0.46 - i * 0.08, 2.4, -1.02 - i * 0.05], rot: [0.12 * i - 0.1, 0.1, 0.1], r: 0.02, ...file });
  // The second pair is for being supportive.
  const tissues = arm(1, [0.04, 1.98, 0.42], [0.3, 1.72, 0.88], [0.72, 1.74, 0.82]);
  k.block(0.26, 0.2, 0.42, '#7fa3a8', { at: [0.8, 1.88, 0.82], r: 0.04, ...tissues });
  k.cone(0.12, 0.26, paper, { at: [0.8, 2.08, 0.82], rot: [0.2, 0, 0.1], seg: 5, ...tissues });
  const mug = arm(-1, [0.04, 1.98, -0.42], [0.36, 1.68, -0.76], [0.8, 1.76, -0.52]);
  k.tube(0.12, 0.11, 0.24, paper, { at: [0.86, 1.88, -0.5], seg: 9, ...mug });
  return { geometry: k.build(), gait: { leg: 0, arm: 0.1, bob: 0.04, lean: 0.13, stride: 0.35, sway: 0.05 } };
}

/** The operator went up on the roof to fix something and is now part of the ride. */
export function carousel(): UnitLook {
  const k = new Toy();
  const rose = '#b9747c';
  const cream = '#dccda6';
  const mint = '#7f9f8c';
  const plum = '#43344f';
  const bulb = '#ffe27a';
  const chalk = '#fff6e2';
  const spin = { part: Part.Spin, pivot: [0, 0, 0] as const };
  // It should not have feet.
  for (const [x, z] of [[0.95, 0.8], [0.95, -0.8], [-0.95, 0.8], [-0.95, -0.8]] as const) {
    const move = { part: x * z > 0 ? Part.LegR : Part.LegL, pivot: [x, 0.5, z] as const };
    k.limb([x, 0.6, z], [x, 0.12, z], 0.18, 0.14, cream, { seg: 8, ...move });
    k.block(0.6, 0.24, 0.38, plum, { at: [x + 0.12, 0.12, z], r: 0.08, ...move });
  }
  k.lathe([[0.001, 0.38], [1.5, 0.38], [1.78, 0.46], [1.78, 0.62], [1.62, 0.68], [0.001, 0.68]], rose, { seg: 20, ...spin });
  k.lathe([[1.78, 0.5], [1.81, 0.5], [1.81, 0.58], [1.78, 0.58]], cream, { seg: 20, ...spin });
  k.tube(0.5, 0.6, 1.4, mint, { at: [0, 1.3, 0], seg: 12, ...spin });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.bit(0.04, 1.1, 0.26, i % 2 ? bulb : cream, { at: [Math.cos(a) * 0.56, 1.3, Math.sin(a) * 0.56], rot: [0, -a, 0.06], glow: i % 2 ? 0.8 : 0, ...spin });
  }
  const wedges = 14;
  const roof: readonly (readonly [number, number])[] = [[1.22, 1.96], [1.34, 1.94], [1.32, 2.08], [0.8, 2.28], [0.4, 2.5], [0.001, 2.52]];
  for (let i = 0; i < wedges; i++) {
    const step = (Math.PI * 2) / wedges;
    const a = i * step;
    k.add(new LatheGeometry(roof.map(([x, y]) => new Vector2(x, y)), 1, a, step), i % 2 ? cream : rose, spin);
    // Lathe angles start on +z.
    const mid = a + step / 2;
    const at = (r: number, y: number): Vec3 => [Math.sin(mid) * r, y, Math.cos(mid) * r];
    k.blob([0.25, 0.17, 0.06], i % 2 ? rose : cream, { at: at(1.26, 1.92), rot: [0, mid, 0], seg: 7, ...spin });
    if (i % 2) k.blob(0.08, bulb, { at: at(1.35, 2.03), seg: 5, glow: 1, ...spin });
  }
  k.tube(1.22, 1.22, 0.04, plum, { at: [0, 1.95, 0], seg: 14, ...spin });

  const head = { part: Part.Head, pivot: [0, 2.35, 0] as const };
  k.group({ at: [0, 0.24, 0], scale: 0.9 }, () => {
    k.lathe([[0.001, 2.34], [0.66, 2.4], [0.72, 2.5], [0.4, 2.62], [0.001, 2.62]], cream, { seg: 9, ...head });
    k.blob([0.6, 0.58, 0.64], '#e3d7bd', { at: [0.04, 3.0, 0], seg: 15, ...head });
    k.plate([[-0.36, 0.18], [0, 0.05], [0.36, 0.18], [0.29, -0.1], [0.13, -0.22], [-0.13, -0.22], [-0.29, -0.1]], 0.2, '#4a1f2c', { at: [0.5, 2.86, 0], rot: [0, Math.PI / 2, 0], ...head });
    for (let i = 0; i < 5; i++) {
      const z = -0.22 + i * 0.11;
      k.bit(0.08, 0.12, 0.095, chalk, { at: [0.61 - Math.abs(z) * 0.1, 2.83 + z * z * 0.8, z], ...head });
    }
    k.blob([0.13, 0.13, 0.13], '#c2503f', { at: [0.68, 3.02, 0], seg: 8, ...head });
    k.mirror((s) => {
      k.blob([0.1, 0.17, 0.15], chalk, { at: [0.52, 3.2, 0.21 * s], seg: 9, glow: 0.7, ...head });
      k.blob([0.05, 0.07, 0.06], plum, { at: [0.615, 3.19 + 0.05 * s, 0.21 * s - 0.04], seg: 6, ...head });
      k.block(0.1, 0.07, 0.3, plum, { at: [0.47, 3.42, 0.24 * s], rot: [0.4 * s, 0, 0], r: 0.03, ...head });
      k.tube(0.11, 0.11, 0.05, rose, { at: [0.52, 2.98, 0.38 * s], rot: [0, -0.7 * s, -Math.PI / 2], seg: 9, ...head });
      k.blob([0.25, 0.25, 0.2], '#a5573c', { at: [-0.1, 3.1, 0.62 * s], seg: 8, ...head });
    });
    // Ringmaster's hat, second-hand.
    k.group({ at: [-0.08, 3.5, -0.12], rot: [-0.22, 0, 0.16] }, () => {
      k.tube(0.48, 0.48, 0.06, plum, { seg: 14, ...head });
      k.tube(0.36, 0.3, 0.32, plum, { at: [0, 0.18, 0], seg: 12, ...head });
      k.tube(0.32, 0.31, 0.12, rose, { at: [0, 0.09, 0], seg: 12, ...head });
    });
  });
  // Horses that have been running since 1974.
  const coats = [cream, mint, '#9b8bb0', cream, rose] as const;
  for (const [i, coat] of coats.entries()) {
    const a = (i / coats.length) * Math.PI * 2 + 0.5;
    const lift = (i % 2) * 0.16;
    k.group({ at: [Math.cos(a) * 1.42, 1.2 + lift, Math.sin(a) * 1.42], rot: [0, -a - Math.PI / 2, 0], scale: 0.92 }, () => {
      k.limb([0, -0.62 - lift, 0], [0, 0.9 - lift, 0], 0.035, 0.035, bulb, { seg: 5, ...spin });
      k.blob([0.44, 0.21, 0.19], coat, { seg: 9, ...spin });
      k.limb([0.28, 0.05, 0], [0.52, 0.42, 0], 0.16, 0.1, coat, { seg: 7, ...spin });
      k.limb([0.44, 0.46, 0], [0.82, 0.36, 0], 0.13, 0.08, coat, { seg: 7, ...spin });
      k.limb([0.52, 0.28, 0], [0.72, 0.18, 0], 0.07, 0.05, coat, { seg: 6, ...spin });
      k.limb([0.18, 0.2, 0], [0.46, 0.6, 0], 0.05, 0.08, plum, { seg: 5, ...spin });
      k.block(0.3, 0.09, 0.4, i === 4 ? cream : rose, { at: [-0.04, 0.19, 0], r: 0.04, ...spin });
      k.limb([-0.4, 0.06, 0], [-0.66, -0.2, 0], 0.09, 0.03, plum, { seg: 5, ...spin });
      k.mirror((s) => {
        k.blob([0.05, 0.06, 0.03], chalk, { at: [0.56, 0.5, 0.11 * s], ...spin });
        k.limb([0.28, -0.08, 0.11 * s], [0.52 + 0.06 * s, -0.24, 0.12 * s], 0.07, 0.05, coat, { seg: 5, ...spin });
        k.limb([0.5 + 0.06 * s, -0.22, 0.12 * s], [0.42, -0.42, 0.12 * s], 0.05, 0.05, plum, { seg: 5, ...spin });
        k.limb([-0.3, -0.08, 0.11 * s], [-0.56 + 0.06 * s, -0.36, 0.12 * s], 0.07, 0.045, coat, { seg: 5, ...spin });
      });
    });
  }
  return { geometry: k.build(), gait: { leg: 0.5, arm: 0, bob: 0.1, lean: 0.04, stride: 0.5, sway: 0.07 } };
}
