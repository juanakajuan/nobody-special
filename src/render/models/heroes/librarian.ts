import { WALK, type UnitLook } from '../../units';
import { domino, eyes, mouth, skull } from './face';
import { ellipsoid, Figure, latheSkin, oval, type Rig, type Surface, type V2, type V3 } from './figure';

// Odette Finch, 57. A long vertical line with an opinion.
const RIG: Rig = { hip: [0.86, 0.09], shoulder: [1.37, 0.2], neck: 1.45, head: [0.02, 1.69], tilt: 0.28 };
const GAIT = { ...WALK, leg: 0.5, arm: 0.38, bob: 0.02, lean: 0.06, stride: 0.72, sway: 0.012 };
const SKIN = '#efcdb4'; const DEEP = '#dfa38d'; const HAIR = '#8c4030'; const SILVER = '#d8cfc8';
const SLIM: readonly V2[] = [[0, 0.8], [0.165, 0.8], [0.17, 0.9], [0.152, 1.02], [0.185, 1.22], [0.178, 1.34], [0.1, 1.42], [0, 1.45]];

function face(f: Figure): Surface {
  return skull(f, [0.035, -0.02, 0], [0.228, 0.25, 0.228], SKIN, { color: DEEP, y: -0.03, r: 0.034, long: 1.35 }, true);
}
/** Swept up and up, with one silver streak. */
function hair(f: Figure): void {
  f.ball(1, HAIR, { at: [-0.035, 0.035, 0], scale: [0.24, 0.255, 0.246], seg: 13 });
  const front = ellipsoid([-0.01, 0.03, 0], [0.246, 0.26, 0.25]);
  f.band(front, -0.36, 0.36, (x) => 0.15 - 1.6 * x * x, () => 0.33, HAIR, { cols: 10, rows: 2, lift: 0.018 });
  f.band(front, 0.02, 0.075, (x) => 0.14 - 1.6 * x * x, () => 0.34, SILVER, { cols: 1, rows: 3, lift: 0.027 });
  f.lathe([[0.17, 0], [0.205, 0.07], [0.19, 0.16], [0.13, 0.24], [0, 0.275]], HAIR, { at: [-0.06, 0.195, 0], rot: [0, 0, 0.22], seg: 12 });
  f.lathe([[0.2, 0.045], [0.213, 0.07], [0.205, 0.105]], SILVER, { at: [-0.06, 0.195, 0], rot: [0.12, 0, 0.3], seg: 12 });
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const coat = '#7b5ea7'; const accent = '#f6c667'; const deep = '#4a3870'; const dark = '#2a2145';
  f.legs(() => {
    f.bone([0, 0.82, 0], [0, 0.46, 0], 0.09, 0.07, dark);
    f.bone([0, 0.46, 0], [0, 0.14, 0], 0.07, 0.058, dark);
    f.cuff([0, 0.36, 0], [0, 0.42, 0], 0.082, 0.09, accent);
    f.shoe(0.31, 0.145, 0.115, deep, accent, 0.06);
  });
  f.arms((s) => {
    f.bone([0, -0.01, 0], [-0.02, -0.26, 0.05 * s], 0.078, 0.062, coat);
    f.bone([-0.02, -0.26, 0.05 * s], [0.07, -0.46, 0.05 * s], 0.06, 0.056, coat);
    f.cuff([0.03, -0.375, 0.05 * s], [0.08, -0.485, 0.05 * s], 0.074, 0.098, deep);
    f.mitt([0.105, -0.54, 0.05 * s], 0.08, accent, s);
  });
  const skin = f.torso(SLIM, 0.88, 1.06, coat);
  f.band(skin, -0.075, 0.075, () => 0.82, () => 1.35, dark, { cols: 2, rows: 4, lift: 0.01 });
  f.mirror((s) => { for (const y of [0.99, 1.1, 1.21]) f.decal(skin, [0.112 * s, y], oval(0.042, 0.042, 6), accent, { lift: 0.018, fine: 0 }); });
  f.belt(skin, 0.91, 0.05, deep, { lift: 0.02 });
  // The coat: a fitted skirt in front, and a tail to the ankles that lifts when she moves.
  f.torso([[0.262, 0.52], [0.25, 0.53], [0.21, 0.74], [0.168, 0.92], [0.15, 0.92]], 0.95, 1.05, coat);
  f.torso([[0.23, 0.522], [0.262, 0.515], [0.268, 0.545], [0.255, 0.56]], 0.95, 1.05, accent);
  f.cloth([-0.1, 0.95, 0], () => f.sheet({ y: 0.95, len: 0.8, top: 0.15, bottom: 0.33, back: 0.13, curl: 0.12, flare: 0.15, belly: 0.085, fold: 0.03, folds: 3, cols: 10, rows: 7, color: coat, lining: accent, trim: accent, hem: (c) => -0.1 * c * c }));
  f.mirror((s) => f.ball(0.085, coat, { at: [0, 1.4, 0.19 * s], scale: [1, 0.7, 1.05], seg: 8 }));
  // A collar to the nose, worn open, with a raised finger where her mouth would be.
  const flare: readonly V2[] = [[0.115, 1.37], [0.17, 1.42], [0.225, 1.52], [0.255, 1.66], [0.238, 1.66], [0.2, 1.5]];
  const collar = f.torso(flare, 1.12, 1.04, deep, { at: [0.035, 0, 0], seg: 15 });
  const front: Surface = { half: collar.half, at: (x, y) => collar.at(x, y).add({ x: 0.035, y: 0, z: 0 }) };
  f.torso([[0.248, 1.622], [0.27, 1.63], [0.272, 1.66], [0.236, 1.668]], 1.12, 1.04, accent, { at: [0.035, 0, 0], seg: 15 });
  // The skin runs on above the rim so the finger can reach her lips.
  const above = latheSkin([...flare.slice(0, 4), [0.262, 1.78]], 1.12, 1.04);
  const lips: Surface = { half: above.half, at: (x, y) => above.at(x, y).add({ x: 0.035, y: 0, z: 0 }) };
  f.decal(front, [0, 1.515], [[-0.068, -0.045], [0.05, -0.055], [0.076, -0.03], [0.076, 0.022], [0.055, 0.04], [-0.062, 0.04], [-0.08, 0.01]], accent, { lift: 0.024, glow: 0.35 });
  f.decal(lips, [-0.03, 1.612], [[-0.03, -0.1], [0.03, -0.1], [0.03, 0.09], [0.017, 0.115], [-0.017, 0.115], [-0.03, 0.09]], accent, { lift: 0.034, glow: 0.35 });
  for (const x of [0.014, 0.046]) f.band(front, x - 0.005, x + 0.005, () => 1.505, () => 1.552, deep, { cols: 1, rows: 1, lift: 0.03 });
  f.head(() => {
    const s2 = face(f);
    hair(f);
    domino(f, s2, 0.045, 0.56, 0.15, dark, { peak: 0.07, dip: 0.03 });
    // Half-moon lenses.
    f.pair(s2, [0.09, 0.05], [[-0.062, 0.026], [-0.052, -0.022], [-0.018, -0.046], [0.022, -0.044], [0.056, -0.014], [0.07, 0.04], [0.0, 0.03]], '#fff2cf', { lift: 0.034, glow: 0.95 });
    // Two long hairpins.
    f.mirror((s) => { const a: V3 = [-0.12, 0.27, -0.2 * s]; const b: V3 = [-0.16, 0.44, 0.24 * s]; f.bone(a, b, 0.012, 0.012, accent, { seg: 5 }); f.ball(0.036, accent, { at: b, seg: 7 }); });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const knit = '#8f7f98'; const rib = '#75667f'; const blouse = '#ddd2bf'; const tweed = '#6b5f58';
  f.legs(() => {
    f.bone([0, 0.5, 0], [0, 0.13, 0], 0.066, 0.052, '#584f5c');
    f.shoe(0.29, 0.145, 0.11, '#6e4436', '#3c2c2a', 0.055);
  });
  f.torso([[0, 0.38], [0.225, 0.38], [0.232, 0.42], [0.2, 0.7], [0.168, 0.9], [0.1, 0.95]], 0.95, 1.05, tweed);
  f.arm(1, (s) => {
    f.bone([0, -0.01, 0], [-0.02, -0.26, 0.05 * s], 0.086, 0.074, knit);
    f.bone([-0.02, -0.26, 0.05 * s], [0.06, -0.45, 0.05 * s], 0.072, 0.066, knit);
    f.cuff([0.035, -0.4, 0.05 * s], [0.07, -0.475, 0.05 * s], 0.075, 0.072, rib);
    f.mitt([0.1, -0.53, 0.05 * s], 0.074, SKIN, s);
  });
  // Books on the hip, arm underneath.
  f.carry(-1, () => {
    f.bone([0, -0.01, 0], [-0.01, -0.27, -0.06], 0.086, 0.074, knit);
    f.bone([-0.01, -0.27, -0.06], [0.2, -0.29, -0.01], 0.072, 0.064, knit);
    f.cuff([0.15, -0.286, -0.02], [0.215, -0.292, -0.005], 0.073, 0.073, rib);
    f.ball(0.076, SKIN, { at: [0.27, -0.29, 0.02], seg: 9 });
    const pile = [['#7c4a3f', 0.065, 0.32, 0.05], ['#4f6b66', 0.05, 0.28, -0.12], ['#b08c4d', 0.075, 0.3, 0.08], ['#5b5478', 0.045, 0.25, -0.05]] as const;
    let y = -0.215;
    for (const [color, h, w, turn] of pile) {
      f.group({ at: [0.17, y + h / 2, 0.0], rot: [0, turn, 0] }, () => {
        f.block(0.24, h, w, color, { r: 0.012 });
        f.chip(0.225, h * 0.62, w - 0.025, '#ece3cd', { at: [0.013, 0, 0.018] });
      });
      y += h + 0.003;
    }
  });
  const skin = f.torso(SLIM.map(([r, y]) => [r * 1.02, y] as const), 0.88, 1.06, blouse);
  // Cardigan: open down the front, long behind.
  const cardigan: Surface = f.torso([[0.225, 0.62], [0.235, 0.64], [0.2, 0.84], [0.172, 1.02], [0.2, 1.22], [0.19, 1.35], [0.12, 1.42]], 0.92, 1.08, knit);
  f.band(cardigan, -0.055, 0.055, () => 0.63, (x) => 1.41 - Math.abs(x) * 0.3, blouse, { cols: 2, rows: 7, lift: 0.006 });
  f.mirror((s) => f.band(cardigan, s * 0.075 - 0.02, s * 0.075 + 0.02, () => 0.63, () => 1.4, rib, { cols: 1, rows: 6, lift: 0.014 }));
  f.belt(cardigan, 0.645, 0.045, rib, { lift: 0.012 });
  f.decal(cardigan, [0.15, 0.78], [[-0.055, -0.05], [0.055, -0.05], [0.055, 0.05], [-0.055, 0.05]], rib, { lift: 0.014, fine: 0 });
  f.lathe([[0.09, 1.4], [0.13, 1.41], [0.115, 1.47], [0.085, 1.48]], blouse, { seg: 11 });
  f.decal(skin, [0, 1.36], oval(0.05, 0.06, 8), '#8c5a5f', { lift: 0.03, fine: 0 });
  f.head(() => {
    const s2 = face(f);
    hair(f);
    eyes(f, s2, { on: [0.086, 0.035], size: [0.088, 0.092], iris: '#4c5a45', lid: { color: '#e3b7a0', amount: 0.26 }, brow: { color: HAIR, y: 0.112, w: 0.1, h: 0.02, tilt: -0.004 } });
    mouth(f, s2, [0, -0.12], 0.075, 0.004, '#a24a48', { thick: 0.026, skew: 0.004 });
    // Half-moon glasses and the chain they hang from.
    f.mirror((s) => {
      const p = s2.at(0.088 * s, -0.004);
      f.group({ at: [p.x + 0.03, p.y, p.z], rot: [0, Math.PI / 2 - Math.atan2(p.z, p.x) * 0.7, 0] }, () => { f.hoop(0.058, 0.01, '#4a3f3b', { arc: Math.PI, rot: [0, 0, Math.PI], seg: 7 }); f.bone([-0.058, 0, 0], [0.058, 0, 0], 0.009, 0.009, '#4a3f3b', { seg: 5 }); });
      f.bone([0.2, 0.0, 0.17 * s], [-0.0, 0.0, 0.245 * s], 0.008, 0.008, '#4a3f3b', { seg: 5 });
      f.bone([-0.0, 0.0, 0.245 * s], [-0.07, -0.2, 0.19 * s], 0.009, 0.009, '#c2a05a', { seg: 5 });
    });
    f.bone([-0.13, 0.26, 0.2], [-0.15, 0.4, -0.22], 0.015, 0.015, '#c98f3b', { seg: 6 });
    f.ball(0.02, '#b8606a', { at: [-0.15, 0.405, -0.235], seg: 6 });
  });
  return { geometry: f.build(), gait: GAIT };
}

export const librarian = { masked, cover };
