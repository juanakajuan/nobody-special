import { CircleGeometry } from 'three';
import { WALK, type UnitLook } from '../../units';
import { eyes, grin, mouth, skull } from './face';
import { Figure, lens, oval, type Rig, type Side, type Surface, type V2, type V3 } from './figure';

// Samuel Abara, 46. Tidy, patient, and slightly beside himself.
const RIG: Rig = { hip: [0.68, 0.12], shoulder: [1.15, 0.28], neck: 1.22, head: [0.02, 1.49], tilt: 0.27 };
const GAIT = { ...WALK, leg: 0.74, arm: 0.62, bob: 0.045, lean: 0.1, stride: 0.8, sway: 0.03 };
const SKIN = '#63402d'; const DEEP = '#4d3022'; const HAIR = '#1e1a20'; const GREY = '#8b8588';
const TRUNK: readonly V2[] = [[0, 0.58], [0.225, 0.58], [0.235, 0.66], [0.215, 0.8], [0.25, 1.0], [0.245, 1.12], [0.14, 1.2], [0, 1.23]];

function head(f: Figure, chin: boolean): Surface {
  const skin = skull(f, [0.04, -0.03, 0], [0.258, 0.262, 0.262], SKIN, { color: DEEP, y: -0.02, r: 0.045 }, true);
  f.ball(1, HAIR, { at: [-0.035, 0.05, 0], scale: [0.272, 0.258, 0.268], seg: 13 });
  // Grey at the temples and in the beard.
  f.pair(skin, [0.335, 0.075], [[-0.05, 0.07], [-0.035, -0.02], [-0.01, -0.09], [0.03, -0.09], [0.06, 0.07]], GREY, { lift: 0.014 });
  f.band(skin, -0.3, 0.3, (x) => -0.235 + 1.6 * x * x, (x) => -0.145 + 1.55 * x * x, HAIR, { cols: 12, rows: 2, lift: 0.022, puff: 0.01 });
  if (chin) f.decal(skin, [0, -0.19], [[-0.045, 0.026], [-0.032, -0.03], [0, -0.045], [0.032, -0.03], [0.045, 0.026], [0, 0.034]], GREY, { lift: 0.04 });
  f.band(skin, -0.085, 0.085, (x) => -0.083 - 2.4 * x * x, (x) => -0.052 - 1.6 * x * x, HAIR, { cols: 6, rows: 1, lift: 0.018 });
  return skin;
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const accent = '#ffe066'; const dark = '#153f4a';
  // He is printed twice and the plates do not quite line up: the left half is a paler copy, up and back.
  const suitOf = (s: Side): string => (s > 0 ? '#1f8a8a' : '#7fd6c6');
  const deepOf = (s: Side): string => (s > 0 ? dark : '#2f7d80');
  const slip = (s: Side): V3 => (s > 0 ? [0.025, 0, 0.022] : [-0.055, 0.055, -0.05]);
  f.legs((s) => f.group({ at: s > 0 ? [0.025, 0, 0.022] : [-0.055, 0, -0.05] }, () => {
    f.bone([0, 0.66, 0], [0, 0.4, 0], 0.12, 0.092, deepOf(s));
    f.bone([0, 0.4, 0], [0, 0.15, 0], 0.09, 0.076, deepOf(s));
    f.cuff([0, 0.12, 0], [0, 0.3, 0], 0.092, 0.112, suitOf(s));
    f.shoe(0.34, 0.19, 0.135, suitOf(s), accent, 0.06);
  }));
  f.arms((s) => f.group({ at: slip(s) }, () => {
    const suit = suitOf(s);
    f.bone([0, -0.02, 0], [-0.02, -0.21, 0.07 * s], 0.1, 0.08, suit);
    f.bone([-0.02, -0.21, 0.07 * s], [0.08, -0.36, 0.08 * s], 0.078, 0.07, suit);
    f.ball(0.066, accent, { at: [-0.062, -0.215, 0.078 * s], scale: [0.62, 1.15, 0.95], seg: 8 });
    f.cuff([0.055, -0.32, 0.08 * s], [0.095, -0.38, 0.08 * s], 0.088, 0.084, accent);
    f.mitt([0.12, -0.43, 0.08 * s], 0.095, deepOf(s), s);
  }));
  f.mirror((s) => f.half(s, slip(s), () => {
    const suit = suitOf(s);
    const skin = f.torso(TRUNK, 0.86, 1.08, suit);
    f.ball(0.22, deepOf(s), { at: [0, 0.6, 0], scale: [0.9, 0.55, 1.08], seg: 10 });
    f.belt(skin, 0.7, 0.07, deepOf(s), { lift: 0.014 });
    // Lapels, and an emblem that is one ring cut into two.
    f.mirror((q) => f.band(skin, q * 0.09 - 0.055, q * 0.09 + 0.055, (x) => 1.02 + Math.abs(x) * 0.5, (x) => 1.09 + Math.abs(x) * 0.7, deepOf(s), { cols: 4, rows: 1, lift: 0.022 }));
    f.decal(skin, [0, 0.9], oval(0.23, 0.23, 14), s > 0 ? accent : '#ffffff', { lift: 0.02 });
    f.decal(skin, [0, 0.9], oval(0.12, 0.12, 12), deepOf(s), { lift: 0.032 });
    f.lathe([[0.14, 1.14], [0.19, 1.18], [0.185, 1.25], [0.13, 1.27]], accent, { seg: 12 });
  }));
  // Each half is closed by its own yellow face, and a narrower core fills the gap between them.
  const slice = (wide: number): V2[] => [...TRUNK.map(([r, y]) => [r * wide, y] as const), ...TRUNK.slice(1, -1).reverse().map(([r, y]) => [-r * wide, y] as const)];
  f.mirror((s) => f.group({ at: slip(s) }, () => f.plate(slice(0.93), 0.008, accent, { at: [0, 0, 0.005 * s], glow: 0.5 })));
  f.plate(slice(0.72), 0.09, accent, { at: [-0.015, 0.02, -0.014], glow: 0.5 });
  // Coat tails, one from each of him.
  f.mirror((s) => f.cloth([-0.16, 0.82, 0.1 * s], () => f.sheet({ y: 0.7 + (s < 0 ? 0.055 : 0), len: 0.5, top: 0.1, bottom: 0.15, back: s < 0 ? 0.232 : 0.155, belly: 0.05, z: s < 0 ? -0.165 : 0.135, curl: 0.03, flare: 0.13, fold: 0.018, folds: 2, cols: 5, rows: 7, color: suitOf(s), lining: accent, trim: suitOf(s), hem: (c) => -0.12 * s * c })));
  const slipHead = (s: Side): V3 => (s > 0 ? [0.022, 0, 0.02] : [-0.05, 0.05, -0.045]);
  f.head(() => {
    f.mirror((s) => f.group({ at: slipHead(s) }, () => {
      f.add(new CircleGeometry(1, 16), accent, { at: [0.045, -0.03, 0], rot: [0, s > 0 ? Math.PI : 0, 0], scale: [0.282, 0.284, 1], glow: 0.5 });
      f.add(new CircleGeometry(1, 16), accent, { at: [-0.035, 0.05, -0.001 * s], rot: [0, s > 0 ? Math.PI : 0, 0], scale: [0.274, 0.262, 1], glow: 0.5 });
    }));
    f.mirror((s) => f.half(s, slipHead(s), () => {
      const skin = head(f, false);
      f.band(skin, -0.42, 0.42, (x) => -0.03 + 0.045 * Math.max(0, 1 - (x / 0.07) ** 2) + 0.05 * Math.abs(x), (x) => 0.12 + 0.03 * Math.abs(x), deepOf(s), { cols: 12, rows: 2, lift: 0.026 });
      f.decal(skin, [-0.1 * s, 0.045], lens(0.13, 0.1, 0.02, 0.5), s > 0 ? '#ffffff' : accent, { flip: s > 0, lift: 0.038, glow: 0.95 });
      mouth(f, skin, [0, -0.105], 0.1, 0.012, '#e8b7a0', { thick: 0.022 });
    }));
    f.tube(0.235, 0.235, 0.06, accent, { at: [-0.012, 0.01, -0.012], rot: [Math.PI / 2, 0, 0], seg: 12, glow: 0.5 });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const tweed = '#7d7466'; const dark = '#665e52'; const patch = '#8f5a3c'; const shirt = '#d7d3c6'; const tie = '#3f6f70'; const slacks = '#4b4a55'; const leather = '#8a5b3a';
  f.legs(() => {
    f.bone([0, 0.66, 0], [0, 0.18, 0], 0.122, 0.1, slacks);
    f.cuff([0, 0.12, 0], [0, 0.19, 0], 0.104, 0.102, slacks);
    f.shoe(0.33, 0.18, 0.125, '#5c3a2c', '#2f2624', 0.06);
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.02, -0.21, 0.07 * s], 0.104, 0.088, tweed);
    f.bone([-0.02, -0.21, 0.07 * s], [0.08, -0.36, 0.08 * s], 0.086, 0.08, tweed);
    f.ball(0.068, patch, { at: [-0.064, -0.215, 0.078 * s], scale: [0.62, 1.15, 0.95], seg: 8 });
    f.cuff([0.07, -0.35, 0.08 * s], [0.095, -0.385, 0.08 * s], 0.076, 0.074, shirt);
    f.mitt([0.12, -0.43, 0.08 * s], 0.09, SKIN, s);
  });
  const blazer: readonly V2[] = [[0, 0.54], [0.262, 0.54], [0.255, 0.64], [0.23, 0.82], [0.26, 1.0], [0.252, 1.12], [0.145, 1.2], [0, 1.23]];
  const skin = f.torso(blazer, 0.87, 1.08, tweed);
  // Shirt front, tie blown off centre, lapels.
  f.band(skin, -0.1, 0.1, (x) => 0.86 + Math.abs(x) * 3.2, () => 1.2, shirt, { cols: 6, rows: 3, lift: 0.008 });
  f.decal(skin, [0.008, 1.02], [[-0.024, 0.13], [0.024, 0.13], [0.018, 0.1], [0.042, -0.1], [0.004, -0.15], [-0.036, -0.1], [-0.018, 0.1]], tie, { lift: 0.022, turn: 0.06 });
  f.mirror((s) => f.band(skin, s * 0.09 - 0.06, s * 0.09 + 0.06, (x) => 0.86 + Math.abs(x) * 1.9, (x) => 0.9 + Math.abs(x) * 2.2, dark, { cols: 4, rows: 1, lift: 0.018 }));
  f.band(skin, -0.01, 0.01, () => 0.55, () => 0.86, dark, { cols: 1, rows: 3, lift: 0.018 });
  f.mirror((s) => f.decal(skin, [0.17 * s, 0.68], [[-0.065, -0.022], [0.065, -0.022], [0.065, 0.022], [-0.065, 0.022]], dark, { lift: 0.014, fine: 0 }));
  f.lathe([[0.12, 1.17], [0.17, 1.18], [0.15, 1.255], [0.115, 1.265]], shirt, { seg: 11 });
  // Satchel on the hip, papers sticking out.
  f.sash(skin, 0.93, 0.26, 0.055, leather, { lift: 0.026 });
  f.group({ at: [-0.06, 0.62, -0.37], rot: [-0.1, 0.12, 0] }, () => {
    f.block(0.36, 0.27, 0.12, leather, { r: 0.035 });
    f.block(0.37, 0.15, 0.135, '#744a2e', { at: [0, 0.07, -0.004], r: 0.03 });
    f.mirror((s) => f.chip(0.035, 0.1, 0.016, '#cbb07a', { at: [0.1 * s, -0.01, -0.07] }));
    f.chip(0.25, 0.16, 0.02, '#ebe5d4', { at: [0.02, 0.11, 0.01], rot: [0, 0, 0.12] });
    f.chip(0.22, 0.14, 0.02, '#c9d3cf', { at: [-0.04, 0.12, 0.035], rot: [0, 0, -0.09] });
  });
  f.head(() => {
    const s2 = head(f, true);
    eyes(f, s2, { on: [0.1, 0.04], size: [0.1, 0.106], iris: '#2a1611', lid: { color: SKIN, amount: 0.16 }, brow: { color: HAIR, y: 0.12, w: 0.11, h: 0.026, tilt: 0.014 } });
    grin(f, s2, [0, -0.092], 0.095, 0.03, '#3d1a1c');
  });
  return { geometry: f.build(), gait: GAIT };
}

export const teacher = { masked, cover };
