import { WALK, type UnitLook } from '../../units';
import { domino, eyes, lenses, mouth, skull } from './face';
import { ellipsoid, Figure, oval, type Rig, type Surface, type V2 } from './figure';

// Ines Duarte, 43. Brisk, upright, hair up since six this morning.
const RIG: Rig = { hip: [0.64, 0.115], shoulder: [1.08, 0.245], neck: 1.15, head: [0.02, 1.42], tilt: 0.28 };
const GAIT = { ...WALK, leg: 0.78, arm: 0.6, bob: 0.045, lean: 0.12, stride: 0.88, sway: 0.03 };
const SKIN = '#d79b73'; const DEEP = '#bd7855'; const HAIR = '#3b2523'; const GREY = '#a79a94';
const HEART: readonly V2[] = [[0, -0.12], [0.1, -0.02], [0.125, 0.045], [0.095, 0.1], [0.045, 0.105], [0, 0.06], [-0.045, 0.105], [-0.095, 0.1], [-0.125, 0.045], [-0.1, -0.02]];
const BODY: readonly V2[] = [[0.001, 0.46], [0.235, 0.46], [0.25, 0.53], [0.225, 0.66], [0.19, 0.78], [0.222, 0.94], [0.22, 1.04], [0.13, 1.12], [0.001, 1.15]];

