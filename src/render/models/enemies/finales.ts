import { LatheGeometry, Vector2 } from 'three';
import { Part, type PieceOptions } from '../../kit';
import type { UnitLook } from '../../units';
import { Toy, type Vec3 } from './toy';

type Move = Pick<PieceOptions, 'part' | 'pivot'>;

/** A camel coat with a tenement inside it. */
export function landlord(): UnitLook {
  const k = new Toy();
  const camel = '#b98b55';
  const fold = '#99703f';
  const velvet = '#4a2f2c';
  const brick = '#8a4433';
  const mortar = '#73372b';
  const stone = '#c9b48c';
  const lit = '#ffc83d';
  const out = '#3b2a3a';
  const skin = '#c48f73';
  const brass = '#f0b63a';
  k.legs({ hip: 1.3, gap: 0.52, r: 0.36, color: velvet, shoe: '#2c1d22', size: [1.2, 0.42, 0.62], thin: 0.85 });

  // The building.
  k.block(1.3, 2.42, 2.0, brick, { at: [0.12, 2.31, 0], r: 0.05 });
  for (const y of [1.62, 2.38, 3.14]) k.bit(1.34, 0.07, 2.04, mortar, { at: [0.12, y - 0.24, 0] });
  k.block(1.46, 0.16, 2.1, stone, { at: [0.12, 1.16, 0], r: 0.04 });
  k.block(1.5, 0.16, 2.1, stone, { at: [0.12, 3.52, 0], r: 0.04 });
  for (const [row, y] of [1.7, 2.46, 3.16].entries()) {
    for (const [col, z] of [-0.6, 0, 0.6].entries()) {
      const on = (row * 3 + col) % 4 !== 1;
      if (row === 0 && col === 1) continue;
      k.bit(0.06, 0.5, 0.42, stone, { at: [0.775, y, z] });
      k.bit(0.06, 0.4, 0.32, on ? lit : out, { at: [0.79, y, z], glow: on ? 1 : 0 });
      k.bit(0.05, 0.4, 0.03, stone, { at: [0.81, y, z] });
      k.bit(0.05, 0.03, 0.32, stone, { at: [0.81, y + 0.04, z] });
      k.block(0.14, 0.06, 0.5, stone, { at: [0.82, y - 0.27, z], r: 0.02 });
    }
  }
  // Somebody is home, and not answering.
  k.blob([0.03, 0.08, 0.07], out, { at: [0.815, 2.4, 0.66] });
  k.bit(0.03, 0.12, 0.17, out, { at: [0.815, 2.32, 0.66] });
  k.bit(0.07, 0.72, 0.4, '#3f5a50', { at: [0.785, 1.6, 0] });
  k.bit(0.08, 0.12, 0.3, lit, { at: [0.79, 1.86, 0], glow: 1 });
  k.block(0.34, 0.1, 0.56, stone, { at: [0.88, 1.2, 0], r: 0.03 });
  // Washing between the lapels.
  k.limb([0.98, 2.94, -0.86], [0.98, 2.94, 0.86], 0.012, 0.012, velvet, { seg: 3 });
  for (const [z, c, w] of [[-0.42, '#d9c9a4', 0.24], [0.04, '#7d5a4c', 0.3], [0.44, '#d9c9a4', 0.2]] as const) k.drape(w, 0.3, c, [0.98, 2.94, z], { cuts: 2, thick: 0.025 });

  // The coat.
  k.block(0.46, 3.0, 2.5, camel, { at: [-0.7, 2.3, 0], r: 0.2, taper: [1, 1.06] });
  k.mirror((s) => {
    k.block(1.5, 3.0, 0.34, camel, { at: [0.02, 2.24, 1.14 * s], rot: [-0.05 * s, 0, 0], r: 0.13 });
    k.block(0.22, 2.3, 0.44, fold, { at: [0.8, 1.92, 1.1 * s], rot: [0, 0.35 * s, 0], r: 0.08 });
    k.plate([[-0.3, 0.75], [0.34, 0.55], [0.2, -0.05], [0.34, -0.15], [-0.1, -0.95], [-0.3, -0.5]], 0.12, velvet, { at: [0.93, 3.1, 0.98 * s], rot: [0, Math.PI / 2 + (s < 0 ? 0 : Math.PI), 0], bevel: 0.03 });
    k.block(1.44, 0.72, 0.98, camel, { at: [-0.06, 3.76, 0.98 * s], rot: [0.16 * s, 0, 0], r: 0.27 });
    k.drape(1.2, 1.12, camel, [-0.76, 1.16, 0.62 * s], { cuts: 5, thick: 0.12, top: fold, tilt: 0.12 });
    k.blob([0.09, 0.09, 0.05], velvet, { at: [0.9, 1.5, 1.24 * s], seg: 7 });
  });
  k.block(0.08, 0.24, 1.5, fold, { at: [-0.95, 2.3, 0], r: 0.03 });
  k.mirror((s) => k.blob([0.05, 0.09, 0.09], velvet, { at: [-1.0, 2.3, 0.6 * s], seg: 7 }));
  k.bit(0.04, 1.36, 0.05, fold, { at: [-0.93, 1.5, 0] });
  k.block(1.3, 0.34, 1.5, camel, { at: [-0.1, 3.86, 0], r: 0.14 });
  k.block(1.12, 0.36, 1.18, velvet, { at: [0.0, 4.06, 0], r: 0.15 });
  // Shoulders come with planning permission.
  k.block(0.5, 0.42, 0.56, brick, { at: [-0.22, 4.2, -1.1], r: 0.04 });
  k.block(0.58, 0.1, 0.64, stone, { at: [-0.22, 4.42, -1.1], r: 0.03 });
  for (const [x, h] of [[-0.34, 0.34], [-0.08, 0.26]] as const) k.tube(0.09, 0.12, h, '#a3573c', { at: [x, 4.46 + h / 2, -1.1], seg: 8 });
  k.gem(0.17, '#8d7f86', { at: [-0.38, 5.0, -1.1], part: Part.Float });
  k.gem(0.11, '#8d7f86', { at: [-0.52, 5.24, -1.14], part: Part.Float });
  k.limb([-0.2, 4.1, 1.16], [-0.2, 4.98, 1.16], 0.025, 0.02, out, { seg: 4 });
  for (const [y, w] of [[4.86, 0.5], [4.72, 0.66], [4.58, 0.5]] as const) k.bit(0.03, 0.03, w, out, { at: [-0.2, y, 1.16] });

  const head = { part: Part.Head, pivot: [0.05, 4.05, 0] as const };
  k.block(0.82, 0.76, 0.86, skin, { at: [0.2, 4.46, 0], r: 0.26, taper: [0.88, 0.8], ...head });
  k.block(0.78, 0.3, 1.02, skin, { at: [0.24, 4.2, 0], r: 0.14, ...head });
  k.blob([0.16, 0.14, 0.15], '#cf8f78', { at: [0.66, 4.5, 0], seg: 8, ...head });
  k.bit(0.06, 0.13, 0.56, '#3a1a20', { at: [0.62, 4.26, 0], ...head });
  for (let i = 0; i < 6; i++) k.bit(0.05, 0.1, 0.08, i === 1 ? brass : '#eadfc6', { at: [0.64, 4.265, -0.22 + i * 0.09], glow: i === 1 ? 0.7 : 0, ...head });
  k.limb([0.62, 4.24, 0.24], [0.96, 4.18, 0.34], 0.055, 0.06, velvet, { seg: 7, ...head });
  k.limb([0.95, 4.18, 0.34], [1.0, 4.17, 0.35], 0.055, 0.045, '#ff7a2e', { seg: 7, glow: 1, ...head });
  k.mirror((s) => {
    k.bit(0.05, 0.09, 0.15, lit, { at: [0.59, 4.62, 0.21 * s], glow: 1, ...head });
    k.block(0.18, 0.12, 0.34, velvet, { at: [0.6, 4.72, 0.21 * s], rot: [-0.32 * s, 0, 0], r: 0.045, ...head });
    k.block(0.24, 0.3, 0.1, '#8b7a6c', { at: [0.1, 4.5, 0.42 * s], r: 0.04, ...head });
  });
  k.lathe([[0.001, 0], [0.68, 0.04], [0.72, 0.08], [0.66, 0.1], [0.001, 0.1]], velvet, { at: [0.02, 4.8, 0], rot: [0, 0, 0.16], seg: 18, scale: [1.05, 1, 0.98], ...head });
  k.lathe([[0.5, 0], [0.52, 0.1], [0.46, 0.36], [0.34, 0.46], [0.001, 0.4]], velvet, { at: [0.0, 4.85, 0], rot: [0, 0, 0.16], seg: 14, ...head });
  k.lathe([[0.5, 0.02], [0.535, 0.02], [0.525, 0.14], [0.5, 0.14]], brass, { at: [0.0, 4.85, 0], rot: [0, 0, 0.16], seg: 14, ...head });

  const arm = (s: -1 | 1, hand: Vec3): Move => {
    const move = { part: s < 0 ? Part.ArmL : Part.ArmR, pivot: [0, 3.72, 1.4 * s] as const };
    const elbow: Vec3 = [-0.02, 2.75, 1.74 * s];
    k.limb([0, 3.75, 1.36 * s], elbow, 0.4, 0.36, camel, { seg: 10, ...move });
    k.limb([-0.02, 2.85, 1.74 * s], hand, 0.37, 0.34, camel, { seg: 10, ...move });
    k.limb([hand[0] - 0.08, hand[1] + 0.2, hand[2]], [hand[0], hand[1] - 0.02, hand[2]], 0.4, 0.4, velvet, { seg: 10, ...move });
    k.block(0.56, 0.5, 0.46, skin, { at: [hand[0] + 0.06, hand[1] - 0.22, hand[2]], r: 0.16, ...move });
    for (const x of [-0.12, 0.06, 0.24]) k.bit(0.09, 0.1, 0.5, brass, { at: [hand[0] + x, hand[1] - 0.34, hand[2]], ...move });
    return move;
  };
  arm(-1, [0.3, 1.95, -1.78]);
  const keys = arm(1, [0.42, 2.0, 1.78]);
  const ring: Vec3 = [0.56, 1.22, 1.8];
  // Turned half towards you, so it reads as a ring from any side.
  const yaw = -0.7;
  k.group({ at: ring, rot: [0, yaw, 0] }, () => {
    k.hoop(0.56, 0.065, brass, { seg: 18, glow: 0.35, ...keys });
    for (const [i, a] of [-0.95, -0.45, 0, 0.45, 0.95].entries()) {
      k.group({ at: [Math.sin(a) * 0.56, -Math.cos(a) * 0.56, i % 2 ? 0.1 : -0.06], rot: [0, 0, a * 0.62] }, () => {
        const len = i === 2 ? 0.52 : 0.62;
        const tint = i % 2 ? '#c98f35' : brass;
        k.hoop(0.13, 0.045, tint, { at: [0, -0.06, 0], seg: 8, glow: 0.3, ...keys });
        k.limb([0, -0.14, 0], [0, -0.14 - len, 0], 0.045, 0.045, tint, { seg: 5, glow: 0.3, ...keys });
        k.bit(0.2, 0.08, 0.06, tint, { at: [0.1, -0.1 - len, 0], glow: 0.3, ...keys });
        k.bit(0.14, 0.07, 0.06, tint, { at: [0.08, 0.04 - len, 0], glow: 0.3, ...keys });
      });
    }
  });
  return { geometry: k.build(), gait: { leg: 0.42, arm: 0.24, bob: 0.13, lean: 0.04, stride: 0.22, sway: 0.05 } };
}

