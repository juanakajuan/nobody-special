import { WALK, type UnitLook } from '../../units';
import { eyes, skull } from './face';
import { ellipsoid, Figure, oval, type Rig, type Surface, type V2 } from './figure';

// Walt Brandvold, 61. Low, wide and unhurried, with a moustache older than most of his colleagues.
const RIG: Rig = { hip: [0.52, 0.16], shoulder: [0.97, 0.37], neck: 1.04, head: [0.04, 1.3], tilt: 0.3 };
const GAIT = { ...WALK, leg: 0.62, arm: 0.5, bob: 0.045, lean: 0.07, stride: 0.95, sway: 0.075 };
const SKIN = '#e3a583'; const DEEP = '#cf7f66'; const TASH = '#e6dcc4';
const BELLY: readonly V2[] = [[0.001, 0.4], [0.24, 0.4], [0.335, 0.5], [0.375, 0.64], [0.36, 0.78], [0.32, 0.92], [0.2, 1.02], [0.001, 1.06]];
const BOLT: readonly V2[] = [[0.02, 0.1], [-0.06, -0.015], [-0.008, -0.015], [-0.03, -0.105], [0.06, 0.022], [0.008, 0.022]];

function face(f: Figure): Surface {
  const skin = skull(f, [0.03, -0.03, 0], [0.285, 0.265, 0.295], SKIN, { color: DEEP, y: -0.015, r: 0.056 }, true);
  // The moustache hangs over the mouth and moves with nothing.
  f.mirror((s) => {
    f.bone([0.325, -0.085, 0.035 * s], [0.29, -0.125, 0.12 * s], 0.052, 0.046, TASH, { seg: 8 });
    f.bone([0.29, -0.125, 0.12 * s], [0.235, -0.2, 0.18 * s], 0.045, 0.022, TASH, { seg: 7 });
  });
  return skin;
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const suit = '#ffc21a'; const accent = '#1f7ae0'; const dark = '#22305e'; const porcelain = '#f3f0e4';
  f.legs(() => {
    f.bone([0, 0.47, 0], [0, 0.2, 0], 0.15, 0.125, suit);
    f.cuff([0, 0.1, 0], [0, 0.27, 0], 0.125, 0.15, accent);
    f.shoe(0.38, 0.27, 0.16, accent, dark, 0.06);
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.01, -0.18, 0.07 * s], 0.125, 0.105, suit);
    f.bone([-0.01, -0.18, 0.07 * s], [0.1, -0.31, 0.06 * s], 0.1, 0.09, suit);
    // Lineman's rubber gauntlets.
    f.cuff([0.015, -0.21, 0.07 * s], [0.115, -0.33, 0.06 * s], 0.145, 0.105, accent);
    f.mitt([0.15, -0.38, 0.06 * s], 0.13, accent, s);
  });
  f.ball(0.3, dark, { at: [0, 0.47, 0], scale: [1, 0.55, 1.05], seg: 12 });
  const skin = f.torso(BELLY, 0.96, 1.02, suit);
  f.decal(skin, [0.01, 0.775], oval(0.3, 0.29, 14), accent, { lift: 0.018 });
  f.decal(skin, [0.01, 0.775], BOLT, suit, { lift: 0.034, size: 1.15, glow: 0.35 });
  // Cable wound round the middle, with the plug swinging loose behind.
  for (const [i, c] of [dark, accent, dark].entries()) f.sash(skin, 0.49 + i * 0.047, 0.018, 0.045, c, { lift: 0.036 + (i === 1 ? 0.016 : 0) });
  f.cloth([-0.33, 0.6, 0.2], () => {
    f.bone([-0.33, 0.58, 0.2], [-0.45, 0.4, 0.21], 0.026, 0.026, dark, { seg: 6 });
    f.bone([-0.45, 0.4, 0.21], [-0.43, 0.26, 0.2], 0.026, 0.026, dark, { seg: 6 });
    f.cuff([-0.43, 0.28, 0.2], [-0.42, 0.14, 0.2], 0.05, 0.085, porcelain, { seg: 8 });
    f.mirror((s) => f.chip(0.022, 0.09, 0.034, '#c8a04a', { at: [-0.42, 0.1, 0.2 + 0.035 * s] }));
  });
  f.lathe([[0.2, 0.96], [0.25, 1.0], [0.23, 1.08], [0.17, 1.1]], accent, { seg: 14 });
  f.head(() => {
    face(f);
    f.group({ rot: [0, 0, 0.2] }, () => {
      f.dome(1, Math.PI * 0.54, suit, { at: [-0.015, 0.06, 0], scale: [0.325, 0.265, 0.33], seg: 16, rows: 5 });
      f.lathe([[0.33, -0.02], [0.375, -0.01], [0.375, 0.02], [0.32, 0.035]], suit, { at: [-0.015, 0.055, 0], seg: 16, scale: [0.97, 1, 1] });
      f.lathe([[0.32, 0], [0.34, 0.01], [0.33, 0.065], [0.31, 0.075]], accent, { at: [-0.015, 0.085, 0], seg: 16 });
    });
    // Two insulators, like the ones on a pole.
    f.mirror((s) => f.group({ at: [-0.08, 0.27, 0.15 * s], rot: [0.32 * s, 0, 0.2] }, () => {
      f.lathe([[0.05, -0.03], [0.05, 0], [0.1, 0.02], [0.1, 0.045], [0.048, 0.065], [0.085, 0.085], [0.085, 0.11], [0.04, 0.13], [0.064, 0.15], [0.064, 0.175], [0.001, 0.19]], porcelain, { seg: 10 });
      f.ball(0.052, '#bfe6ff', { at: [0, 0.225, 0], seg: 8, glow: 1 });
    }));
    // Round goggles.
    const skin2 = ellipsoid([0.03, -0.03, 0], [0.285, 0.265, 0.295]);
    f.band(skin2, -0.46, 0.46, () => 0.0, () => 0.08, dark, { cols: 12, rows: 1, lift: 0.016 });
    f.pair(skin2, [0.112, 0.035], oval(0.2, 0.19, 12), accent, { lift: 0.045, fine: 0 });
    f.pair(skin2, [0.112, 0.035], oval(0.15, 0.14, 12), '#ffffff', { lift: 0.056, fine: 0, glow: 0.95 });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const shirt = '#8a8f7c'; const work = '#4e5a6b'; const leather = '#7d5638'; const cap = '#6d655c';
  f.legs(() => {
    f.bone([0, 0.47, 0], [0, 0.19, 0], 0.155, 0.135, work);
    f.cuff([0, 0.12, 0], [0, 0.19, 0], 0.142, 0.142, '#424c5b');
    f.shoe(0.37, 0.26, 0.15, '#6a4a36', '#3b3230', 0.06);
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.01, -0.18, 0.07 * s], 0.13, 0.112, shirt);
    f.cuff([-0.01, -0.16, 0.07 * s], [0.03, -0.22, 0.07 * s], 0.118, 0.118, '#777c6a');
    f.bone([0.0, -0.19, 0.07 * s], [0.1, -0.31, 0.06 * s], 0.084, 0.07, SKIN);
    f.mitt([0.14, -0.37, 0.06 * s], 0.112, SKIN, s);
  });
  f.ball(0.3, work, { at: [0, 0.47, 0], scale: [1, 0.6, 1.08], seg: 12 });
  const skin = f.torso(BELLY, 0.96, 1.02, shirt);
  f.band(skin, -0.012, 0.012, () => 0.56, () => 1.0, '#6f7462', { cols: 1, rows: 4, lift: 0.02 });
  f.mirror((s) => f.band(skin, s * 0.17 - 0.03, s * 0.17 + 0.03, () => 0.52, () => 0.98, '#8c4a3a', { cols: 1, rows: 5, lift: 0.014 }));
  f.decal(skin, [-0.19, 0.84], [[-0.06, -0.05], [0.06, -0.05], [0.06, 0.05], [-0.06, 0.05]], '#d9d2bd', { lift: 0.03, fine: 0 });
  f.belt(skin, 0.505, 0.095, leather, { lift: 0.024 });
  f.decal(skin, [0, 0.505], [[-0.05, -0.04], [0.05, -0.04], [0.05, 0.04], [-0.05, 0.04]], '#c2a878', { lift: 0.036, fine: 0 });
  // Pouches, screwdrivers, pliers.
  f.mirror((s) => f.group({ at: [0.1, 0.45, 0.375 * s], rot: [0, -0.28 * s, 0] }, () => {
    f.block(0.2, 0.18, 0.1, leather, { r: 0.03 });
    f.block(0.21, 0.06, 0.112, '#654229', { at: [0, 0.075, 0], r: 0.02 });
    f.bone([-0.05, 0.1, 0], [-0.06, 0.2, 0.01 * s], 0.026, 0.02, s < 0 ? '#b0503a' : '#c59a3c', { seg: 6 });
    f.bone([0.04, 0.1, 0], [0.05, 0.18, 0.01 * s], 0.024, 0.02, s < 0 ? '#c59a3c' : '#54708a', { seg: 6 });
  }));
  // A coil of cable over one shoulder.
  for (const [i, c] of ['#3c3f46', '#575b63'].entries()) f.sash(skin, 0.79 + i * 0.05, 0.25, 0.05, c, { lift: 0.04 + i * 0.012 });
  f.lathe([[0.17, 0.98], [0.23, 1.0], [0.21, 1.075], [0.16, 1.08]], '#777c6a', { seg: 12 });
  f.head(() => {
    const skin2 = face(f);
    f.dome(1, Math.PI * 0.56, '#cfc4ad', { at: [-0.045, -0.02, 0], rot: [0, 0, 0.55], scale: [0.275, 0.27, 0.303], seg: 14, rows: 5 });
    // Flat cap.
    f.ball(1, cap, { at: [-0.05, 0.185, 0], rot: [0, 0, 0.16], scale: [0.33, 0.12, 0.32], seg: 13 });
    f.dome(1, Math.PI / 2, '#5c554d', { at: [0.15, 0.16, 0], rot: [0, 0, 0.04], scale: [0.2, 0.05, 0.22], seg: 12, rows: 2 });
    f.ball(0.03, '#5c554d', { at: [-0.07, 0.305, 0], seg: 6 });
    eyes(f, skin2, { on: [0.1, 0.03], size: [0.105, 0.112], iris: '#2f4a63', lid: { color: SKIN, amount: 0.22 }, brow: { color: TASH, y: 0.105, w: 0.13, h: 0.042, tilt: 0.008 } });
  });
  return { geometry: f.build(), gait: GAIT };
}

export const electrician = { masked, cover };
