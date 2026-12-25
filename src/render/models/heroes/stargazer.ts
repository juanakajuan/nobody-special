import { Part } from '../../kit';
import { WALK, type UnitLook } from '../../units';
import { eyes, grin, skull } from './face';
import { ellipsoid, Figure, oval, type Rig, type Surface, type V2 } from './figure';

// Ravi Sen, 31. Gangly, delighted, always pointing upwards.
const RIG: Rig = { hip: [0.66, 0.11], shoulder: [1.1, 0.25], neck: 1.17, head: [0.02, 1.46], tilt: 0.3 };
const GAIT = { ...WALK, leg: 0.72, arm: 0.55, bob: 0.085, lean: 0.06, stride: 0.72, sway: 0.03 };
const SKIN = '#b27a52'; const DEEP = '#955d3c'; const HAIR = '#251d26';
const TRUNK: readonly V2[] = [[0, 0.57], [0.185, 0.57], [0.2, 0.66], [0.185, 0.8], [0.22, 0.98], [0.215, 1.07], [0.13, 1.14], [0, 1.17]];

function face(f: Figure, ears: boolean): Surface {
  const skin = skull(f, [0.045, -0.04, 0], [0.262, 0.255, 0.265], SKIN, { color: DEEP, y: -0.03, r: 0.042, long: 1.1 }, ears);
  grin(f, skin, [0, -0.105], 0.15, 0.05, '#4a1d22');
  return skin;
}
/** Flat band around a planet. */
function orbit(f: Figure, from: number, to: number, thick: number, color: string, seg = 24): void {
  f.lathe([[from, -thick], [to, -thick * 0.6], [to, thick * 0.6], [from, thick], [from, -thick]], color, { seg });
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const suit = '#3f51d9'; const accent = '#ffb703'; const deep = '#1d2260'; const pale = '#ffe3a0';
  f.legs(() => {
    f.bone([0, 0.63, 0], [0, 0.38, 0], 0.105, 0.08, deep);
    f.bone([0, 0.38, 0], [0, 0.14, 0], 0.078, 0.068, suit);
    f.cuff([0, 0.27, 0], [0, 0.33, 0], 0.092, 0.1, accent);
    f.shoe(0.34, 0.18, 0.13, suit, accent, 0.06);
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.015, -0.2, 0.065 * s], 0.088, 0.07, suit);
    f.bone([-0.015, -0.2, 0.065 * s], [0.085, -0.345, 0.075 * s], 0.068, 0.06, suit);
    f.group({ at: [0.055, -0.3, 0.073 * s], rot: [0, 0, 0.6] }, () => orbit(f, 0.05, 0.115, 0.018, accent, 12));
    f.mitt([0.12, -0.41, 0.075 * s], 0.095, deep, s);
  });
  f.ball(0.18, deep, { at: [0, 0.59, 0], scale: [0.95, 0.6, 1.1], seg: 10 });
  const skin = f.torso(TRUNK.map(([r, y]) => [r, y < 0.6 ? 0.62 : y] as const), 0.87, 1.06, suit);
  f.belt(skin, 0.69, 0.06, accent, { lift: 0.014 });
  // Sun with one small world going round it.
  f.decal(skin, [0, 0.93], oval(0.14, 0.14, 12), accent, { lift: 0.026, puff: 0.014, glow: 0.35 });
  const path = (x: number, up: number): number => 0.93 + 0.3 * x + up * 0.042 * Math.sqrt(Math.max(0, 1 - (x / 0.15) ** 2));
  for (const up of [-1, 1]) f.band(skin, -0.15, 0.15, (x) => path(x, up) - 0.01, (x) => path(x, up) + 0.01, pale, { cols: 10, rows: 1, lift: up < 0 ? 0.046 : 0.01, glow: 0.35 });
  f.decal(skin, [0.13, 0.99], oval(0.055, 0.055, 8), pale, { lift: 0.034, fine: 0, glow: 0.35 });
  f.lathe([[0.15, 1.08], [0.21, 1.12], [0.225, 1.22], [0.205, 1.225], [0.13, 1.14]], deep, { seg: 13 });
  f.mirror((s) => f.ball(0.034, accent, { at: [0.12, 1.08, 0.13 * s], seg: 7 }));
  f.cloth([-0.13, 1.12, 0], () => f.sheet({
    y: 1.13, len: 0.92, top: 0.2, bottom: 0.46, back: 0.15, curl: 0.13, dip: 0.04, flare: 0.17, belly: 0.03, fold: 0.032, folds: 3, cols: 11, rows: 7,
    color: suit, lining: '#141643', trim: accent, hem: (c) => 0.05 * Math.cos(c * Math.PI * 3),
    stars: [
      ...([[-0.8, 0.5, 0.045], [-0.55, 0.82, 0.055], [-0.9, 0.86, 0.032], [-0.62, 0.3, 0.03], [0.62, 0.36, 0.04], [0.84, 0.66, 0.05], [0.55, 0.9, 0.035], [0.9, 0.9, 0.04], [-0.3, 0.92, 0.03], [0.2, 0.86, 0.04]] as const).map(([c, t, r]) => ({ on: [c, t] as const, r, inside: true, color: pale })),
      ...([[-0.62, 0.84, 0.05], [-0.25, 0.7, 0.035], [0.1, 0.87, 0.055], [0.48, 0.74, 0.035], [0.75, 0.88, 0.045], [0.3, 0.5, 0.028], [-0.45, 0.48, 0.028]] as const).map(([c, t, r]) => ({ on: [c, t] as const, r, inside: false, color: accent })),
    ],
  }));
  f.head(() => {
    face(f, false);
    f.ball(1, suit, { at: [-0.03, 0.035, 0], scale: [0.298, 0.29, 0.3], seg: 16 });
    f.mirror((s) => f.tube(0.07, 0.07, 0.05, accent, { at: [0.0, -0.03, 0.283 * s], rot: [Math.PI / 2, 0, 0], seg: 9 }));
    const cowl = ellipsoid([0.02, 0.0, 0], [0.288, 0.28, 0.29]);
    f.band(cowl, -0.4, 0.4, (x) => -0.055 + 0.05 * Math.max(0, 1 - (x / 0.08) ** 2) + 0.12 * x * x, () => 0.105, deep, { cols: 12, rows: 2, lift: 0.02 });
    f.pair(cowl, [0.102, 0.028], [[-0.062, -0.022], [-0.04, -0.05], [0.0, -0.058], [0.045, -0.044], [0.07, 0.0], [0.05, 0.044], [0.0, 0.056], [-0.045, 0.036]], '#ffffff', { lift: 0.032, glow: 0.95 });
    // The ring: raised in front so it frames the eyes instead of hiding them.
    f.group({ at: [-0.03, 0.12, 0], rot: [0.2, 0, 0.3] }, () => { orbit(f, 0.36, 0.475, 0.011, accent); orbit(f, 0.5, 0.55, 0.009, pale); });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const polo = '#5c6787'; const trim = '#474f6b'; const chino = '#9b8a6d'; const gold = '#cda75a';
  f.legs(() => {
    f.bone([0, 0.63, 0], [0, 0.18, 0], 0.11, 0.09, chino);
    f.cuff([0, 0.13, 0], [0, 0.19, 0], 0.096, 0.094, '#87775c');
    f.shoe(0.33, 0.18, 0.125, '#55606e', '#dcd6c8', 0.06);
  });
  f.arm(-1, (s) => arm(s));
  function arm(s: -1 | 1): void {
    f.bone([-0.015, -0.18, 0.06 * s], [0.085, -0.345, 0.075 * s], 0.06, 0.05, SKIN);
    f.ball(0.093, polo, { seg: 9 });
    f.cuff([0, 0, 0], [-0.014, -0.17, 0.058 * s], 0.093, 0.097, polo);
    f.cuff([-0.013, -0.155, 0.053 * s], [-0.015, -0.185, 0.062 * s], 0.101, 0.101, trim);
    f.mitt([0.12, -0.4, 0.075 * s], 0.082, SKIN, s);
  }
  // Torch in the right hand, pointing at whatever comes next on the tour.
  f.move(Part.Head, [0, 1.1, 0.25], () => f.group({ at: [0, 1.1, 0.25] }, () => {
    f.ball(0.093, polo, { seg: 9 });
    f.cuff([0, 0, 0], [0.02, -0.17, 0.05], 0.093, 0.097, polo);
    f.cuff([0.018, -0.155, 0.046], [0.021, -0.185, 0.054], 0.101, 0.101, trim);
    f.bone([0.02, -0.18, 0.052], [0.2, -0.17, 0.07], 0.06, 0.05, SKIN);
    f.ball(0.082, SKIN, { at: [0.26, -0.155, 0.07], seg: 9 });
    f.group({ at: [0.27, -0.12, 0.07], rot: [0, 0, -Math.PI / 2 + 0.5] }, () => {
      f.tube(0.04, 0.04, 0.24, '#33363f', { at: [0, 0.03, 0], seg: 9 });
      f.tube(0.075, 0.042, 0.075, '#33363f', { at: [0, 0.185, 0], seg: 10 });
      f.tube(0.078, 0.078, 0.03, gold, { at: [0, 0.235, 0], seg: 10 });
      f.tube(0.062, 0.062, 0.012, '#fff3cf', { at: [0, 0.252, 0], seg: 10 });
    });
  }));
  f.ball(0.18, chino, { at: [0, 0.58, 0], scale: [0.95, 0.6, 1.1], seg: 10 });
  const skin = f.torso([[0, 0.55], [0.212, 0.55], [0.215, 0.62], [0.198, 0.8], [0.226, 0.98], [0.218, 1.07], [0.13, 1.14], [0, 1.17]], 0.88, 1.06, polo);
  f.belt(skin, 0.565, 0.03, trim, { lift: 0.006 });
  f.band(skin, -0.022, 0.022, () => 0.96, () => 1.12, trim, { cols: 1, rows: 2, lift: 0.008 });
  // Small ringed planet on the chest, lanyard, staff card.
  f.decal(skin, [0.125, 0.98], oval(0.06, 0.06, 9), gold, { lift: 0.012, fine: 0 });
  f.decal(skin, [0.125, 0.98], oval(0.12, 0.022, 8), '#e9dcbc', { lift: 0.02, fine: 0, turn: 0.4 });
  f.mirror((s) => f.band(skin, s < 0 ? -0.1 : 0, s < 0 ? 0 : 0.1, (x) => 0.82 + Math.abs(x) * 2.6 - 0.012, (x) => 0.82 + Math.abs(x) * 2.6 + 0.012, gold, { cols: 4, rows: 1, lift: 0.018 }));
  f.decal(skin, [0, 0.77], [[-0.045, -0.055], [0.045, -0.055], [0.045, 0.055], [-0.045, 0.055]], '#e9e3d3', { lift: 0.028, fine: 0 });
  f.decal(skin, [0, 0.785], oval(0.045, 0.045, 7), polo, { lift: 0.036, fine: 0 });
  f.lathe([[0.12, 1.1], [0.185, 1.115], [0.165, 1.185], [0.115, 1.19]], trim, { seg: 11 });
  f.head(() => {
    const s2 = face(f, true);
    // Hair that has never once been told what to do.
    f.ball(1, HAIR, { at: [-0.045, 0.045, 0], scale: [0.275, 0.268, 0.282], seg: 12 });
    const tufts = [[0.17, 0.225, 0.07, 0.105], [0.15, 0.235, -0.08, 0.11], [0.05, 0.285, 0.0, 0.13], [0.09, 0.2, 0.185, 0.095], [0.08, 0.2, -0.19, 0.095], [-0.1, 0.28, 0.1, 0.13], [-0.1, 0.28, -0.1, 0.13], [-0.24, 0.15, 0.1, 0.12], [-0.24, 0.15, -0.1, 0.12], [-0.25, -0.02, 0, 0.12], [-0.06, 0.09, 0.26, 0.085], [-0.06, 0.09, -0.26, 0.085], [0.225, 0.205, -0.01, 0.07]] as const;
    for (const [x, y, z, r] of tufts) f.gem(r, HAIR, { at: [x, y, z], rot: [x * 9, y * 7, z * 11], detail: 0, scale: 1.12 });
    eyes(f, s2, { on: [0.1, 0.03], size: [0.115, 0.125], iris: '#2c1a16', look: [0, 0.012], brow: { color: HAIR, y: 0.12, w: 0.11, h: 0.03, tilt: 0.006 } });
  });
  return { geometry: f.build(), gait: GAIT };
}

export const stargazer = { masked, cover };