function face(f: Figure): Surface {
  const skin = skull(f, [0.04, -0.03, 0], [0.26, 0.25, 0.262], SKIN, { color: DEEP, y: -0.03, r: 0.034 }, true);
  mouth(f, skin, [0, -0.115], 0.11, 0.014, '#8f3b3f', { thick: 0.026, skew: 0.004 });
  return skin;
}
function hair(f: Figure): void {
  f.ball(1, HAIR, { at: [-0.045, 0.03, 0], scale: [0.272, 0.27, 0.283], seg: 15 });
  // Parted fringe, one grey streak, and the bun.
  const front = ellipsoid([-0.02, 0.03, 0], [0.285, 0.26, 0.287]);
  f.band(front, -0.45, -0.02, (x) => 0.1 - 0.9 * (x + 0.02) ** 2, () => 0.33, HAIR, { cols: 6, rows: 2, lift: 0.018 });
  f.band(front, -0.03, 0.45, (x) => 0.12 - 0.95 * (x + 0.03) ** 2, () => 0.33, HAIR, { cols: 6, rows: 2, lift: 0.026 });
  f.band(front, 0.03, 0.085, (x) => 0.105 - 0.95 * (x + 0.03) ** 2, () => 0.36, GREY, { cols: 1, rows: 4, lift: 0.032 });
  f.ball(0.135, HAIR, { at: [-0.2, 0.27, 0], scale: [1, 0.92, 1.05], seg: 11 });
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const suit = '#ff5d73'; const accent = '#e9fff9'; const deep = '#a82f4d'; const cloth = '#d9405c';
  f.legs(() => {
    f.bone([0, 0.6, 0], [0, 0.35, 0], 0.115, 0.085, deep);
    f.bone([0, 0.35, 0], [0, 0.15, 0], 0.085, 0.075, suit);
    f.cuff([0, 0.3, 0], [0, 0.36, 0], 0.1, 0.112, accent);
    f.shoe(0.32, 0.18, 0.13, suit, accent, 0.05);
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.01, -0.19, 0.06 * s], 0.09, 0.07, suit);
    f.bone([-0.01, -0.19, 0.06 * s], [0.09, -0.33, 0.07 * s], 0.068, 0.06, suit);
    f.cuff([0.03, -0.25, 0.066 * s], [0.095, -0.34, 0.07 * s], 0.098, 0.076, accent);
    f.mitt([0.12, -0.385, 0.07 * s], 0.092, accent, s);
  });
  const skin = f.torso(BODY, 0.86, 1.04, suit);
  f.belt(skin, 0.77, 0.075, accent, { lift: 0.014 });
  // Cape straps run from the clasps to the heart.
  f.mirror((s) => f.band(skin, s * 0.04, s * 0.15, (x) => 0.99 + Math.abs(x) * 0.72 - 0.022, (x) => 0.99 + Math.abs(x) * 0.72 + 0.022, accent, { cols: 3, rows: 1, lift: 0.016 }));
  f.decal(skin, [0, 0.93], HEART, accent, { lift: 0.03, size: 1.2, glow: 0.4 });
  const beat = (x: number): number => (Math.abs(x) > 0.055 ? 0.945 : x < -0.018 ? 0.945 + (x + 0.055) * 1.5 : x < 0.02 ? 1.0 - (x + 0.018) * 2.9 : 0.89 + (x - 0.02) * 1.57);
  f.band(skin, -0.105, 0.105, (x) => beat(x) - 0.011, (x) => beat(x) + 0.011, deep, { cols: 14, rows: 1, lift: 0.04 });
  // The cape: short, full, squared at the shoulders, standing collar.
  f.lathe([[0.15, 1.06], [0.19, 1.12], [0.235, 1.22], [0.215, 1.225], [0.13, 1.13]], cloth, { seg: 14, scale: [0.95, 1, 1.05], at: [-0.03, 0, 0] });
  f.mirror((s) => f.ball(0.13, cloth, { at: [-0.03, 1.075, 0.235 * s], scale: [1.05, 0.62, 0.95], seg: 10 }));
  f.mirror((s) => f.ball(0.034, '#ffd56b', { at: [0.13, 1.09, 0.12 * s], seg: 7 }));
  f.cloth([-0.12, 1.1, 0], () => f.sheet({ y: 1.13, len: 0.62, top: 0.29, bottom: 0.47, back: 0.15, curl: 0.17, dip: 0.06, flare: 0.17, fold: 0.032, folds: 3, cols: 11, color: cloth, lining: accent, trim: accent, hem: (c) => -0.08 * c * c }));
  f.head(() => {
    const s2 = face(f);
    hair(f);
    domino(f, s2, 0.03, 0.62, 0.15, deep, { peak: 0.045, dip: 0.03 });
    lenses(f, s2, { on: [0.1, 0.036], size: [0.125, 0.092], slant: 0.035, flat: 0.35 });
    // Folded cap with a pulse-red pip.
    const crown = ({ half: 1, at: (x: number, y: number) => ellipsoid([-0.1 + y * 0.35, 0, 0], [0.24 + y * 0.35, 1, 0.24 + y * 0.45]).at(x, 0).setY(0.21 + y) }) satisfies Surface;
    f.band(crown, -0.25, 0.25, (x) => -0.3 * x * x, (x) => 0.15 - 0.9 * x * x, accent, { cols: 10, rows: 2, lift: 0.02, closed: true });
    f.decal(crown, [0, 0.07], HEART, suit, { size: 0.42, lift: 0.036, fine: 0 });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const scrubs = '#6f9a97'; const deep = '#587f7d'; const under = '#c9c4b8';
  f.legs(() => {
    f.bone([0, 0.6, 0], [0, 0.2, 0], 0.125, 0.105, scrubs);
    f.cuff([0, 0.11, 0], [0, 0.22, 0], 0.115, 0.107, scrubs);
    f.shoe(0.31, 0.185, 0.13, '#e2dccd', '#b9b2a2', 0.05);
  });
  f.arms((s) => {
    f.bone([-0.01, -0.17, 0.056 * s], [0.09, -0.33, 0.07 * s], 0.066, 0.056, under);
    f.cuff([0, -0.0, 0.01 * s], [-0.012, -0.2, 0.062 * s], 0.094, 0.108, scrubs);
    f.ball(0.094, scrubs, { seg: 9 });
    f.mitt([0.12, -0.38, 0.07 * s], 0.084, SKIN, s);
    if (s > 0) f.cuff([0.05, -0.27, 0.07 * s], [0.07, -0.3, 0.07 * s], 0.068, 0.068, '#3f3f47', { seg: 8 });
  });
  const tunic: readonly V2[] = [[0.001, 0.5], [0.262, 0.5], [0.255, 0.6], [0.225, 0.78], [0.235, 0.95], [0.222, 1.05], [0.13, 1.12], [0.001, 1.15]];
  const skin = f.torso(tunic, 0.87, 1.02, scrubs);
  f.belt(skin, 0.525, 0.045, deep);
  f.mirror((s) => f.decal(skin, [0.125 * s, 0.64], [[-0.07, -0.06], [0.07, -0.06], [0.07, 0.06], [-0.07, 0.06]], deep, { lift: 0.018, fine: 0 }));
  f.decal(skin, [0, 1.055], [[-0.1, 0.06], [0, -0.08], [0.1, 0.06]], under, { lift: 0.012 });
  // Lanyard and badge, tilted by the walk to the ward.
  f.mirror((s) => f.band(skin, s < 0 ? -0.105 : 0, s < 0 ? 0 : 0.105, (x) => 0.86 + Math.abs(x) * 2.1 - 0.014, (x) => 0.86 + Math.abs(x) * 2.1 + 0.014, '#b05a4e', { cols: 4, rows: 1, lift: 0.022 }));
  f.decal(skin, [0.005, 0.81], [[-0.045, -0.06], [0.045, -0.06], [0.045, 0.06], [-0.045, 0.06]], '#f1ecdf', { lift: 0.032, fine: 0, turn: 0.08 });
  f.decal(skin, [0.005, 0.825], [[-0.024, -0.026], [0.024, -0.026], [0.024, 0.026], [-0.024, 0.026]], '#8d7a72', { lift: 0.04, fine: 0, turn: 0.08 });
  // Stethoscope round the neck.
  f.ring(0.165, 0.021, '#3d434c', { at: [0, 1.12, 0], rot: [Math.PI / 2, 0.12, 0], scale: [0.95, 1.05, 1] });
  f.bone([0.13, 1.1, -0.11], [0.225, 0.9, -0.13], 0.018, 0.018, '#3d434c', { seg: 5 });
  f.tube(0.038, 0.038, 0.03, '#b9bec4', { at: [0.232, 0.88, -0.13], rot: [0, 0, Math.PI / 2], seg: 9 });
  f.head(() => {
    const s2 = face(f);
    hair(f);
    // Pen through the bun.
    f.bone([-0.19, 0.24, 0.2], [-0.2, 0.33, -0.21], 0.016, 0.016, '#c98f3b', { seg: 5 });
    eyes(f, s2, { on: [0.098, 0.03], size: [0.105, 0.112], iris: '#43281c', lid: { color: '#c98a68', amount: 0.24 }, brow: { color: HAIR, y: 0.108, w: 0.11, h: 0.024, tilt: 0.008 } });
    f.pair(s2, [0.098, -0.044], oval(0.085, 0.016, 7), DEEP, { lift: 0.005, fine: 0 });
  });
  return { geometry: f.build(), gait: GAIT };
}

export const nurse = { masked, cover };