/** Eleven lanes in a pile. */
export function gridlock(): UnitLook {
  const k = new Toy();
  const tar = '#2b2c36';
  const glass = '#3d4a5c';
  const chalk = '#cfc7b6';
  const orange = '#c95f27';
  const amber = '#ffb52e';
  const red = '#ff4a26';
  /** A car about 1.9 long, nose to +x, centred. `dent` squashes the cabin. */
  const car = (color: string, o: { at: Vec3; rot: Vec3; scale?: Vec3; dent?: number; lamps?: 'on' | 'off' }, move: Move = {}): void => {
    const dent = o.dent ?? 0;
    k.group({ at: o.at, rot: o.rot, scale: o.scale ?? [1, 1, 1] }, () => {
      k.block(1.9, 0.4, 0.92, color, { r: 0.13, ...move });
      k.block(1.04, 0.38, 0.8, glass, { at: [-0.12, 0.34 - dent, 0], rot: [dent * 0.6, 0, dent], r: 0.08, taper: [0.7, 0.86], ...move });
      k.block(0.72, 0.08, 0.7, color, { at: [-0.12, 0.54 - dent, 0], rot: [dent * 0.6, 0, dent], r: 0.035, ...move });
      k.block(0.12, 0.13, 0.94, chalk, { at: [0.95, -0.1, 0], r: 0.045, ...move });
      k.bit(0.12, 0.12, 0.9, chalk, { at: [-0.94, -0.1, 0], ...move });
      k.bit(0.04, 0.12, 0.36, tar, { at: [0.945, 0.04, 0], ...move });
      k.mirror((s) => {
        k.block(0.08, 0.15, 0.2, o.lamps === 'on' ? amber : chalk, { at: [0.94, 0.06, 0.31 * s], r: 0.03, glow: o.lamps === 'on' ? 1 : 0, ...move });
        k.bit(0.05, 0.11, 0.18, '#7d2a20', { at: [-0.945, 0.06, 0.32 * s], ...move });
        for (const x of [0.56, -0.58]) k.tube(0.23, 0.23, 0.17, tar, { at: [x, -0.18, 0.42 * s], rot: [Math.PI / 2, 0, 0], seg: 9, ...move });
      });
    });
  };
  const slate = '#5c6675';
  const mud = '#7b6a58';
  const rust = '#96492a';
  const cream = '#a9a08d';

  // Legs: parked on their noses, standing in tyres.
  k.mirror((s) => {
    const move = { part: s < 0 ? Part.LegL : Part.LegR, pivot: [0, 1.95, 0.72 * s] as const };
    car(s < 0 ? rust : slate, { at: [0.02, 1.22, 0.74 * s], rot: [0, s < 0 ? 0.25 : -0.2, -Math.PI / 2 + 0.06], dent: 0.1 }, move);
    for (const [y, dx] of [[0.18, 0.08], [0.48, 0]] as const) {
      k.tube(0.56, 0.6, 0.3, tar, { at: [0.06 + dx, y, 0.76 * s], seg: 12, ...move });
      k.tube(0.3, 0.3, 0.31, '#5b5c66', { at: [0.06 + dx, y, 0.76 * s], seg: 8, ...move });
    }
  });
  // Hips to chest.
  car(cream, { at: [0, 2.12, 0], rot: [0.05, -Math.PI / 2 + 0.12, 0], scale: [1.05, 1, 1.15], dent: 0.16 });
  car(rust, { at: [0.12, 2.72, 0.1], rot: [0.1, 0.2, 0.1], scale: [1.0, 1.05, 1.3], lamps: 'on', dent: 0.05 });
  // A bus across the shoulders.
  k.group({ at: [-0.05, 3.62, 0], rot: [0.05, 0.04, 0] }, () => {
    k.block(1.2, 0.98, 3.1, orange, { r: 0.2 });
    k.block(1.23, 0.36, 2.8, glass, { at: [0, 0.18, 0], r: 0.06 });
    for (const z of [-0.93, -0.31, 0.31, 0.93]) k.bit(1.26, 0.38, 0.1, orange, { at: [0, 0.18, z] });
    for (const z of [-0.62, 0.62]) k.bit(1.25, 0.24, 0.42, '#e8b45a', { at: [0.0, 0.16, z], glow: 0.7 });
    k.bit(1.24, 0.12, 3.0, chalk, { at: [0, -0.2, 0] });
  });
  car(slate, { at: [-0.72, 3.0, 0], rot: [0, Math.PI / 2, 0.5], scale: [0.95, 1, 1], dent: 0.1 });
  car(mud, { at: [-0.34, 4.28, -0.8], rot: [0.12, 0.7, 0.14], scale: [0.72, 0.8, 0.8], dent: 0.14 });

  // Head: one set of lights, both on red.
  const head = { part: Part.Head, pivot: [0.4, 4.0, 0.1] as const };
  k.limb([0.3, 4.0, 0.1], [0.62, 4.6, 0.1], 0.22, 0.18, '#5b5c66', { seg: 8, ...head });
  k.group({ at: [0.8, 4.78, 0.1], rot: [0, 0, 0.3], scale: 1.14 }, () => {
    k.block(0.5, 0.56, 1.36, tar, { r: 0.12, ...head });
    k.block(0.08, 0.68, 1.5, chalk, { at: [-0.12, 0, 0], r: 0.03, ...head });
    for (const [z, c, g] of [[-0.42, red, 1], [0, '#6d5526', 0], [0.42, red, 1]] as const) {
      k.tube(0.2, 0.2, 0.08, c, { at: [0.27, 0.0, z], rot: [0, 0, -Math.PI / 2], seg: 12, glow: g, ...head });
      k.block(0.18, 0.08, 0.44, tar, { at: [0.31, 0.22, z], rot: [-0.45 * Math.sign(z), 0, 0], r: 0.03, ...head });
    }
    k.block(0.34, 0.24, 0.9, '#8d8a84', { at: [0.06, -0.38, 0], r: 0.07, ...head });
    for (const z of [-0.3, -0.15, 0, 0.15, 0.3]) k.bit(0.05, 0.17, 0.06, tar, { at: [0.225, -0.38, z], ...head });
  });
  // Every sign it ignored.
  const post = (from: Vec3, to: Vec3): void => { k.limb(from, to, 0.045, 0.045, '#8d8a84', { seg: 5 }); };
  post([-0.2, 4.0, 0.9], [-0.34, 5.3, 1.24]);
  k.group({ at: [-0.3, 5.24, 1.24], rot: [0.25, 0, 0.1] }, () => {
    k.tube(0.38, 0.38, 0.06, orange, { rot: [0, 0, -Math.PI / 2], seg: 14 });
    k.tube(0.29, 0.29, 0.08, chalk, { rot: [0, 0, -Math.PI / 2], seg: 12 });
    k.bit(0.1, 0.1, 0.4, tar, {});
  });
  post([-0.4, 4.4, -0.9], [-0.62, 5.2, -1.3]);
  k.block(0.07, 0.52, 0.52, amber, { at: [-0.58, 5.2, -1.3], rot: [Math.PI / 4 - 0.3, 0, 0.1], r: 0.03 });
  k.bit(0.09, 0.3, 0.08, tar, { at: [-0.57, 5.2, -1.3], rot: [-0.3, 0, 0.1] });
  post([-0.5, 3.9, 0.3], [-0.9, 5.1, 0.24]);
  k.plate([[-0.36, -0.26], [0.36, -0.26], [0, 0.38]], 0.06, chalk, { at: [-0.88, 5.14, 0.24], rot: [0, Math.PI / 2, 0] });
  for (const [x, y, z, a] of [[0.16, 4.12, 1.2, 0.2], [-0.3, 4.12, 1.36, 0.35]] as const) {
    k.group({ at: [x, y, z], rot: [a, 0, 0] }, () => {
      k.bit(0.44, 0.05, 0.44, orange, {});
      k.cone(0.17, 0.52, orange, { at: [0, 0.27, 0], seg: 9 });
      k.tube(0.09, 0.125, 0.12, chalk, { at: [0, 0.27, 0], seg: 9 });
    });
  }

  k.mirror((s) => {
    const move = { part: s < 0 ? Part.ArmL : Part.ArmR, pivot: [0, 3.65, 1.7 * s] as const };
    k.tube(0.6, 0.6, 0.42, tar, { at: [0, 3.6, 1.72 * s], rot: [Math.PI / 2, 0, 0], seg: 14, ...move });
    k.tube(0.33, 0.33, 0.46, '#8d8a84', { at: [0, 3.6, 1.72 * s], rot: [Math.PI / 2, 0, 0], seg: 9, ...move });
    car(s < 0 ? cream : mud, { at: [0.14, 2.6, 1.86 * s], rot: [0.1 * s, s < 0 ? 0.5 : -0.4, -Math.PI / 2 + 0.16], dent: 0.08 }, move);
    // Fists are lorry cabs, grille first.
    k.group({ at: [0.42, 1.28, 1.96 * s], rot: [0, 0, 0.1] }, () => {
      k.block(1.0, 0.9, 0.98, s < 0 ? slate : rust, { r: 0.17, ...move });
      k.bit(0.05, 0.28, 0.76, glass, { at: [0.49, 0.2, 0], ...move });
      k.block(0.14, 0.22, 1.02, chalk, { at: [0.48, -0.3, 0], r: 0.05, ...move });
      for (const z of [-0.33, 0.33]) k.block(0.08, 0.15, 0.2, amber, { at: [0.51, -0.08, z], r: 0.03, glow: 1, ...move });
      for (const z of [-0.12, 0, 0.12]) k.bit(0.05, 0.14, 0.06, tar, { at: [0.5, -0.07, z], ...move });
    });
  });
  return { geometry: k.build(), gait: { leg: 0.38, arm: 0.26, bob: 0.17, lean: 0.03, stride: 0.2, sway: 0.08 } };
}

