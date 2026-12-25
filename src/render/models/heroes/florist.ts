import { WALK, type UnitLook } from '../../units';
import { domino, eyes, lenses, mouth, skull } from './face';
import { ellipsoid, Figure, oval, type Rig, type Surface, type V2, type V3 } from './figure';
import { Vector3 } from 'three';

// Juniper Cho, 28. Light on her feet, blunt fringe, soil under every nail.
const RIG: Rig = { hip: [0.58, 0.11], shoulder: [1.0, 0.225], neck: 1.07, head: [0.02, 1.33], tilt: 0.28 };
const GAIT = { ...WALK, leg: 0.82, arm: 0.75, bob: 0.075, lean: 0.12, stride: 0.95, sway: 0.045 };
const SKIN = '#f0c9a4'; const DEEP = '#e0a583'; const HAIR = '#2a2230';
const WAIST: readonly V2[] = [[0, 0.6], [0.17, 0.6], [0.172, 0.73], [0.205, 0.88], [0.2, 0.97], [0.12, 1.04], [0, 1.07]];

/** Five round petals as one outline. */
const BLOOM: readonly V2[] = Array.from({ length: 20 }, (_, i) => { const a = Math.PI / 2 + ((i - 2) / 20) * Math.PI * 2; const r = [0.4, 0.93, 1.06, 0.93][i % 4]!; return [Math.cos(a) * r, Math.sin(a) * r] as const; });
/** Gently cupped, so petals catch the light. */
const CUP: Surface = { half: 1, at: (x, y) => new Vector3(1.6 * (x * x + y * y), y, -x) };

