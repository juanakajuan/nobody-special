import { WALK, type UnitLook } from '../../units';
import { eyes, mouth, skull } from './face';
import { ellipsoid, Figure, lens, type Rig, type Surface, type V2 } from './figure';

// Bruna Koval, 38. A wall with a plait.
const RIG: Rig = { hip: [0.72, 0.21], shoulder: [1.4, 0.56], neck: 1.52, head: [0.08, 1.72], tilt: 0.24 };
const GAIT = { ...WALK, leg: 0.5, arm: 0.42, bob: 0.075, lean: 0.07, stride: 0.62, sway: 0.085 };
const SKIN = '#ecb796'; const DEEP = '#d98f76'; const HAIR = '#d9b25f';
const BULK: readonly V2[] = [[0, 0.62], [0.29, 0.62], [0.33, 0.72], [0.345, 0.88], [0.4, 1.1], [0.43, 1.3], [0.4, 1.44], [0.24, 1.55], [0, 1.58]];
const SX = 0.8; const SZ = 1.12; const SQUARE = 4;
const HOOK: readonly V2[] = [
  [-0.022, 0.15], [0.022, 0.15], [0.022, 0.075], [0.075, 0.04], [0.1, -0.03], [0.075, -0.105], [0.005, -0.14], [-0.07, -0.115], [-0.105, -0.04],
  [-0.06, -0.035], [-0.04, -0.075], [0.005, -0.088], [0.045, -0.065], [0.052, -0.02], [0.03, 0.015], [-0.022, 0.04],
];

