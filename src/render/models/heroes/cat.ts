import { Part } from '../../kit';
import { type Gait, type UnitLook } from '../../units';
import { domino, mouth } from './face';
import { ellipsoid, Figure, lens, oval, type Rig, type V3 } from './figure';

// Biscuit. A cat.
const RIG: Rig = { hip: [0.33, 0.1], shoulder: [0.36, 0.1], neck: 0.5, head: [0.37, 0.67], tilt: 0.34 };
const GAIT: Gait = { leg: 0.72, arm: 0, bob: 0.035, lean: 0.03, stride: 1.25, sway: 0.03 };
const FUR = '#f08a24'; const STRIPE = '#bf5a1c'; const CREAM = '#fff1d6'; const NOSE = '#d9716a';

function body(f: Figure): void {
  // Diagonal pairs move together: front left with back right.
  for (const [x, s] of [[0.24, -1], [0.24, 1], [-0.24, -1], [-0.24, 1]] as const) {
    const front = x > 0;
    f.move((s < 0) === front ? Part.LegL : Part.LegR, [x, 0.32, 0.1 * s], () => f.group({ at: [x, 0, 0.115 * s] }, () => {
      if (!front) f.ball(0.125, FUR, { at: [0.01, 0.29, -0.01 * s], scale: [1.05, 1.15, 0.7], seg: 9 });
      f.bone([0, 0.3, 0], [front ? 0.01 : -0.025, 0.1, 0], 0.082, 0.052, FUR);
      f.bone([front ? 0.01 : -0.025, 0.12, 0], [0.005, 0.055, 0], 0.056, 0.052, CREAM);
      f.dome(1, Math.PI / 2, CREAM, { at: [0.035, 0.0, 0], scale: [0.095, 0.075, 0.068], seg: 10, rows: 3 });
    }));
  }
  f.ball(1, FUR, { at: [-0.02, 0.385, 0], scale: [0.4, 0.17, 0.165], seg: 14 });
  f.ball(1, CREAM, { at: [0.22, 0.36, 0], scale: [0.18, 0.15, 0.135], seg: 11 });
  f.bone([0.2, 0.42, 0], [0.32, 0.54, 0], 0.14, 0.12, FUR);
  const back = ellipsoid([-0.02, 0.385, 0], [0.4, 0.17, 0.165]);
  // Tabby bars over the spine.
  for (const [x, w] of [[-0.27, 0.05], [-0.15, 0.06], [-0.02, 0.06], [0.11, 0.05]] as const) {
    f.band({ half: 1, at: (u, v) => {
      const r = Math.sqrt(Math.max(0.05, 1 - ((x + v) / 0.4) ** 2));
      return back.at(0, 0).set(-0.02 + x + v, 0.385 + Math.cos(u) * 0.17 * r, Math.sin(u) * 0.165 * r);
    } }, -1.25, 1.25, (u) => (-w / 2) * (1 - 0.8 * Math.abs(u / 1.25)), (u) => (w / 2) * (1 - 0.8 * Math.abs(u / 1.25)), STRIPE, { cols: 8, rows: 1, lift: 0.007 });
  }
  // The pivot sits above the rump so the whole tail lifts at a run.
  f.cloth([-0.24, 0.78, 0], () => {
    const path: readonly V3[] = [[-0.3, 0.44, 0], [-0.43, 0.42, 0.01], [-0.52, 0.32, 0.03], [-0.57, 0.2, 0.05], [-0.66, 0.13, 0.06], [-0.76, 0.17, 0.05], [-0.8, 0.27, 0.03]];
    for (let i = 1; i < path.length; i++) f.bone(path[i - 1]!, path[i]!, 0.062, 0.062, i === path.length - 1 ? CREAM : i % 2 ? FUR : STRIPE, { seg: 8 });
  });
}