/** Two metres of leg, and wings made of other people's receipts. */
export function auditor(): UnitLook {
  const k = new Toy();
  const suit = '#39466e';
  const dark = '#232b46';
  const stripe = '#8fa0c4';
  const paper = '#d9e2ec';
  const rule = '#8197b5';
  const skin = '#a9a0a8';
  const cold = '#dffaff';
  k.mirror((s) => {
    const move = { part: s < 0 ? Part.LegL : Part.LegR, pivot: [0, 2.35, 0.2 * s] as const };
    k.limb([0, 2.45, 0.2 * s], [0, 0.2, 0.24 * s], 0.2, 0.135, suit, { seg: 9, ...move });
    for (const [dx, dz] of [[0.16, -0.08], [0.17, 0.05], [-0.17, 0.0], [0.02, 0.185 * s]] as const) k.limb([dx * 1.04, 2.4, 0.2 * s + dz * 1.04], [dx * 0.72, 0.24, 0.24 * s + dz * 0.72], 0.016, 0.012, stripe, { seg: 3, ...move });
    k.block(0.44, 0.18, 0.28, dark, { at: [0.06, 0.09, 0.24 * s], r: 0.07, ...move });
    k.limb([0.18, 0.08, 0.24 * s], [0.78, 0.07, 0.27 * s], 0.11, 0.025, dark, { seg: 7, ...move });
  });
  // Folded slightly over you.
  k.group({ at: [0, 2.25, 0], rot: [0, 0, -0.12] }, () => {
    k.block(0.46, 1.9, 0.6, suit, { at: [0, 0.9, 0], r: 0.13, taper: [1.05, 1.45] });
    for (const z of [-0.22, -0.13, 0.13, 0.22]) {
      k.limb([0.235, 0.02, z], [0.245, 1.7, z * 1.36], 0.013, 0.013, stripe, { seg: 3 });
      k.limb([-0.235, 0.02, z], [-0.245, 1.7, z * 1.36], 0.013, 0.013, stripe, { seg: 3 });
    }
    k.plate([[-0.15, 0.42], [0.15, 0.42], [0, -0.52]], 0.05, paper, { at: [0.235, 1.36, 0], rot: [0, Math.PI / 2, 0] });
    k.plate([[-0.045, 0.36], [0.045, 0.36], [0.07, -0.44], [0, -0.56], [-0.07, -0.44]], 0.06, '#8f2f45', { at: [0.265, 1.36, 0], rot: [0, Math.PI / 2, 0] });
    k.bit(0.04, 0.12, 0.17, paper, { at: [0.24, 1.36, -0.3] });
    k.mirror((s) => k.block(0.5, 0.17, 0.42, suit, { at: [0, 1.84, 0.36 * s], rot: [-0.16 * s, 0, 0], r: 0.07 }));
    k.tube(0.13, 0.17, 0.36, paper, { at: [0.02, 1.98, 0], seg: 9 });
  });
  k.drape(0.3, 1.1, suit, [-0.24, 2.5, -0.17], { cuts: 5, thick: 0.05 });
  k.drape(0.3, 1.1, suit, [-0.24, 2.5, 0.17], { cuts: 5, thick: 0.05 });

  const head = { part: Part.Head, pivot: [0.26, 4.2, 0] as const };
  k.group({ at: [0.42, 4.7, 0], rot: [0, 0, 0.12], scale: 1.12 }, () => {
    k.blob([0.31, 0.46, 0.29], skin, { seg: 13, ...head });
    k.block(0.24, 0.3, 0.26, skin, { at: [0.1, -0.32, 0], r: 0.09, ...head });
    k.cone(0.08, 0.36, skin, { at: [0.4, -0.02, 0], rot: [0, 0, -Math.PI / 2 - 0.45], seg: 6, ...head });
    k.bit(0.03, 0.025, 0.15, dark, { at: [0.225, -0.32, 0], ...head });
    // Half-moons, lit from the wrong side.
    k.mirror((s) => {
      const moon = Array.from({ length: 9 }, (_, i): readonly [number, number] => [Math.cos(Math.PI + (i / 8) * Math.PI) * 0.2, Math.sin(Math.PI + (i / 8) * Math.PI) * 0.21]);
      k.plate(moon, 0.05, cold, { at: [0.44, 0.07, 0.21 * s], rot: [0, Math.PI / 2 - 0.12 * s, 0], glow: 1, ...head });
      k.bit(0.05, 0.035, 0.38, dark, { at: [0.44, 0.09, 0.21 * s], ...head });
      k.limb([0.42, 0.1, 0.4 * s], [0.0, 0.08, 0.3 * s], 0.018, 0.018, dark, { seg: 4, ...head });
      k.blob([0.17, 0.17, 0.09], '#8d94a6', { at: [-0.12, 0.02, 0.27 * s], seg: 7, ...head });
      k.block(0.09, 0.05, 0.22, '#6d7386', { at: [0.3, 0.2, 0.15 * s], rot: [-0.3 * s, 0, 0], r: 0.02, ...head });
    });
    k.lathe([[0.3, 0], [0.33, 0.02], [0.3, 0.1], [0.27, 0.1]], '#2f6a66', { at: [0, 0.18, 0], seg: 13, scale: [1.02, 1, 0.94], ...head });
    k.plate([[0.28, -0.3], [0.52, -0.2], [0.56, 0], [0.52, 0.2], [0.28, 0.3]], 0.03, '#2f6a66', { at: [0, 0.24, 0], rot: [Math.PI / 2, 0, 0.22], ...head });
  });

  // Ledger wings: covers for the bones, pages for the feathers.
  k.mirror((s) => {
    const root: Vec3 = [-0.36, 3.75, 0.3 * s];
    const wrist: Vec3 = [-0.62, 4.72, 1.25 * s];
    const tip: Vec3 = [-0.8, 4.1, 2.3 * s];
    k.limb(root, wrist, 0.08, 0.07, dark, { seg: 6 });
    k.limb(wrist, tip, 0.07, 0.04, dark, { seg: 6 });
    const along = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const feathers = [[along(root, wrist, 0.3), 1.1], [along(root, wrist, 0.68), 1.6], [wrist, 1.85], [along(wrist, tip, 0.34), 1.6], [along(wrist, tip, 0.66), 1.25], [tip, 0.8]] as const;
    for (const [i, [at, len]] of feathers.entries()) {
      k.drape(0.4, len, i % 2 ? paper : '#b9c6d8', [at[0] - i * 0.02, at[1], at[2]], { cuts: 5, thick: 0.05, rot: [0.1 * s * (i - 1), 0, 0] });
      // Ruled at the cuts in the cloth, so the lines stay on the page when it bends.
      const roll = 0.1 * s * (i - 1);
      for (const f of [0.4, 0.6, 0.8]) k.bit(0.075, 0.025, 0.32, i === 2 && f === 0.8 ? '#c23a50' : rule, { at: [at[0] - i * 0.02, at[1] - len * f * Math.cos(roll), at[2] - len * f * Math.sin(roll)], rot: [roll, 0, 0], part: Part.Cloth, pivot: [at[0] - i * 0.02, at[1], at[2]] });
      k.block(0.14, 0.34, 0.46, i % 2 ? '#4d3f58' : dark, { at: [at[0] + 0.02, at[1] - 0.05, at[2]], rot: [0.1 * s * (i - 1), 0, 0], r: 0.04 });
    }
  });

  const arm = (s: -1 | 1, elbow: Vec3, hand: Vec3): Move => {
    const sh: Vec3 = [0.18, 4.0, 0.5 * s];
    const move = { part: s < 0 ? Part.ArmL : Part.ArmR, pivot: sh };
    k.limb(sh, elbow, 0.14, 0.11, suit, { seg: 8, ...move });
    k.limb(elbow, hand, 0.115, 0.095, suit, { seg: 8, ...move });
    k.blob([0.11, 0.09, 0.11], paper, { at: hand, seg: 7, ...move });
    for (const f of [-0.09, -0.03, 0.03, 0.09]) k.limb([hand[0], hand[1] - 0.04, hand[2] + f], [hand[0] + 0.14, hand[1] - 0.42, hand[2] + f * 1.9], 0.035, 0.018, skin, { seg: 4, ...move });
    return move;
  };
  const pen = arm(1, [0.12, 2.95, 0.98], [0.62, 2.1, 0.9]);
  k.limb([0.3, 2.62, 0.92], [1.12, 1.12, 0.92], 0.09, 0.12, dark, { seg: 9, ...pen });
  k.limb([0.66, 1.96, 0.92], [0.7, 1.89, 0.92], 0.125, 0.125, stripe, { seg: 9, ...pen });
  k.limb([1.12, 1.12, 0.92], [1.36, 0.68, 0.92], 0.11, 0.015, '#c9d3de', { seg: 6, ...pen });
  k.limb([1.29, 0.8, 0.92], [1.38, 0.64, 0.92], 0.05, 0.02, '#ff5a4a', { seg: 5, glow: 1, ...pen });
  const roll = arm(-1, [0.1, 2.95, -0.98], [0.56, 2.3, -1.0]);
  k.tube(0.17, 0.17, 0.34, paper, { at: [0.66, 2.1, -1.0], rot: [Math.PI / 2, 0, 0], seg: 10, ...roll });
  k.bit(0.02, 0.5, 0.28, paper, { at: [0.82, 1.86, -1.0], ...roll });
  // The rest of it leaves by the pocket.
  k.drape(0.26, 2.0, paper, [-0.06, 2.55, -0.42], { cuts: 8, thick: 0.03, top: '#b9c6d8' });
  k.drape(0.22, 1.4, '#b9c6d8', [-0.12, 2.5, 0.42], { cuts: 6, thick: 0.03 });
  return { geometry: k.build(), gait: { leg: 0.36, arm: 0.2, bob: 0.06, lean: 0.07, stride: 0.2, sway: 0.03 } };
}

