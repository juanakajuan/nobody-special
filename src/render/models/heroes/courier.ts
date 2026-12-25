import { WALK, type UnitLook } from '../../units';
import { eyes, grin, lenses, skull } from './face';
import { ellipsoid, Figure, oval, type Rig, type Surface, type V2 } from './figure';

// Theo Marsh, 24. All legs, always leaning into the next junction.
const RIG: Rig = { hip: [0.7, 0.115], shoulder: [1.17, 0.27], neck: 1.24, head: [0.02, 1.52], tilt: 0.28 };
const GAIT = { ...WALK, leg: 0.98, arm: 0.95, lean: 0.24, bob: 0.07 };
const SKIN = '#d29a6b'; const DEEP = '#b0744c'; const HAIR = '#2a1b1c';
const CHEST: readonly V2[] = [[0.001, 0.68], [0.18, 0.68], [0.195, 0.84], [0.25, 1.04], [0.245, 1.14], [0.14, 1.22], [0.001, 1.25]];

function face(f: Figure, ears: boolean): Surface {
  const skin = skull(f, [0.05, -0.05, 0], [0.265, 0.25, 0.265], SKIN, { color: DEEP, y: -0.03, r: 0.038 }, ears);
  grin(f, skin, [0.01, -0.105], 0.17, 0.055, '#4a1f22', 0.012);
  return skin;
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const suit = '#f2542d'; const accent = '#ffd23f'; const dark = '#2b2140';
  f.legs(() => {
    f.bone([0, 0.66, 0], [0.01, 0.4, 0], 0.115, 0.088, dark);
    f.bone([0.01, 0.4, 0], [0, 0.16, 0], 0.09, 0.075, suit);
    f.cuff([0.012, 0.36, 0], [0.012, 0.445, 0], 0.098, 0.104, accent);
    f.tube(0.105, 0.088, 0.1, accent, { at: [0, 0.2, 0], seg: 10 });
    f.shoe(0.37, 0.2, 0.14, suit, accent, 0.07);
    f.plate([[0.04, 0.02], [0.02, 0.14], [-0.2, 0.24], [-0.13, 0.08]], 0.04, accent, { at: [-0.07, 0.08, 0] });
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.02, -0.21, 0.07 * s], 0.098, 0.076, suit);
    f.bone([-0.02, -0.21, 0.07 * s], [0.08, -0.36, 0.08 * s], 0.074, 0.068, dark);
    f.cuff([0.03, -0.285, 0.077 * s], [0.09, -0.365, 0.08 * s], 0.1, 0.082, accent);
    f.mitt([0.12, -0.42, 0.08 * s], 0.105, accent, s);
  });
  f.ball(0.19, dark, { at: [0, 0.66, 0], scale: [0.88, 0.72, 1.12], seg: 10 });
  const skin = f.torso(CHEST, 0.86, 1.1, suit);
  f.belt(skin, 0.72, 0.075, dark);
  f.decal(skin, [0, 0.72], oval(0.13, 0.1, 8), accent, { lift: 0.03 });
  // Fast forward
  f.mirror((s) => f.decal(skin, [0.055 * s - 0.005, 0.97], [[-0.07, 0.105], [-0.02, 0.105], [0.06, 0], [-0.02, -0.105], [-0.07, -0.105], [0.005, 0]], accent, { lift: 0.02, glow: 0.35 }));
  f.mirror((s) => f.band(skin, s * 0.21, s * 0.3, () => 0.76, () => 1.1, dark, { cols: 3, rows: 4 }));
  f.head(() => {
    face(f, false);
    // Time-trial helmet: a teardrop with the point behind.
    const drop: readonly V2[] = [[0.001, -0.31], [0.14, -0.285], [0.25, -0.2], [0.3, -0.06], [0.3, 0.05], [0.255, 0.22], [0.17, 0.4], [0.07, 0.56], [0.001, 0.62]];
    const lie = Math.PI / 2 + 0.16;
    f.lathe(drop, suit, { rot: [0, 0, lie], at: [-0.02, 0.075, 0], scale: [0.92, 1, 1], seg: 16 });
    f.lathe(drop, accent, { rot: [0, 0, lie], at: [-0.02, 0.075, 0], scale: [0.96, 1.02, 0.24], seg: 12 });
    f.mirror((s) => f.lathe(drop, dark, { rot: [0.0, 0, lie], at: [-0.07, 0.068, 0.12 * s], scale: [0.9, 0.6, 0.15], seg: 9 }));
    const visor = ellipsoid([0.04, 0, 0], [0.292, 0.285, 0.296]);
    f.band(visor, -0.42, 0.42, (x) => -0.045 + 0.05 * Math.max(0, 1 - (x / 0.09) ** 2) + 0.25 * x * x, (x) => 0.125 - 0.1 * x * x, dark, { cols: 14, lift: 0.018 });
    lenses(f, visor, { on: [0.1, 0.042], size: [0.15, 0.115], slant: 0.05, lift: 0.028 });
    f.mirror((s) => f.tube(0.075, 0.075, 0.05, accent, { at: [0, -0.02, 0.29 * s], rot: [Math.PI / 2, 0, 0], seg: 10 }));
  });
  f.lathe([[0.16, 1.15], [0.2, 1.19], [0.19, 1.26], [0.13, 1.29]], accent, { seg: 12 });
  f.cloth([-0.16, 1.24, 0], () => {
    f.ball(0.07, accent, { at: [-0.19, 1.22, 0.02], seg: 8 });
    f.sheet({ y: 1.24, len: 0.74, top: 0.05, bottom: 0.115, back: 0.2, flare: 0.1, curl: 0, z: 0.07, cols: 3, color: accent, lining: '#e8a92c', hem: (c) => c * 0.08, folds: 1 });
    f.sheet({ y: 1.24, len: 0.56, top: 0.05, bottom: 0.105, back: 0.23, flare: 0.16, curl: 0, z: -0.07, cols: 3, color: accent, lining: '#e8a92c', hem: (c) => -c * 0.08, folds: 1 });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const jacket = '#5f7480'; const trim = '#46555f'; const bag = '#b08a4a'; const trousers = '#3c3a45'; const helmet = '#8b9298';
  f.legs((s) => {
    f.bone([0, 0.66, 0], [0.01, 0.4, 0], 0.118, 0.098, trousers);
    // One trouser leg rolled clear of the chain.
    if (s > 0) { f.tube(0.112, 0.112, 0.06, '#54515f', { at: [0.01, 0.37, 0], seg: 10 }); f.bone([0.01, 0.36, 0], [0, 0.14, 0], 0.075, 0.062, SKIN); f.tube(0.078, 0.072, 0.09, '#cfc8ba', { at: [0, 0.17, 0], seg: 9 }); }
    else f.bone([0.01, 0.4, 0], [0, 0.17, 0], 0.098, 0.088, trousers);
    f.shoe(0.36, 0.2, 0.135, '#8d5f4c', '#d8cfbd', 0.07);
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.02, -0.21, 0.07 * s], 0.105, 0.088, jacket);
    f.bone([-0.02, -0.21, 0.07 * s], [0.08, -0.35, 0.08 * s], 0.086, 0.082, jacket);
    f.cuff([0.055, -0.32, 0.08 * s], [0.095, -0.375, 0.08 * s], 0.094, 0.09, trim);
    f.mitt([0.12, -0.42, 0.08 * s], 0.092, SKIN, s);
  });
  const coat: readonly V2[] = [[0.001, 0.58], [0.21, 0.58], [0.225, 0.64], [0.215, 0.84], [0.262, 1.04], [0.255, 1.14], [0.15, 1.225], [0.001, 1.25]];
  const skin = f.torso(coat, 0.88, 1.08, jacket);
  f.belt(skin, 0.625, 0.07, trim);
  f.band(skin, -0.014, 0.014, () => 0.62, () => 1.18, trim, { cols: 1, rows: 5, lift: 0.02 });
  f.sash(skin, 0.93, -0.27, 0.075, '#4b4038', { lift: 0.022 });
  f.decal(skin, [-0.08, 1.02], [[-0.035, -0.03], [0.035, -0.03], [0.035, 0.03], [-0.035, 0.03]], '#ddd2bb', { lift: 0.036, turn: 0.7 });
  // The bag, high on the back, one flap, one reflective stripe.
  f.group({ at: [-0.33, 0.98, 0], rot: [0.12, 0, 0.06] }, () => {
    f.block(0.2, 0.38, 0.46, bag, { r: 0.05 });
    f.block(0.225, 0.2, 0.475, '#96733a', { at: [-0.004, 0.105, 0], r: 0.05 });
    f.block(0.02, 0.045, 0.4, '#e6dfc9', { at: [-0.108, -0.06, 0], r: 0.008 });
    f.block(0.03, 0.09, 0.07, '#4b4038', { at: [-0.115, 0.01, 0], r: 0.01 });
  });
  f.lathe([[0.13, 1.18], [0.19, 1.2], [0.2, 1.28], [0.16, 1.3]], trim, { seg: 12 });
  f.head(() => {
    const skin = face(f, true);
    // Short twists escaping under the helmet.
    for (const [x, y, z, r] of [[-0.18, -0.02, 0.15, 0.09], [-0.2, -0.04, 0, 0.1], [-0.18, -0.02, -0.15, 0.09], [-0.08, 0, 0.24, 0.075], [-0.08, 0, -0.24, 0.075]] as const) f.gem(r, HAIR, { at: [x, y, z], detail: 1 });
    f.dome(1, Math.PI * 0.56, helmet, { at: [-0.005, 0.045, 0], rot: [0, 0, 0.1], scale: [0.335, 0.27, 0.292], seg: 18, rows: 6 });
    const lid = ellipsoid([-0.005, 0.045, 0], [0.335, 0.27, 0.292]);
    f.group({ rot: [0, 0, 0.1] }, () => {
      for (const x of [-0.17, 0, 0.17]) f.block(0.36, 0.05, 0.05, '#4d545b', { at: [-0.01, 0.282 - Math.abs(x) * 0.32, x * 0.95], rot: [x * 2.2, 0, 0], r: 0.02 });
      f.band(lid, -0.36, 0.36, () => -0.03, () => 0.02, '#4d545b', { cols: 14, rows: 1, lift: 0.014 });
    });
    f.mirror((s) => f.bone([0.07, 0.03, 0.262 * s], [0.1, -0.27, 0.1 * s], 0.014, 0.014, '#3a3a40', { seg: 5 }));
    eyes(f, skin, { on: [0.1, 0.035], size: [0.115, 0.13], iris: '#2b1712', brow: { color: HAIR, y: 0.128, w: 0.12, h: 0.032, tilt: -0.012 } });
  });
  return { geometry: f.build(), gait: GAIT };
}

export const courier = { masked, cover };