function face(f: Figure): Surface {
  const skin = skull(f, [0.03, -0.02, 0], [0.235, 0.24, 0.235], SKIN, { color: DEEP, y: -0.015, r: 0.04 }, true);
  // Jaw
  f.ball(1, SKIN, { at: [0.055, -0.13, 0], scale: [0.2, 0.13, 0.205], seg: 11 });
  mouth(f, ellipsoid([0.055, -0.13, 0], [0.2, 0.13, 0.205]), [0.004, 0.012], 0.11, 0.0, '#8a4238', { thick: 0.024, skew: 0.012 });
  return skin;
}
/** One heavy plait down the back. */
function plait(f: Figure, tie: string): void {
  f.cloth([-0.2, 1.62, 0], () => {
    for (let i = 0; i < 6; i++) f.ball(0.1 - i * 0.006, HAIR, { at: [-0.27 - 0.17 * Math.sin((Math.min(i, 3) / 3) * 1.4) - i * 0.004, 1.6 - i * 0.105, 0.022 * (i % 2 ? 1 : -1)], scale: [0.85, 0.95, 1], seg: 7 });
    f.cuff([-0.46, 1.03, 0], [-0.46, 0.985, 0], 0.058, 0.058, tie, { seg: 7 });
    f.cone(0.06, 0.13, HAIR, { at: [-0.462, 0.93, 0], rot: [Math.PI, 0, 0], seg: 7 });
  });
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const suit = '#e8a317'; const accent = '#3d405b'; const dark = '#282a40'; const steel = '#c9cbd6';
  f.legs(() => {
    f.bone([0, 0.68, 0], [0.01, 0.34, 0], 0.185, 0.15, accent);
    f.cuff([0, 0.12, 0], [0, 0.34, 0], 0.15, 0.185, suit);
    f.cuff([0, 0.26, 0], [0, 0.32, 0], 0.18, 0.192, dark);
    f.block(0.47, 0.19, 0.32, suit, { at: [0.07, 0.135, 0], r: 0.09 });
    f.block(0.46, 0.06, 0.31, dark, { at: [0.07, 0.03, 0], r: 0.06 });
  });
  f.arms((s) => {
    f.bone([0, 0, 0], [-0.01, -0.3, 0.07 * s], 0.17, 0.13, SKIN);
    // Pauldron
    f.dome(1, Math.PI * 0.55, suit, { at: [0, 0.0, 0.015 * s], rot: [0.38 * s, 0, 0], scale: [0.215, 0.2, 0.21], seg: 11, rows: 4 });
    f.cuff([-0.004, -0.07, 0.02 * s], [-0.006, -0.12, 0.034 * s], 0.2, 0.205, accent, { seg: 11 });
    // Gauntlets like a pair of crane blocks.
    f.group({ at: [0.075, -0.52, 0.1 * s], rot: [0, 0, 0.3] }, () => {
      f.block(0.3, 0.34, 0.29, accent, { r: 0.06 });
      for (const y of [-0.06, 0.05]) f.chip(0.312, 0.055, 0.302, suit, { at: [0, y, 0] });
      f.block(0.32, 0.21, 0.29, suit, { at: [0.02, -0.24, 0], r: 0.08 });
      for (const z of [-0.075, 0, 0.075]) f.chip(0.03, 0.15, 0.014, dark, { at: [0.172, -0.24, z] });
      f.bone([0.06, -0.15, -0.14 * s], [0.17, -0.23, -0.15 * s], 0.058, 0.052, suit, { seg: 7 });
    });
  });
  const skin = f.torso(BULK, SX, SZ, suit, { square: SQUARE });
  f.mirror((s) => f.band(skin, s * 0.36, s * 0.54, () => 0.86, () => 1.4, accent, { cols: 4, rows: 5 }));
  // Weightlifter's belt.
  f.belt(skin, 0.79, 0.17, dark, { lift: 0.03 });
  f.decal(skin, [0, 0.79], [[-0.1, -0.075], [0.1, -0.075], [0.1, 0.075], [-0.1, 0.075]], steel, { lift: 0.05, fine: 0 });
  f.decal(skin, [0, 0.79], [[-0.06, -0.04], [0.06, -0.04], [0.06, 0.04], [-0.06, 0.04]], dark, { lift: 0.058, fine: 0 });
  f.decal(skin, [0, 1.16], HOOK, accent, { size: 1.3, lift: 0.024, fine: 0 });
  f.lathe([[0.26, 1.46], [0.31, 1.5], [0.28, 1.6], [0.19, 1.63]], accent, { seg: 13, scale: [0.85, 1, 1.05] });
  plait(f, accent);
  f.head(() => {
    const s2 = face(f);
    f.ball(1, HAIR, { at: [-0.035, 0.02, 0], scale: [0.24, 0.245, 0.25], seg: 12 });
    // Steel helmet with a ridge, brow plate and stripes.
    f.group({ rot: [0, 0, 0.16] }, () => {
      const top = [[0.262, 0], [0.268, 0.1], [0.225, 0.2], [0.13, 0.255], [0, 0.27]] as const;
      const shell = f.torso(top, 1, 1, accent, { at: [-0.01, 0.045, 0], seg: 14 });
      const moved: Surface = { half: shell.half, at: (x, y) => shell.at(x, y).add({ x: -0.01, y: 0.045, z: 0 }) };
      f.lathe([[0.255, -0.025], [0.295, -0.015], [0.295, 0.025], [0.26, 0.04]], suit, { at: [-0.01, 0.045, 0], seg: 14 });
      f.block(0.46, 0.1, 0.09, suit, { at: [-0.01, 0.285, 0], r: 0.04 });
      f.mirror((s) => f.decal(moved, [0.15 * s, 0.09], [[-0.05, -0.05], [0.005, -0.05], [0.05, 0.05], [-0.005, 0.05]], suit, { lift: 0.014, fine: 0 }));
    });
    f.band(s2, -0.38, 0.38, (x) => -0.012 + 0.03 * Math.max(0, 1 - (x / 0.06) ** 2), () => 0.115, dark, { cols: 12, rows: 1, lift: 0.018 });
    f.pair(s2, [0.09, 0.04], lens(0.115, 0.072, 0.012, 1), '#ffffff', { lift: 0.028, glow: 0.95 });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const denim = '#5d6b7d'; const dark = '#4a5666'; const shirt = '#9a5f4f'; const check = '#7f4a40'; const hat = '#cda74e'; const tan = '#a5835a';
  f.legs(() => {
    f.bone([0, 0.68, 0], [0.01, 0.2, 0], 0.19, 0.165, denim);
    f.cuff([0.005, 0.13, 0], [0.005, 0.22, 0], 0.18, 0.178, dark);
    f.block(0.45, 0.18, 0.3, '#8a6240', { at: [0.07, 0.13, 0], r: 0.085 });
    f.block(0.44, 0.055, 0.29, '#4a3b32', { at: [0.07, 0.0275, 0], r: 0.05 });
  });
  f.arms((s) => {
    f.bone([0, 0, 0], [-0.01, -0.24, 0.06 * s], 0.185, 0.155, shirt);
    f.cuff([-0.012, -0.1, 0.025 * s], [-0.012, -0.14, 0.035 * s], 0.181, 0.176, check);
    f.cuff([-0.012, -0.235, 0.058 * s], [0.0, -0.31, 0.07 * s], 0.165, 0.158, check);
    f.bone([0, -0.29, 0.07 * s], [0.09, -0.51, 0.09 * s], 0.128, 0.098, SKIN);
    f.mitt([0.13, -0.63, 0.09 * s], 0.15, SKIN, s);
  });
  const skin = f.torso(BULK, SX, SZ, shirt, { square: SQUARE });
  f.mirror((s) => { for (const x of [0.33, 0.47]) f.band(skin, s * x - 0.02, s * x + 0.02, () => 0.95, () => 1.43, check, { cols: 1, rows: 4, lift: 0.006 }); });
  // Overalls: bib, back panel and braces over a square trunk.
  const trousers: readonly V2[] = [[0, 0.58], [0.31, 0.58], [0.35, 0.7], [0.362, 0.88], [0.378, 0.98], [0.36, 0.985]];
  f.torso(trousers, SX, SZ, denim, { square: SQUARE });
  f.band(skin, -0.23, 0.23, () => 0.9, () => 1.27, denim, { cols: 6, rows: 4, lift: 0.022 });
  f.band(skin, -0.13, 0.13, () => 1.05, () => 1.21, dark, { cols: 4, rows: 2, lift: 0.036 });
  f.mirror((s) => {
    f.band(skin, s * 0.2 - 0.036, s * 0.2 + 0.036, () => 1.22, () => 1.56, denim, { cols: 1, rows: 5, lift: 0.024 });
    f.band(skin, s * (skin.half - 0.2) - 0.036, s * (skin.half - 0.2) + 0.036, () => 0.95, () => 1.56, denim, { cols: 1, rows: 6, lift: 0.024 });
    f.decal(skin, [0.2 * s, 1.24], [[-0.03, -0.03], [0.03, -0.03], [0.03, 0.03], [-0.03, 0.03]], '#c9b98c', { lift: 0.038, fine: 0 });
  });
  // Work gloves tucked in the back pocket, folded rule in the bib.
  f.group({ at: [0.33, 1.2, 0.07], rot: [0.08, 0, 0.1] }, () => f.chip(0.03, 0.16, 0.04, '#d8b95e'));
  f.group({ at: [-0.32, 0.8, 0.16], rot: [0.25, 0, -0.15] }, () => { f.block(0.06, 0.2, 0.11, tan, { r: 0.025 }); f.block(0.06, 0.18, 0.09, '#8f6f49', { at: [-0.02, 0.03, 0.06], rot: [0.3, 0, 0], r: 0.025 }); });
  f.lathe([[0.2, 1.48], [0.27, 1.51], [0.25, 1.59], [0.18, 1.6]], check, { seg: 12, scale: [0.9, 1, 1.05] });
  plait(f, '#8c4a3a');
  f.head(() => {
    const s2 = face(f);
    f.ball(1, HAIR, { at: [-0.035, 0.02, 0], scale: [0.243, 0.245, 0.253], seg: 13 });
    f.group({ rot: [0, 0, 0.16] }, () => {
      f.dome(1, Math.PI / 2, hat, { at: [-0.01, 0.075, 0], scale: [0.275, 0.21, 0.275], seg: 14, rows: 4 });
      f.lathe([[0.265, -0.012], [0.305, -0.008], [0.305, 0.012], [0.265, 0.03]], hat, { at: [-0.01, 0.075, 0], seg: 14 });
      f.dome(1, Math.PI / 2, hat, { at: [0.16, 0.068, 0], scale: [0.18, 0.03, 0.2], seg: 10, rows: 2 });
      f.block(0.42, 0.06, 0.07, '#b8923e', { at: [-0.01, 0.27, 0], r: 0.025 });
      f.chip(0.02, 0.07, 0.1, '#e8e0cc', { at: [0.258, 0.15, 0], rot: [0, 0, 0.3] });
    });
    eyes(f, s2, { on: [0.086, 0.034], size: [0.092, 0.088], iris: '#3d6478', lid: { color: SKIN, amount: 0.2 }, brow: { color: '#b98f45', y: 0.092, w: 0.115, h: 0.032, tilt: -0.004 } });
  });
  return { geometry: f.build(), gait: GAIT };
}

export const crane = { masked, cover };