/** Sun-bleached, zipped up, and there is somebody in there. */
export function harold(): UnitLook {
  const k = new Toy();
  const fur = '#b98a80';
  const faded = '#dcbfa2';
  const cream = '#e2d4b0';
  const mint = '#8fae9a';
  const plum = '#3f2a3c';
  const straw = '#d9bd78';
  const bulb = '#ffe27a';
  k.mirror((s) => {
    const move = { part: s < 0 ? Part.LegL : Part.LegR, pivot: [0, 1.05, 0.66 * s] as const };
    k.limb([0, 1.2, 0.62 * s], [0, 0.3, 0.68 * s], 0.56, 0.5, fur, { seg: 12, ...move });
    k.blob([0.8, 0.42, 0.54], fur, { at: [0.26, 0.34, 0.7 * s], seg: 10, top: faded, ...move });
    for (const z of [-0.24, 0, 0.24]) k.blob([0.12, 0.14, 0.12], cream, { at: [0.98 - Math.abs(z) * 0.3, 0.3, 0.7 * s + z], ...move });
  });
  k.lathe([[0.001, 0.72], [0.9, 0.74], [1.36, 1.2], [1.46, 1.68], [1.26, 2.3], [0.86, 2.86], [0.001, 3.0]], fur, { seg: 20, top: faded, scale: [0.94, 1, 1.05] });
  k.blob([0.5, 0.78, 0.92], cream, { at: [0.96, 1.62, 0], seg: 14 });
  // Deckchair-stripe waistcoat, no longer meeting in the middle.
  const vest: readonly (readonly [number, number])[] = [[1.3, 1.12], [1.42, 1.18], [1.52, 1.68], [1.32, 2.32], [1.0, 2.76], [0.86, 2.8]];
  const stripes = 14;
  const gap = 0.62;
  for (let i = 0; i < stripes; i++) {
    const step = (Math.PI * 2 - gap * 2) / stripes;
    k.add(new LatheGeometry(vest.map(([x, y]) => new Vector2(x, y)), 2, Math.PI / 2 + gap + i * step, step), i % 2 ? cream : mint, { scale: [0.94, 1, 1.05] });
  }
  // The zip runs down the front and has come open at the bottom.
  const front = (y: number): number => {
    const body = 0.94 * (y < 1.68 ? 1.46 - (1.68 - y) * 0.24 : 1.46 - (y - 1.68) * 0.44);
    const belly = 0.96 + 0.5 * Math.sqrt(Math.max(0, 1 - ((y - 1.62) / 0.78) ** 2));
    return Math.max(body, belly);
  };
  for (let i = 0; i < 13; i++) {
    const y = 1.36 + i * 0.115;
    const lean = Math.atan2(front(y - 0.05) - front(y + 0.05), 0.1);
    k.bit(0.08, 0.14, 0.15, plum, { at: [front(y), y, 0], rot: [0, 0, lean] });
    k.bit(0.12, 0.05, 0.1, '#e8e2d2', { at: [front(y) + 0.01, y, i % 2 ? 0.05 : -0.05], rot: [0, 0, lean] });
  }
  k.plate([[0, 0.34], [0.2, 0.0], [0.12, -0.36], [0, -0.44], [-0.12, -0.36], [-0.2, 0]], 0.08, '#241522', { at: [front(1.12) + 0.02, 1.06, 0], rot: [0, Math.PI / 2, 0] });
  k.block(0.08, 0.26, 0.14, bulb, { at: [front(1.4) + 0.12, 1.36, 0], rot: [0, 0, 0.2], r: 0.03, glow: 1 });
  // Whoever it is, they are holding on.
  for (const y of [0.98, 1.07, 1.16]) k.limb([front(1.1) + 0.02, y, 0.07], [front(1.1) + 0.12, y - 0.01, 0.24], 0.036, 0.034, '#c79a83', { seg: 5 });
  k.mirror((s) => k.cone(0.27, 0.5, '#b0566a', { at: [0.92, 2.78, 0.26 * s], rot: [(Math.PI / 2) * -s, 0, 0], scale: [0.6, 1, 1.1], seg: 7 }));
  k.blob(0.14, '#8c3f55', { at: [0.96, 2.78, 0], seg: 7 });

  const c: Vec3 = [0.16, 3.72, 0];
  const head = { part: Part.Head, pivot: [0, 2.9, 0] as const };
  k.blob([1.1, 0.98, 1.22], fur, { at: c, seg: 17, top: faded, ...head });
  k.mirror((s) => {
    k.blob([0.2, 0.4, 0.4], fur, { at: [-0.02, 4.48, 0.94 * s], seg: 10, top: faded, ...head });
    k.blob([0.12, 0.24, 0.24], cream, { at: [0.12, 4.48, 0.94 * s], seg: 8, ...head });
  });
  // Painted eyes, no longer level.
  for (const [z, y, px, py] of [[-0.42, 4.14, 0.05, 0.04], [0.42, 4.08, -0.08, -0.06]] as const) {
    k.group({ at: [1.12, y, z], rot: [0, -z * 1.05, 0.4] }, () => {
      k.tube(0.3, 0.3, 0.12, '#efe8d6', { rot: [0, 0, -Math.PI / 2], seg: 14, ...head });
      k.tube(0.16, 0.16, 0.06, '#6c5a78', { at: [0.05, py, px], rot: [0, 0, -Math.PI / 2], seg: 10, ...head });
      k.bit(0.03, 0.05, 0.05, '#efe8d6', { at: [0.085, py + 0.05, px + 0.04], ...head });
    });
  }
  k.blob([0.16, 0.13, 0.2], plum, { at: [1.27, 3.84, 0], seg: 9, ...head });
  // The grin follows the curve of the head. Between the teeth: a gap, and in the gap, him.
  const smile = (f: number, r: number, lift: number): { at: Vec3; rot: Vec3 } => {
    const a = f * 1.06;
    return { at: [c[0] + Math.cos(a) * r, 3.36 + f * f * 0.42 + lift, Math.sin(a) * r * 1.1], rot: [f * 0.62 * -1, -a, 0] };
  };
  for (let i = 0; i < 11; i++) {
    const f = -1 + i * 0.2;
    const open = 0.62 * (1 - f * f * 0.72);
    const back = smile(f, 0.98, 0);
    k.bit(0.18, open + 0.16, 0.32, '#8c3f55', { ...back, ...head });
    k.bit(0.22, open, 0.28, '#1c0f1a', { ...smile(f, 1.0, 0), ...head });
  }
  for (let i = 0; i < 9; i++) {
    const f = -0.8 + i * 0.2;
    const open = 0.62 * (1 - f * f * 0.72);
    k.block(0.12, open * 0.32, 0.2, '#efe6cb', { ...smile(f, 1.09, open * 0.36), r: 0.035, ...head });
    k.block(0.12, open * 0.26, 0.2, '#e2d6b4', { ...smile(f, 1.08, -open * 0.38), r: 0.035, ...head });
  }
  k.mirror((s) => {
    const eye = smile(0.125 * s, 1.09, -0.005);
    k.blob([0.055, 0.075, 0.09], '#ffffff', { ...eye, seg: 8, glow: 1, ...head });
    k.bit(0.04, 0.05, 0.045, '#1c0f1a', { ...smile(0.105 * s, 1.135, -0.01), ...head });
    k.tube(0.2, 0.2, 0.05, '#c4727c', { ...smile(1.1 * s, 1.06, -0.05), rot: [0, -1.1 * s, -Math.PI / 2], seg: 10, ...head });
  });
  // Boater, at an angle he was told was jaunty.
  k.group({ at: [0.0, 4.66, 0.16], rot: [0.16, 0, 0.06] }, () => {
    k.tube(0.92, 0.92, 0.08, straw, { seg: 20, ...head });
    k.tube(0.56, 0.58, 0.42, straw, { at: [0, 0.24, 0], seg: 16, ...head });
    k.tube(0.595, 0.6, 0.17, '#b0566a', { at: [0, 0.13, 0], seg: 16, ...head });
  });
  // Care label and a repair, for anyone running the other way.
  k.block(0.08, 0.5, 0.46, fur, { at: [-1.35, 2.02, -0.32], rot: [0.2, -0.25, -0.35], r: 0.03 });
  for (const z of [-0.6, -0.4, -0.2]) k.bit(0.05, 0.12, 0.03, plum, { at: [-1.31, 2.27 + (z + 0.4) * 0.2, z + 0.08], rot: [0.2, -0.25, -0.35] });
  k.blob(0.34, faded, { at: [-1.38, 1.3, 0], seg: 9 });
  k.drape(0.3, 0.42, '#efe8d6', [-1.12, 2.6, 0.4], { cuts: 2, thick: 0.03 });

  k.mirror((s) => {
    const move = { part: s < 0 ? Part.ArmL : Part.ArmR, pivot: [0, 2.58, 1.0 * s] as const };
    k.blob([0.44, 0.44, 0.42], fur, { at: [0, 2.54, 1.02 * s], seg: 11, top: faded, ...move });
    k.limb([0, 2.54, 1.04 * s], [0.34, 1.56, 1.68 * s], 0.42, 0.36, fur, { seg: 11, top: faded, ...move });
    k.tube(0.42, 0.42, 0.16, cream, { at: [0.36, 1.5, 1.7 * s], rot: [0.55 * -s, 0, 0.3], seg: 11, ...move });
    k.blob([0.44, 0.42, 0.36], '#efe8d6', { at: [0.46, 1.2, 1.8 * s], seg: 11, ...move });
    for (const x of [-0.18, 0.08, 0.32]) k.blob([0.15, 0.25, 0.15], '#efe8d6', { at: [0.5 + x, 0.92, 1.84 * s], seg: 7, ...move });
    k.blob([0.15, 0.24, 0.15], '#efe8d6', { at: [0.74, 1.24, 1.55 * s], rot: [0.5 * s, 0, -0.7], seg: 7, ...move });
  });
  return { geometry: k.build(), gait: { leg: 0.46, arm: 0.4, bob: 0.2, lean: 0.03, stride: 0.26, sway: 0.13 } };
}