function face(f: Figure): Surface {
  const skin = skull(f, [0.04, -0.03, 0], [0.262, 0.248, 0.27], SKIN, { color: DEEP, y: -0.035, r: 0.03 });
  mouth(f, skin, [0.004, -0.105], 0.1, 0.02, '#b14a52', { thick: 0.022 });
  f.mirror((s) => f.decal(skin, [0.155 * s, -0.05], oval(0.08, 0.06, 9), '#f0ab93', { lift: 0.004, fine: 0 }));
  return skin;
}
/** A chin-length bob, cut with a ruler. */
function hair(f: Figure): void {
  f.ball(1, HAIR, { at: [-0.04, 0.03, 0], scale: [0.285, 0.275, 0.3], seg: 13 });
  f.lathe([[0.2, -0.235], [0.3, -0.235], [0.318, -0.12], [0.3, 0.04]], HAIR, { at: [-0.075, 0, 0], scale: [0.83, 1, 1.02], seg: 14 });
  const front = ellipsoid([-0.02, 0.02, 0], [0.292, 0.27, 0.3]);
  f.band(front, -0.36, 0.36, (x) => 0.098 - 0.25 * x * x, () => 0.33, HAIR, { cols: 8, rows: 2, lift: 0.014 });
  const side = ellipsoid([-0.005, -0.03, 0], [0.292, 0.4, 0.292]);
  f.mirror((s) => f.band(side, s * 0.24, s * 0.5, () => -0.16, () => 0.2, HAIR, { cols: 3, rows: 3, lift: 0.012 }));
}
function bloom(f: Figure, at: V3, rot: V3, r: number, petals: string, middle: string): void {
  f.group({ at, rot }, () => {
    f.group({ rot: [0, -Math.PI / 2, 0] }, () => f.decal(CUP, [0, 0], BLOOM, petals, { size: r, lift: r * 0.14, fine: 0 }));
    f.ball(r * 0.4, middle, { at: [0, 0, r * 0.14], scale: [1, 1, 0.7], seg: 5 });
  });
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const suit = '#37b24d'; const accent = '#ff8fab'; const deep = '#1f7a45'; const light = '#8ed46a'; const mask = '#1d5a3c'; const yolk = '#ffd76a';
  f.legs((s) => {
    f.bone([0, 0.55, 0], [0, 0.32, 0], 0.108, 0.082, deep);
    f.bone([0, 0.32, 0], [0, 0.14, 0], 0.08, 0.07, suit);
    f.shoe(0.31, 0.175, 0.13, accent, deep, 0.05);
    // Boot tops of folded leaves.
    for (const a of [0.2, 2.3, 4.3]) f.leaf(0.15, 0.13, 0.05, light, { at: [0, 0.2, 0], rot: [0, a * s, 0.75], rows: 2 });
  });
  f.arms((s) => {
    f.bone([0, -0.02, 0], [-0.01, -0.175, 0.06 * s], 0.082, 0.064, suit);
    f.bone([-0.01, -0.175, 0.06 * s], [0.09, -0.3, 0.07 * s], 0.062, 0.056, suit);
    f.cuff([0.035, -0.235, 0.066 * s], [0.095, -0.31, 0.07 * s], 0.09, 0.072, light);
    f.mitt([0.12, -0.355, 0.07 * s], 0.088, deep, s);
  });
  const skin = f.torso(WAIST, 0.86, 1.05, suit);
  // A tulip turned upside down for a skirt.
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    f.group({ at: [0, 0.745, 0], rot: [0, a, 0] }, () => f.leaf(0.36, 0.3, 0.13, i % 2 ? accent : '#ffb3c6', { at: [0.13, 0, 0], rot: [0, 0, -0.62], rows: 4 }));
  }
  f.belt(skin, 0.735, 0.055, deep, { lift: 0.02 });
  f.decal(skin, [0, 0.885], BLOOM, accent, { size: 0.085, lift: 0.022, fine: 0, glow: 0.3 });
  f.decal(skin, [0, 0.885], oval(0.07, 0.07, 9), yolk, { lift: 0.038, fine: 0 });
  // Shoulder leaves, two a side.
  f.mirror((s) => {
    f.leaf(0.45, 0.3, 0.27, light, { at: [-0.02, 1.04, 0.1 * s], rot: [0, (-Math.PI / 2) * s, 0.55], rows: 3 });
    f.leaf(0.33, 0.21, 0.17, suit, { at: [0.05, 1.07, 0.09 * s], rot: [0, -1.05 * s, 0.65], rows: 3 });
  });
  f.lathe([[0.12, 1.0], [0.165, 1.035], [0.155, 1.1], [0.11, 1.12]], deep, { seg: 11 });
  // Cape of overlapping leaves.
  f.cloth([-0.12, 1.04, 0], () => {
    const long = (z: number, len: number, w: number, back: number, color: string, lining: string): void => {
      f.drape({ cols: 2, rows: 6, color, lining, inner: [0.022, 0, 0], at: (c, t) => {
        const w2 = w * Math.sin(Math.PI * (0.2 + 0.8 * t)) ** 0.75;
        return [-0.13 - back * Math.sin((t * Math.PI) / 2) - 0.035 * (1 - Math.abs(c)) * Math.min(1, t * 3) - 0.04 * t, 1.04 - len * t, z * (1 + t * 0.9) + c * w2];
      } });
    };
    long(0.17, 0.62, 0.13, 0.1, deep, light); long(-0.17, 0.62, 0.13, 0.1, deep, light);
    long(0.075, 0.72, 0.14, 0.14, suit, light); long(-0.075, 0.72, 0.14, 0.14, suit, light);
    long(0, 0.84, 0.13, 0.185, light, light);
  });
  f.head(() => {
    const s2 = face(f);
    hair(f);
    domino(f, s2, 0.025, 0.6, 0.145, mask, { peak: 0.04, dip: 0.03 });
    lenses(f, s2, { on: [0.102, 0.03], size: [0.125, 0.105], slant: 0.03, flat: 0.1 });
    // The crown sits on the fringe and thins out behind.
    const ring = 7;
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * Math.PI * 2;
      const big = 0.098 - 0.034 * Math.abs(Math.sin(a / 2));
      const p: V3 = [-0.035 + Math.cos(a) * 0.268, 0.175 + Math.cos(a) * 0.03, Math.sin(a) * 0.285];
      bloom(f, p, [-0.5 * Math.sin(a), Math.PI / 2 - a, 0], big, i % 3 === 0 ? accent : i % 3 === 1 ? '#fff3e2' : '#ffb84d', i % 3 === 2 ? '#c2583f' : yolk);
      f.group({ at: [-0.035, 0.165, 0], rot: [0, -a - 0.35, 0] }, () => f.leaf(0.15, 0.08, 0.02, light, { at: [0.25, 0, 0], rot: [0, 0, 0.55], rows: 2 }));
    }
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const shirt = '#c9bfae'; const stripe = '#7d8794'; const apron = '#5d7060'; const jeans = '#56607a'; const boots = '#7a6b4d';
  f.legs(() => {
    f.bone([0, 0.55, 0], [0, 0.28, 0], 0.112, 0.09, jeans);
    f.cuff([0, 0.08, 0], [0, 0.32, 0], 0.085, 0.108, boots);
    f.shoe(0.3, 0.18, 0.13, boots, '#4c4335', 0.05);
  });
  f.arm(1, (s) => {
    f.bone([0, -0.02, 0], [-0.01, -0.175, 0.06 * s], 0.09, 0.08, shirt);
    f.cuff([-0.006, -0.12, 0.045 * s], [-0.01, -0.165, 0.058 * s], 0.086, 0.084, stripe);
    f.cuff([-0.02, -0.165, 0.06 * s], [0.02, -0.215, 0.062 * s], 0.085, 0.082, stripe);
    f.bone([-0.01, -0.175, 0.06 * s], [0.09, -0.3, 0.07 * s], 0.06, 0.05, SKIN);
    f.mitt([0.12, -0.35, 0.07 * s], 0.08, SKIN, s);
  });
  // Bouquet in the crook of the other arm.
  f.carry(-1, () => {
    f.bone([0, -0.02, 0], [0.02, -0.18, -0.06], 0.09, 0.08, shirt);
    f.cuff([0.015, -0.13, -0.045], [0.02, -0.19, -0.06], 0.087, 0.087, stripe);
    f.bone([0.02, -0.18, -0.06], [0.2, -0.17, 0.06], 0.06, 0.052, SKIN);
    f.ball(0.08, SKIN, { at: [0.24, -0.16, 0.08], seg: 9 });
    f.group({ at: [0.2, -0.11, 0.02], rot: [-0.32, 0, -0.18] }, () => {
      f.cone(0.18, 0.42, '#bfa27a', { at: [0, 0.03, 0], rot: [Math.PI, 0, 0], seg: 10 });
      f.lathe([[0.16, 0.2], [0.2, 0.3], [0.185, 0.3], [0.15, 0.24]], '#d2b88f', { seg: 10 });
      f.ball(0.165, '#66805c', { at: [0, 0.27, 0], scale: [1, 0.6, 1], seg: 8 });
      const heads: readonly (readonly [V3, V3, number, string, string])[] = [
        [[0.09, 0.35, 0.04], [-1.1, 0.9, 0], 0.09, '#d58a94', '#e8c978'], [[-0.05, 0.38, 0.09], [-1.2, -0.3, 0], 0.085, '#e6dac2', '#c99a4e'],
        [[-0.04, 0.38, -0.08], [-1.7, 0, 0], 0.085, '#cf9a55', '#7d4a35'], [[0.1, 0.33, -0.09], [-1.7, 0.6, 0], 0.075, '#e6dac2', '#c99a4e'], [[0.0, 0.42, 0], [-1.45, 0, 0], 0.08, '#c4717f', '#e8c978'],
      ];
      for (const [at, rot, r, petals, middle] of heads) bloom(f, at, rot, r, petals, middle);
      for (const a of [0.6, 2.4, 4.2]) f.leaf(0.2, 0.09, 0.05, '#7d9a6a', { at: [0, 0.27, 0], rot: [0, a, 0.75], rows: 3 });
    });
  });
  const body = f.torso(WAIST, 0.87, 1.06, shirt);
  f.ball(0.19, jeans, { at: [0, 0.55, 0], scale: [0.95, 0.6, 1.08], seg: 10 });
  for (const y of [0.8, 0.88, 0.96]) f.belt(body, y, 0.028, stripe, { lift: 0.006 });
  // Canvas apron with a front pocket, tied behind.
  f.band(body, -0.12, 0.12, () => 0.72, () => 0.95, apron, { cols: 4, rows: 3, lift: 0.018 });
  f.mirror((s) => f.band(body, s * 0.1 - 0.014, s * 0.1 + 0.014, () => 0.93, () => 1.05, '#46564a', { cols: 1, rows: 3, lift: 0.018 }));
  const skirt = f.torso([[0.27, 0.4], [0.262, 0.42], [0.215, 0.62], [0.182, 0.735], [0.17, 0.735]], 0.93, 1.06, apron);
  f.belt(body, 0.735, 0.04, '#46564a', { lift: 0.028 });
  f.band(skirt, -0.12, 0.12, () => 0.52, () => 0.65, '#506254', { cols: 5, rows: 1, lift: 0.012 });
  f.group({ at: [0.2, 0.67, -0.07], rot: [0, 0, 0.12] }, () => { f.chip(0.02, 0.13, 0.035, '#a8a49a'); f.chip(0.026, 0.05, 0.042, '#a5553f', { at: [0, 0.07, 0] }); });
  f.mirror((s) => f.leaf(0.15, 0.09, 0.05, '#46564a', { at: [-0.18, 0.735, 0], rot: [0, Math.PI - 1.1 * s, 0.1], rows: 3 }));
  f.head(() => {
    const s2 = face(f);
    hair(f);
    eyes(f, s2, { on: [0.1, 0.026], size: [0.108, 0.108], iris: '#33211d', brow: { color: HAIR, y: 0.094, w: 0.1, h: 0.02, tilt: 0.006 } });
    // One daisy she forgot was there.
    bloom(f, [0.02, 0.15, 0.29], [-0.35, 0.35, 0], 0.06, '#efe6d2', '#d8a748');
  });
  return { geometry: f.build(), gait: GAIT };
}

export const florist = { masked, cover };