function head(f: Figure): ReturnType<typeof ellipsoid> {
  const skin = ellipsoid([0, 0, 0], [0.215, 0.2, 0.245]);
  f.ball(1, FUR, { scale: [0.215, 0.2, 0.245], seg: 15 });
  f.mirror((s) => {
    f.ball(1, CREAM, { at: [0.175, -0.075, 0.045 * s], scale: [0.07, 0.056, 0.064], seg: 8 });
    f.ball(1, FUR, { at: [0.06, -0.06, 0.15 * s], scale: [0.13, 0.12, 0.11], seg: 9 });
    // Ears, pink inside, one notched by a disagreement.
    f.group({ at: [-0.02, 0.165, 0.145 * s], rot: [0.32 * s, 0, 0.05] }, () => {
      f.cone(0.1, 0.19, FUR, { at: [0, 0.055, 0], scale: [0.55, 1, 1], rot: [0, 0, 0], seg: 9 });
      f.cone(0.065, 0.13, '#e8a08c', { at: [0.032, 0.045, 0], scale: [0.45, 1, 1], seg: 7 });
    });
    for (const [y, a] of [[-0.07, 0.12], [-0.095, -0.1]] as const) f.bone([0.19, y, 0.09 * s], [0.13, y + a * 0.5, 0.36 * s], 0.006, 0.003, '#fffaf0', { seg: 4 });
  });
  f.ball(0.026, NOSE, { at: [0.238, -0.045, 0], scale: [0.8, 0.75, 1.25], seg: 7 });
  f.ball(1, CREAM, { at: [0.13, -0.13, 0], scale: [0.085, 0.05, 0.07], seg: 8 });
  // Forehead bars.
  for (const [x, len] of [[-0.055, 0.07], [0, 0.1], [0.055, 0.07]] as const) f.band(skin, x - 0.014, x + 0.014, () => 0.2 - len * 0.5, () => 0.2 + len, STRIPE, { cols: 1, rows: 3, lift: 0.007 });
  f.mirror((s) => { for (const y of [0.03, -0.02]) f.band(skin, s * 0.33 - 0.05, s * 0.33 + 0.05, () => y - 0.01, () => y + 0.01, STRIPE, { cols: 2, rows: 1, lift: 0.006 }); });
  return skin;
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const towel = '#f4ead4'; const blue = '#3f6fa8'; const ink = '#2b2140';
  body(f);
  // A tea towel, knotted under the chin. Woven stripes, slightly singed ambitions.
  f.cloth([0.16, 0.92, 0], () => {
    f.drape({
      cols: 12, rows: 8, color: towel, lining: '#e2d6bd', trim: towel, inner: [0, -0.016, 0],
      weave: (i, j) => (i === 1 || i === 10 || j === 6 || i === 3 || i === 8 ? blue : towel),
      at: (c, t) => {
        const x = 0.24 - 0.78 * t; const half = 0.135 + 0.15 * Math.sin((t * Math.PI) / 2);
        const a = c * (1.35 - 0.35 * t);
        const spine = 0.6 - 0.02 * t - 0.17 * t * t + 0.05 * Math.sin(t * Math.PI);
        return [x + 0.03 * c * c * (1 - t), spine - (1 - Math.cos(a)) * 0.17 + 0.012 * Math.cos(c * 9) * t, Math.sin(a) * half * 1.05];
      },
    });
  });
  f.lathe([[0.115, -0.03], [0.142, -0.02], [0.142, 0.02], [0.115, 0.03]], blue, { at: [0.285, 0.52, 0], rot: [0, 0, -0.75], seg: 12 });
  f.ball(0.045, blue, { at: [0.385, 0.43, 0], seg: 7 });
  f.mirror((s) => f.leaf(0.12, 0.07, 0.03, towel, { at: [0.39, 0.43, 0], rot: [0, -0.9 * s, -0.7], rows: 3 }));
  f.head(() => {
    const skin = head(f);
    domino(f, skin, 0.035, 0.5, 0.12, ink, { peak: 0.03, dip: 0.025, lift: 0.014 });
    f.pair(skin, [0.095, 0.04], lens(0.105, 0.088, 0.02, 0.3), '#d9f27a', { lift: 0.024, glow: 0.95 });
    f.mirror((s) => f.decal(skin, [0.092 * s, 0.038], oval(0.022, 0.068, 7), ink, { lift: 0.034, fine: 0 }));
    mouth(f, skin, [0, -0.1], 0.05, 0.01, '#8a4a3c', { thick: 0.01, lift: 0.05 });
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  body(f);
  f.lathe([[0.11, -0.022], [0.137, -0.015], [0.137, 0.015], [0.11, 0.022]], '#7a4a44', { at: [0.285, 0.52, 0], rot: [0, 0, -0.75], seg: 12 });
  f.tube(0.045, 0.045, 0.016, '#c9a75c', { at: [0.4, 0.425, 0], rot: [0, 0, Math.PI / 2 - 0.35], seg: 10 });
  f.head(() => {
    const skin = head(f);
    f.pair(skin, [0.098, 0.03], oval(0.12, 0.112, 12), '#cfe07c', { lift: 0.01, fine: 0, glow: 0.45 });
    f.mirror((s) => {
      f.decal(skin, [0.095 * s, 0.028], oval(0.046, 0.092, 8), '#2a1c1c', { lift: 0.018, fine: 0 });
      f.decal(skin, [0.095 * s + 0.01, 0.052], oval(0.022, 0.022, 5), '#ffffff', { lift: 0.025, fine: 0, glow: 1 });
    });
    mouth(f, skin, [0, -0.1], 0.05, 0.01, '#8a4a3c', { thick: 0.01, lift: 0.05 });
  });
  return { geometry: f.build(), gait: GAIT };
}

export const cat = { masked, cover };
