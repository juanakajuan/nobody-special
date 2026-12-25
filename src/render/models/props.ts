import type { BufferGeometry } from 'three';
import { PROP_IDS, type PropId } from '../../sim/types';
import { Part } from '../kit';
import { facets, Toy } from '../stage/toy';
import { STILL, type UnitLook } from '../units';

/**
 * Scenery with collision. `w` runs along x, `d` along z, and the side worth looking at faces +z (the camera).
 * Vehicles point their nose along +x. Lanterns, windows and signs glow.
 */

const LANTERN = '#ff9338';
const WINDOW = '#ffcf6b';
const BULB = '#ffe2a0';
const IRON = '#3b3654';
const CREAM = '#f3e3c0';

// ---- Lantern Row ---------------------------------------------------------

function stall(k: Toy, cloth: string, trim: string, goods: readonly [string, string, string], fish: boolean): void {
  const wood = '#9a6242'; const dark = '#643f3a';
  k.slab(2.8, 0.82, 0.72, wood, { at: [0, 0.45, 0.42] });
  for (let i = 0; i < 5; i++) k.brick(0.05, 0.7, 0.02, dark, { at: [-1.12 + i * 0.56, 0.44, 0.79] });
  k.slab(2.96, 0.09, 0.86, '#c08a58', { at: [0, 0.9, 0.42], cut: 0.03 });
  k.brick(2.7, 0.7, 0.06, dark, { at: [0, 0.36, -0.7] });
  for (const x of [-1.4, 1.4]) {
    k.brick(0.09, 2.5, 0.09, dark, { at: [x, 1.25, -0.78] });
    k.brick(0.09, 2.08, 0.09, dark, { at: [x, 1.04, 0.72] });
  }
  k.awning(3.0, 1.78, 6, cloth, trim, { at: [0, 2.37, -0.02], tilt: 0.24, drop: 0.24 });
  if (fish) {
    for (const x of [-0.9, 0, 0.9]) {
      k.slab(0.8, 0.14, 0.62, '#dfeef0', { at: [x, 1.0, 0.44] });
      k.ball(0.1, goods[0], { at: [x - 0.16, 1.1, 0.36], scale: [2.1, 0.5, 0.8], seg: 6 });
      k.ball(0.1, goods[1], { at: [x + 0.12, 1.1, 0.56], scale: [2.1, 0.5, 0.8], seg: 6 });
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const x = -0.9 + i * 0.9;
      k.brick(0.8, 0.16, 0.62, dark, { at: [x, 1.0, 0.44], rot: [0.12, 0, 0] });
      for (let j = 0; j < 5; j++) k.gem(0.15, goods[i % 3]!, { at: [x - 0.24 + (j % 3) * 0.24, 1.14, 0.32 + (j > 2 ? 0.24 : 0) + (j % 2) * 0.04], rot: [j, i, 0] });
    }
  }
  for (const x of [-1.12, 1.12]) {
    k.lathe([[0.001, -0.2], [0.13, -0.17], [0.2, 0], [0.13, 0.17], [0.001, 0.2]], LANTERN, { at: [x, 1.66, 0.82], glow: 1, top: '#ffc45e', seg: 8 });
    k.brick(0.03, 0.2, 0.03, dark, { at: [x, 1.94, 0.82] });
  }
}

function paperLantern(k: Toy, x: number, y: number, z: number, r: number, color: string): void {
  k.lathe([[0.001, -0.95 * r], [0.6 * r, -0.85 * r], [r, -0.25 * r], [r, 0.25 * r], [0.6 * r, 0.85 * r], [0.001, 0.95 * r]], color, { at: [x, y, z], glow: 1, top: '#ffd070', seg: 10 });
  k.tube(0.5 * r, 0.5 * r, 0.16 * r, IRON, { at: [x, y + r * 0.95, z], seg: 8 });
  k.tube(0.5 * r, 0.5 * r, 0.16 * r, IRON, { at: [x, y - r * 0.95, z], seg: 8 });
}

const boatHull = (): { outer: BufferGeometry; inner: BufferGeometry } => {
  type P = readonly [number, number, number];
  const n = 9;
  const ring = (t: number, inset: number): readonly [P, P, P, P, P] => {
    const x = (-1.7 + t * 3.4) * (1 - inset * 0.12);
    const beam = 0.68 * Math.sqrt(Math.max(0, 1 - t ** 3.2)) * (0.76 + 0.24 * Math.min(1, t * 2.6)) - inset * 0.09;
    const b = Math.max(0.015, beam);
    const top = 0.56 + 0.32 * t ** 3 + 0.08 * (1 - t) ** 2;
    const keel = 0.02 + 0.3 * t ** 5 + inset * 0.12;
    return [[x, top, -b], [x, keel + 0.16, -b * 0.74], [x, keel, 0], [x, keel + 0.16, b * 0.74], [x, top, b]];
  };
  const skin = (inset: number): (readonly [P, P, P, P])[] => {
    const q: (readonly [P, P, P, P])[] = [];
    for (let i = 0; i < n; i++) {
      const a = ring(i / n, inset); const b = ring((i + 1) / n, inset);
      for (let j = 0; j < 4; j++) q.push([a[j]!, b[j]!, b[j + 1]!, a[j + 1]!]);
    }
    const s = ring(0, inset);
    q.push([s[0], s[1], s[3], s[4]], [s[1], s[2], s[2], s[3]]);
    return q;
  };
  const rim: (readonly [P, P, P, P])[] = [];
  for (let i = 0; i < n; i++) {
    const a = ring(i / n, 0); const b = ring((i + 1) / n, 0); const c = ring(i / n, 1); const d = ring((i + 1) / n, 1);
    rim.push([a[0], b[0], d[0], c[0]], [a[4], b[4], d[4], c[4]]);
  }
  return {
    outer: facets([...skin(0), ...rim], (m) => [m[0] * 0.8, 0.45, 0]),
    // The inside skin faces the middle of the boat.
    inner: facets(skin(1), (m) => [m[0] * 1.6, -1.5, m[2] * 5]),
  };
};

// ---- The Interchange -----------------------------------------------------

function wheels(k: Toy, xs: readonly number[], z: number, r: number): void {
  for (const x of xs) {
    for (const s of [-1, 1]) {
      k.tube(r, r, 0.24, '#26233a', { at: [x, r, z * s], rot: [Math.PI / 2, 0, 0], seg: 12 });
      k.tube(r * 0.52, r * 0.52, 0.26, '#a9adba', { at: [x, r, z * s], rot: [Math.PI / 2, 0, 0], seg: 8 });
    }
  }
}

function car(k: Toy, body: string, roof: string, extra: 'box' | 'taxi'): void {
  const glass = '#2c3a5c'; const trim = '#2c2943';
  k.plate([[-1.86, 0.32], [1.86, 0.32], [1.88, 0.66], [1.7, 0.8], [0.9, 0.86], [-1.72, 0.88], [-1.88, 0.74]], 1.64, body, { bevel: 0.06 });
  k.plate([[-1.42, 0.88], [0.86, 0.88], [0.34, 1.32], [-1.12, 1.32]], 1.42, glass);
  k.slab(1.42, 0.09, 1.4, roof, { at: [-0.39, 1.34, 0], cut: 0.04 });
  k.brick(0.09, 0.44, 1.44, body, { at: [-0.4, 1.08, 0] });
  k.brick(3.72, 0.14, 1.72, trim, { at: [0, 0.34, 0] });
  k.brick(0.5, 0.02, 0.05, trim, { at: [1.2, 0.86, 0.3] });
  wheels(k, [-1.14, 1.16], 0.78, 0.33);
  k.mirror((s) => {
    k.slab(0.08, 0.16, 0.36, '#fff2c4', { at: [1.88, 0.64, 0.56 * s], glow: 1, cut: 0.03 });
    k.slab(0.08, 0.14, 0.34, '#ff6a2c', { at: [-1.88, 0.68, 0.6 * s], glow: 1, cut: 0.03 });
    k.brick(0.12, 0.12, 0.16, body, { at: [0.62, 0.98, 0.9 * s] });
  });
  if (extra === 'box') {
    k.slab(1.1, 0.16, 0.6, trim, { at: [-0.4, 1.46, -0.26], cut: 0.05 });
    k.slab(0.62, 0.15, 0.46, '#c98a4e', { at: [-0.5, 1.46, 0.38], rot: [0, 0.2, 0] });
  } else {
    k.slab(0.26, 0.17, 0.72, '#ffd87a', { at: [-0.28, 1.46, 0], glow: 0.95 });
    k.brick(2.6, 0.12, 0.02, trim, { at: [-0.1, 0.62, 0.885] }).brick(2.6, 0.12, 0.02, trim, { at: [-0.1, 0.62, -0.885] });
  }
}

// ---- Meridian Towers and the Pier: shared bits ---------------------------

function bulbs(k: Toy, points: readonly (readonly [number, number, number])[], r: number, colors: readonly string[]): void {
  points.forEach((p, i) => k.gem(r, colors[i % colors.length]!, { at: p, glow: 1 }));
}
const around = (n: number, r: number, y: number, turn = 0): (readonly [number, number, number])[] =>
  Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r] as const; });
const FAIR = ['#ffd257', '#ff7d4a', '#74e0c4', '#fff0c8'] as const;

function plush(k: Toy, x: number, y: number, z: number, s: number, color: string, ears: 'bear' | 'rabbit'): void {
  k.ball(0.17 * s, color, { at: [x, y + 0.14 * s, z], scale: [1, 0.95, 0.85], seg: 7 });
  k.ball(0.14 * s, color, { at: [x, y + 0.38 * s, z + 0.02], seg: 7 });
  k.mirror((m) => (ears === 'bear' ? k.gem(0.06 * s, color, { at: [x + 0.11 * s * m, y + 0.5 * s, z] }) : k.brick(0.055 * s, 0.24 * s, 0.05 * s, color, { at: [x + 0.06 * s * m, y + 0.58 * s, z], rot: [0, 0, -0.18 * m] })));
}

const BUILD: Readonly<Record<PropId, (k: Toy) => void>> = {
  stall: (k) => stall(k, '#d2492f', CREAM, ['#f08a34', '#8fae4e', '#d9563f'], false),
  lamp: (k) => {
    k.lathe([[0.001, 0], [0.24, 0], [0.24, 0.12], [0.14, 0.2], [0.11, 0.62], [0.07, 0.7]], IRON, { seg: 8 });
    k.tube(0.05, 0.07, 3.2, IRON, { at: [0, 2.25, 0], seg: 7 });
    k.brick(1.5, 0.07, 0.07, IRON, { at: [0, 3.86, 0] });
    k.plate([[-0.3, 0], [0.3, 0], [0, 0.3]], 0.04, IRON, { at: [0, 3.88, 0] });
    k.gem(0.08, '#d9a441', { at: [0, 4.2, 0] });
    k.mirror((s) => {
      k.brick(0.03, 0.2, 0.03, IRON, { at: [0.62 * s, 3.76, 0] });
      paperLantern(k, 0.62 * s, 3.34, 0, 0.32, s < 0 ? '#ff7a30' : LANTERN);
      k.brick(0.05, 0.22, 0.05, '#c8412e', { at: [0.62 * s, 2.92, 0] });
    });
  },
  scooter: (k) => {
    const body = '#59a595'; const dark = '#2f2b45';
    for (const x of [-0.52, 0.56]) {
      k.tube(0.24, 0.24, 0.13, dark, { at: [x, 0.24, 0], rot: [Math.PI / 2, 0, 0], seg: 12 });
      k.tube(0.12, 0.12, 0.15, '#c9c6cf', { at: [x, 0.24, 0], rot: [Math.PI / 2, 0, 0], seg: 8 });
    }
    k.plate([[-0.78, 0.36], [-0.72, 0.62], [-0.1, 0.62], [0, 0.32], [0.34, 0.3], [0.34, 0.22], [-0.3, 0.22]], 0.3, body, { bevel: 0.05 });
    k.slab(0.62, 0.12, 0.3, '#7a4a3a', { at: [-0.36, 0.73, 0], cut: 0.05 });
    k.group({ at: [0.44, 0.56, 0], rot: [0, 0, 0.26] }, () => {
      k.slab(0.1, 0.72, 0.42, body, { cut: 0.05 });
      k.brick(0.07, 0.4, 0.07, dark, { at: [0, 0.42, 0] });
      k.slab(0.1, 0.09, 0.6, dark, { at: [0, 0.56, 0] });
      k.ball(0.11, '#fff0c0', { at: [0.1, 0.42, 0], glow: 1, seg: 8 });
    });
    k.slab(0.42, 0.36, 0.42, CREAM, { at: [-0.56, 0.98, 0], cut: 0.05 });
    k.brick(0.44, 0.08, 0.44, '#d2492f', { at: [-0.56, 0.98, 0] });
  },
  crates: (k) => {
    const crate = (x: number, y: number, z: number, w: number, d: number, turn: number, color: string): void => {
      k.group({ at: [x, y, z], rot: [0, turn, 0] }, () => {
        k.brick(w - 0.08, 0.56, d - 0.08, '#5f3d38');
        for (const h of [-0.2, 0, 0.2]) k.brick(w, 0.14, d, color, { at: [0, h, 0] });
        k.mirror((s) => k.brick(0.1, 0.62, d + 0.03, '#7d5140', { at: [(w / 2 - 0.05) * s, 0, 0] }));
      });
    };
    crate(-0.32, 0.31, 0, 0.7, 1.1, 0.03, '#b67a4c');
    crate(0.36, 0.31, 0.06, 0.62, 0.96, -0.08, '#a56d48');
    crate(-0.08, 0.93, -0.06, 0.82, 0.8, 0.22, '#c08655');
    for (let i = 0; i < 6; i++) k.gem(0.13, i % 3 === 0 ? '#e0a03c' : '#ef8534', { at: [-0.3 + (i % 3) * 0.22, 1.25 + (i % 2) * 0.03, -0.2 + Math.floor(i / 3) * 0.24], rot: [i, i * 2, 0] });
  },
  fountain: (k) => {
    const stone = '#a99a9d'; const pale = '#cbbab2';
    k.lathe([[0.001, 0], [1.78, 0], [1.8, 0.16], [1.66, 0.22], [1.66, 0.5], [1.8, 0.56], [1.8, 0.7], [1.5, 0.7], [1.5, 0.4]], stone, { seg: 12, top: pale });
    k.tube(1.5, 1.5, 0.04, '#2f8f95', { at: [0, 0.48, 0], glow: 0.35, seg: 12 });
    k.lathe([[0.32, 0.4], [0.2, 0.62], [0.2, 0.94], [0.72, 1.1], [0.76, 1.2], [0.6, 1.2], [0.001, 1.12]], pale, { seg: 10 });
    k.tube(0.6, 0.6, 0.03, '#46a9a6', { at: [0, 1.16, 0], glow: 0.45, seg: 10 });
    k.lathe([[0.001, 1.6], [0.06, 1.55], [0.1, 1.3], [0.26, 1.16]], '#bff0e6', { seg: 7, glow: 0.7 });
    for (const [x, , z] of around(5, 0.98, 0, 0.3)) k.rod([x * 0.74, 1.16, z * 0.74], [x * 1.04, 0.5, z * 1.04], 0.035, '#c6f1e8', { glow: 0.75 });
    for (const [x, y, z] of around(4, 1.26, 0.6, 0.95)) k.slab(0.2, 0.2, 0.2, LANTERN, { at: [x, y, z], glow: 1, top: '#ffd070' });
  },
  bench: (k) => {
    for (let i = 0; i < 3; i++) k.slab(1.78, 0.07, 0.14, '#b87b4f', { at: [0, 0.46, 0.22 - i * 0.17], cut: 0.02 });
    for (let i = 0; i < 2; i++) k.slab(1.78, 0.14, 0.06, '#c58a5a', { at: [0, 0.6 + i * 0.17, -0.23 - i * 0.03], rot: [-0.15, 0, 0], cut: 0.02 });
    k.mirror((s) => {
      k.brick(0.08, 0.46, 0.08, IRON, { at: [0.72 * s, 0.23, 0.22] });
      k.brick(0.08, 0.8, 0.08, IRON, { at: [0.72 * s, 0.4, -0.25] });
      k.brick(0.08, 0.07, 0.5, IRON, { at: [0.72 * s, 0.4, 0] });
    });
    k.slab(0.34, 0.02, 0.26, '#efe6d2', { at: [0.4, 0.51, 0.1], rot: [0, 0.4, 0], cut: 0.005 });
  },
  planter: (k) => {
    k.lathe([[0.001, 0], [0.62, 0], [0.76, 0.5], [0.8, 0.52], [0.8, 0.66], [0.66, 0.66], [0.66, 0.56], [0.001, 0.56]], '#b5644a', { seg: 8, rot: [0, Math.PI / 8, 0], scale: [1, 1, 1] });
    k.tube(0.66, 0.66, 0.03, '#4a3240', { at: [0, 0.58, 0], seg: 8, rot: [0, Math.PI / 8, 0] });
    k.rod([0, 0.5, 0], [0.08, 1.2, 0], 0.07, '#6d4640');
    k.gem(0.5, '#4f7d5a', { at: [-0.08, 1.24, 0.12], detail: 1, scale: [1.1, 0.8, 1] });
    k.gem(0.4, '#6b9a5c', { at: [0.26, 1.44, -0.12], detail: 1, scale: [1, 0.85, 1] });
    k.gem(0.26, '#e0876c', { at: [-0.34, 1.5, -0.08] });
    k.gem(0.18, '#f0a583', { at: [0.42, 1.24, 0.3] });
    bulbs(k, [[-0.4, 1.36, 0.42], [-0.05, 1.5, 0.45], [0.3, 1.62, 0.22], [0.5, 1.42, 0.08]], 0.06, [BULB]);
  },
  vending: (k) => {
    k.slab(1.08, 1.96, 0.8, '#2f8d8a', { at: [0, 1.0, -0.03], cut: 0.07 });
    k.slab(0.9, 0.08, 0.6, '#1f6a70', { at: [0, 1.98, -0.03] });
    k.pane(0.78, 1.0, '#fff0c4', { at: [-0.08, 1.3, 0.376], glow: 1 });
    const cans = ['#e2572f', '#2f8d8a', '#f0b13a', '#7a5a9c'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) k.brick(0.12, 0.2, 0.06, cans[(r + c) % 4]!, { at: [-0.36 + c * 0.185, 1.03 + r * 0.31, 0.4], glow: 0.55 });
    for (let r = 0; r < 3; r++) k.brick(0.78, 0.03, 0.09, '#24595f', { at: [-0.08, 0.9 + r * 0.31, 0.41] });
    k.brick(0.62, 0.2, 0.04, '#1c1a33', { at: [-0.08, 0.38, 0.39] });
    k.brick(0.1, 0.3, 0.04, '#1c1a33', { at: [0.42, 1.36, 0.39] });
    k.brick(0.06, 0.05, 0.05, '#8ff0b0', { at: [0.42, 1.42, 0.4], glow: 1 });
    k.brick(0.9, 0.14, 0.04, CREAM, { at: [0, 1.88, 0.38], glow: 0.9 });
  },

  car: (k) => car(k, '#6f9f97', '#86b5aa', 'box'),
  van: (k) => {
    const body = '#dcd2bb'; const stripe = '#c0603c'; const trim = '#2c2943';
    k.plate([[-2.26, 0.36], [2.24, 0.36], [2.26, 0.98], [1.98, 1.14], [1.5, 2.1], [1.32, 2.18], [-2.26, 2.18]], 1.84, body, { bevel: 0.05 });
    k.plate([[1.3, 1.2], [1.84, 1.2], [1.48, 1.98], [1.3, 1.98]], 1.96, '#2c3a5c');
    k.group({ at: [1.8, 1.6, 0], rot: [0, 0, 0.36] }, () => k.brick(0.04, 0.8, 1.6, '#2c3a5c'));
    k.brick(4.56, 0.16, 1.98, trim, { at: [0, 0.36, 0] });
    k.brick(3.5, 0.26, 1.965, stripe, { at: [-0.5, 1.0, 0] });
    for (let i = 0; i < 4; i++) k.slab(0.06, 0.05, 1.6, '#c4b99f', { at: [-1.9 + i * 0.75, 2.24, 0], cut: 0.02 });
    k.mirror((s) => k.brick(2.6, 0.05, 0.06, trim, { at: [-0.8, 2.29, 0.42 * s] }));
    for (let i = 0; i < 5; i++) k.brick(0.05, 0.05, 0.8, trim, { at: [-2 + i * 0.6, 2.29, 0] });
    wheels(k, [-1.42, 1.44], 0.88, 0.38);
    k.mirror((s) => {
      k.slab(0.08, 0.2, 0.36, '#fff2c4', { at: [2.27, 0.78, 0.66 * s], glow: 1 });
      k.slab(0.08, 0.3, 0.16, '#ff6a2c', { at: [-2.28, 0.9, 0.82 * s], glow: 1 });
      k.brick(0.03, 1.4, 0.03, trim, { at: [-2.31, 1.35, 0.03 * s] });
    });
  },
  bus: (k) => {
    const body = '#c9973c'; const low = '#8d4a3c'; const trim = '#2c2943';
    k.slab(9.4, 1.0, 2.44, low, { at: [0, 0.86, 0], cut: 0.12 });
    k.slab(9.4, 1.5, 2.36, body, { at: [0, 2.06, 0], cut: 0.18 });
    k.brick(9.1, 0.86, 2.4, trim, { at: [0, 1.92, 0] });
    k.mirror((s) => {
      for (let i = 0; i < 6; i++) k.pane(1.12, 0.66, WINDOW, { at: [-3.72 + i * 1.32, 1.93, 1.21 * s], rot: [0, s < 0 ? Math.PI : 0, 0], glow: i === 4 ? 0.25 : 1 });
      k.pane(0.9, 1.4, s > 0 ? '#ffe3a0' : '#2c3a5c', { at: [4.1, 1.5, 1.235 * s], rot: [0, s < 0 ? Math.PI : 0, 0], glow: s > 0 ? 0.9 : 0 });
      k.slab(0.08, 0.24, 0.44, '#fff2c4', { at: [4.72, 0.86, 0.82 * s], glow: 1 });
      k.slab(0.08, 0.34, 0.2, '#ff6a2c', { at: [-4.72, 1.0, 0.98 * s], glow: 1 });
    });
    k.brick(0.04, 0.9, 2.0, '#33466c', { at: [4.72, 1.8, 0] });
    k.brick(0.06, 0.28, 1.6, '#ffae3a', { at: [4.72, 2.46, 0], glow: 1 });
    k.brick(0.04, 0.7, 1.7, '#ffd98c', { at: [-4.72, 2.0, 0], glow: 0.8 });
    for (const x of [-2.9, 0.2, 3]) k.slab(1.2, 0.12, 1.1, '#dbab52', { at: [x, 2.83, 0], cut: 0.05 });
    k.brick(8.6, 0.03, 0.12, CREAM, { at: [0, 2.82, 0.86] }).brick(8.6, 0.03, 0.12, CREAM, { at: [0, 2.82, -0.86] });
    wheels(k, [-3.0, 3.1], 1.12, 0.46);
  },
  barrier_block: (k) => {
    k.group({ rot: [0, Math.PI / 2, 0] }, () => {
      for (let i = 0; i < 6; i++) k.plate([[-0.3, 0], [0.3, 0], [0.28, 0.16], [0.13, 0.34], [0.1, 0.8], [-0.1, 0.8], [-0.13, 0.34], [-0.28, 0.16]], 0.4, i % 2 === 0 ? '#e07a3a' : '#e8dcc4', { at: [0, 0, -1 + i * 0.4] });
    });
    k.mirror((s) => { k.brick(0.12, 0.05, 0.14, '#2c2943', { at: [0.96 * s, 0.82, 0] }); k.gem(0.09, '#ffb52e', { at: [0.96 * s, 0.88, 0], glow: 1 }); });
  },
  roadsign: (k) => {
    k.slab(0.4, 0.14, 0.4, '#8d8b99', { at: [0, 0.07, 0] });
    k.tube(0.06, 0.06, 3.3, '#aab0bd', { at: [0, 1.7, 0], seg: 7 });
    k.group({ at: [0, 2.72, 0.09] }, () => {
      k.slab(1.6, 1.16, 0.07, CREAM, { cut: 0.05 });
      k.slab(1.48, 1.04, 0.08, '#2a6f86', { at: [0, 0, 0.01], cut: 0.05 });
      k.brick(0.1, 0.72, 0.02, CREAM, { at: [-0.34, -0.06, 0.06], glow: 0.5 });
      k.plate([[-0.16, 0], [0.16, 0], [0, 0.2]], 0.02, CREAM, { at: [-0.34, 0.28, 0.06], glow: 0.5 });
      k.brick(0.38, 0.1, 0.02, CREAM, { at: [-0.12, -0.12, 0.06], glow: 0.5 });
      k.brick(0.5, 0.08, 0.02, CREAM, { at: [0.42, 0.24, 0.06], glow: 0.5 });
      k.brick(0.38, 0.08, 0.02, CREAM, { at: [0.36, 0.04, 0.06], glow: 0.5 });
    });
    k.tube(0.32, 0.32, 0.06, '#d9532c', { at: [0, 1.72, 0.08], rot: [Math.PI / 2, 0, 0], seg: 14 });
    k.tube(0.23, 0.23, 0.07, CREAM, { at: [0, 1.72, 0.085], rot: [Math.PI / 2, 0, 0], seg: 14 });
  },
  barrels: (k) => {
    const barrel = (x: number, z: number, c: string, tilt: number): void => {
      k.group({ at: [x, 0.5, z], rot: [0, x * 3, tilt] }, () => {
        k.lathe([[0.001, -0.5], [0.27, -0.5], [0.3, -0.42], [0.3, 0.42], [0.27, 0.5], [0.24, 0.5], [0.24, 0.46], [0.001, 0.46]], c, { seg: 10 });
        for (const y of [-0.18, 0.18]) k.tube(0.32, 0.32, 0.07, '#7e3a30', { at: [0, y, 0], seg: 10 });
        k.tube(0.05, 0.05, 0.06, '#2c2943', { at: [0.11, 0.49, 0], seg: 6 });
        k.group({ rot: [0, -x * 3, 0] }, () => k.brick(0.24, 0.24, 0.05, '#ffc03a', { at: [0, 0, 0.3], rot: [0, 0, Math.PI / 4], glow: 0.9 }));
      });
    };
    barrel(-0.32, 0.12, '#d0633a', 0); barrel(0.33, 0.16, '#c2552f', 0); barrel(0.02, -0.24, '#d8743f', 0);
  },
  tollbooth: (k) => {
    k.slab(2.1, 1.05, 1.5, '#3f7f88', { at: [0, 0.6, 0] });
    k.brick(2.16, 0.16, 1.56, '#2c2943', { at: [0, 0.08, 0] });
    k.brick(1.96, 0.98, 1.36, WINDOW, { at: [0, 1.6, 0], glow: 1 });
    for (const x of [-1, 0.2, 1]) for (const z of [-0.7, 0.7]) k.brick(0.1, 1.06, 0.1, '#2c2943', { at: [x, 1.62, z] });
    // The attendant, still on shift.
    k.brick(0.5, 0.5, 0.03, '#7a4a3a', { at: [-0.38, 1.36, 0.69] });
    k.gem(0.17, '#5a3634', { at: [-0.38, 1.76, 0.6], detail: 1 });
    k.slab(2.2, 0.16, 1.66, CREAM, { at: [0, 2.2, 0] });
    for (let i = 0; i < 6; i++) k.brick(0.2, 0.17, 1.68, '#d9743a', { at: [-0.9 + i * 0.36, 2.2, 0] });
    k.slab(1.2, 0.42, 0.14, '#2c2943', { at: [0, 2.56, 0.5] });
    k.plate([[-0.16, 0], [0, -0.14], [0.16, 0], [0.06, 0], [0.06, 0.14], [-0.06, 0.14], [-0.06, 0]], 0.03, '#ffb52e', { at: [-0.28, 2.57, 0.58], glow: 1 });
    k.tube(0.12, 0.12, 0.05, '#7ff0a6', { at: [0.28, 2.56, 0.58], rot: [Math.PI / 2, 0, 0], glow: 1, seg: 10 });
  },

  desk: (k) => {
    k.slab(2.0, 0.08, 0.96, '#c79a6a', { at: [0, 0.68, -0.02], cut: 0.03 });
    k.brick(0.5, 0.62, 0.82, '#8f949f', { at: [-0.68, 0.34, -0.02] });
    for (let i = 0; i < 3; i++) k.brick(0.42, 0.14, 0.02, '#b4b9c2', { at: [-0.68, 0.18 + i * 0.18, 0.4] });
    k.brick(0.07, 0.64, 0.8, '#8f949f', { at: [0.92, 0.32, -0.02] });
    k.slab(0.72, 0.4, 0.06, '#26304c', { at: [0.05, 0.94, -0.22], cut: 0.02 });
    k.pane(0.64, 0.32, '#a6f0dc', { at: [0.05, 0.94, -0.186], glow: 1 });
    for (let i = 0; i < 3; i++) k.pane(0.34 - i * 0.07, 0.035, '#2f7f86', { at: [-0.06 - i * 0.03, 1.02 - i * 0.075, -0.18], glow: 1 });
    k.brick(0.5, 0.03, 0.18, '#3a4766', { at: [0.05, 0.735, 0.12] });
    k.slab(0.26, 0.16, 0.34, '#f0ead8', { at: [-0.7, 0.8, 0.05], rot: [0, 0.15, 0], cut: 0.01 });
    k.slab(0.26, 0.06, 0.32, '#f6f1e2', { at: [-0.68, 0.91, 0.03], rot: [0, -0.2, 0], cut: 0.01 });
    k.tube(0.06, 0.05, 0.12, '#e2663a', { at: [0.66, 0.78, 0.2], seg: 8 });
    k.rod([0.78, 0.7, -0.3], [0.72, 1.02, -0.24], 0.018, '#2c2943');
    k.cone(0.13, 0.13, '#ffd98c', { at: [0.68, 1.02, -0.18], glow: 0.9, seg: 8 });
  },
  aircon: (k) => {
    k.slab(2.4, 1.2, 1.96, '#9fb0b0', { at: [0, 0.74, 0], cut: 0.06 });
    k.mirror((s) => k.brick(0.2, 0.16, 1.9, '#4b5468', { at: [0.9 * s, 0.08, 0] }));
    for (let i = 0; i < 5; i++) k.brick(1.9, 0.09, 0.05, '#66768a', { at: [0, 0.42 + i * 0.17, 0.99], rot: [0.5, 0, 0] });
    k.mirror((s) => {
      k.tube(0.52, 0.56, 0.18, '#7f9298', { at: [0.58 * s, 1.42, 0], seg: 16 });
      k.tube(0.46, 0.46, 0.02, '#2a3148', { at: [0.58 * s, 1.515, 0], seg: 14 });
      for (let i = 0; i < 4; i++) k.group({ at: [0.58 * s, 1.55, 0], rot: [0, (i * Math.PI) / 2, 0] }, () => k.brick(0.4, 0.02, 0.15, '#d3dcd8', { at: [0.22, 0, 0], rot: [0.4, 0, 0], part: Part.Spin, pivot: [0.58 * s, 0, 0] }));
      k.gem(0.08, '#e2a13c', { at: [0.58 * s, 1.57, 0] });
    });
    k.brick(0.3, 0.2, 0.02, '#f0c040', { at: [0.9, 1.18, 0.99], glow: 0.4 });
  },
  copier: (k) => {
    k.slab(1.1, 0.72, 0.8, '#d5d6cd', { at: [0, 0.42, 0], cut: 0.05 });
    k.brick(1.12, 0.1, 0.82, '#5a6a80', { at: [0, 0.06, 0] });
    for (let i = 0; i < 2; i++) k.brick(0.8, 0.2, 0.03, '#a9b1b4', { at: [-0.08, 0.26 + i * 0.25, 0.405] });
    k.slab(1.16, 0.14, 0.86, '#6d7d92', { at: [0, 0.86, 0] });
    k.brick(0.8, 0.03, 0.62, '#c6ffe4', { at: [-0.12, 0.945, -0.02], glow: 1 });
    k.group({ at: [-0.12, 0.96, -0.36], rot: [-0.42, 0, 0] }, () => k.slab(0.92, 0.09, 0.74, '#e6e6da', { at: [0, 0.05, 0.37] }));
    k.brick(0.18, 0.03, 0.4, '#26304c', { at: [0.44, 0.945, 0.08] });
    k.brick(0.1, 0.04, 0.1, '#ffb84a', { at: [0.44, 0.95, 0.18], glow: 1 });
    for (let i = 0; i < 3; i++) k.brick(0.34, 0.01, 0.26, '#fbf6e6', { at: [0.4 + i * 0.05, 0.05 + i * 0.012, 0.5 + i * 0.02 - 0.12], rot: [0, i * 0.5, 0] });
  },
  cooler: (k) => {
    k.slab(0.52, 0.94, 0.5, '#e3e5dc', { at: [0, 0.49, 0], cut: 0.05 });
    k.brick(0.36, 0.26, 0.02, '#5a6a80', { at: [0, 0.68, 0.255] });
    k.brick(0.06, 0.06, 0.06, '#3f8fd0', { at: [-0.08, 0.74, 0.27] }).brick(0.06, 0.06, 0.06, '#e2663a', { at: [0.08, 0.74, 0.27] });
    k.lathe([[0.001, 0.94], [0.1, 0.94], [0.1, 1.0], [0.23, 1.08], [0.23, 1.2], [0.21, 1.23], [0.23, 1.26], [0.23, 1.44], [0.18, 1.5], [0.001, 1.5]], '#5cb8dd', { seg: 10, glow: 0.45, top: '#a8e6f2' });
  },
  helipad_light: (k) => {
    k.lathe([[0.2, 0], [0.2, 0.08], [0.13, 0.12]], '#46506a', { seg: 10 });
    k.lathe([[0.13, 0.1], [0.12, 0.2], [0.001, 0.27]], '#a8ffc8', { seg: 8, glow: 1 });
  },
  skylight: (k) => {
    const frame = '#4f5f78';
    k.slab(4.36, 0.34, 2.56, '#8797a0', { at: [0, 0.17, 0], cut: 0.05 });
    k.mirror((s) => {
      const a = 0.38 * s;
      for (let i = 0; i < 4; i++) k.group({ at: [-1.53 + i * 1.02, 0.55, 0.58 * s], rot: [a, 0, 0] }, () => {
        k.brick(0.94, 0.03, 1.14, i === 2 && s > 0 ? '#ffe9b4' : i === 0 && s < 0 ? '#3d5470' : '#ffd488', { glow: i === 0 && s < 0 ? 0 : 0.95 });
      });
      for (let i = 0; i < 5; i++) k.group({ at: [-2.04 + i * 1.02, 0.57, 0.58 * s], rot: [a, 0, 0] }, () => k.brick(0.08, 0.08, 1.26, frame));
      k.brick(4.2, 0.1, 0.1, frame, { at: [0, 0.36, 1.18 * s] });
      // People and desks below, as shapes on the glass.
      k.group({ at: [0.4 * s, 0.56, 0.62 * s], rot: [a, 0, 0] }, () => k.brick(0.5, 0.045, 0.28, '#d18f4c', { glow: 0.9 }).brick(0.2, 0.05, 0.2, '#8a4e3c', { at: [0.1, 0, 0.26], glow: 0.7 }));
    });
    k.brick(4.24, 0.1, 0.14, frame, { at: [0, 0.76, 0] });
    k.mirror((s) => k.plate([[-1.18, 0], [1.18, 0], [0, 0.46]], 0.05, '#7f9aa6', { at: [2.08 * s, 0.33, 0], rot: [0, Math.PI / 2, 0] }));
  },
  antenna: (k) => {
    const mast = '#c8553a';
    k.slab(1.2, 0.2, 1.2, '#6d7a8c', { at: [0, 0.1, 0] });
    const corner = (i: number, y: number): readonly [number, number, number] => { const r = 0.42 * (1 - y / 6.2); const a = (i * Math.PI) / 2 + Math.PI / 4; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let i = 0; i < 4; i++) {
      k.rod(corner(i, 0.2), corner(i, 2.6), 0.035, mast);
      k.rod(corner(i, 2.6), corner(i, 4.7), 0.03, CREAM);
      for (let j = 0; j < 4; j++) k.rod(corner(i, 0.3 + j * 1.1), corner(i + 1, 1.4 + j * 1.1), 0.02, j < 2 ? mast : CREAM);
    }
    k.brick(0.05, 0.8, 0.05, '#6d7a8c', { at: [0, 5.05, 0] });
    k.gem(0.11, '#ff7a3c', { at: [0, 5.44, 0], glow: 1 });
    const dish = (x: number, y: number, z: number, r: number, turn: number): void => {
      k.lathe([[0.001, 0], [0.6, 0.12], [1, 0.4], [0.94, 0.42], [0.55, 0.17], [0.001, 0.06]], '#dfe2dc', { at: [x, y, z], rot: [1.15, 0, turn], scale: r, seg: 10 });
      k.gem(0.05, '#e2a13c', { at: [x - Math.sin(turn) * 0.3 * r * 1.6, y + 0.12, z + 0.3 * r * 1.6] });
    };
    dish(0.24, 2.7, 0.24, 0.5, -0.4); dish(-0.26, 3.6, 0.2, 0.34, 0.5);
  },

  ticketbooth: (k) => {
    const red = '#c8492f';
    k.lathe([[0.001, 0], [0.98, 0], [0.98, 0.14], [0.9, 0.16], [0.9, 1.02], [0.98, 1.06], [0.98, 1.14], [0.001, 1.14]], '#3f8a86', { seg: 8, rot: [0, Math.PI / 8, 0], scale: [1, 1, 0.92] });
    k.lathe([[0.8, 1.14], [0.8, 2.02]], WINDOW, { seg: 8, rot: [0, Math.PI / 8, 0], glow: 1, scale: [1, 1, 0.92] });
    for (const [x, , z] of around(8, 0.85, 0, Math.PI / 8)) k.brick(0.09, 0.92, 0.09, CREAM, { at: [x, 1.58, z * 0.92] });
    k.brick(0.44, 0.34, 0.04, '#2c2943', { at: [0, 1.4, 0.76] });
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + Math.PI / 8; const a1 = a0 + Math.PI / 4;
      const p = (a: number, r: number, y: number): readonly [number, number, number] => [Math.cos(a) * r, y, Math.sin(a) * r * 0.92];
      k.add(facets([[p(a0, 1.05, 2.0), p(a1, 1.05, 2.0), p(a1, 0.07, 2.72), p(a0, 0.07, 2.72)], [p(a0, 1.05, 2.0), p(a1, 1.05, 2.0), p(a1, 1.02, 1.82), p(a0, 1.02, 1.82)]], () => [0, 1.2, 0]), i % 2 === 0 ? red : CREAM);
    }
    k.rod([0, 2.6, 0], [0, 3.0, 0], 0.03, '#2c2943');
    k.plate([[0, 0], [0.36, 0.09], [0, 0.2]], 0.02, '#ffc83d', { at: [0.02, 2.8, 0] });
    bulbs(k, around(8, 1.06, 1.9, 0).map(([x, y, z]) => [x, y, z * 0.92] as const), 0.06, FAIR);
  },
  popcorn: (k) => {
    const red = '#cf4e31';
    k.slab(1.2, 0.56, 0.84, red, { at: [0, 0.7, 0] });
    k.brick(0.7, 0.3, 0.02, CREAM, { at: [0, 0.7, 0.43] });
    for (const x of [-0.4, 0.4]) k.mirror((s) => { k.tube(0.28, 0.28, 0.05, '#e6b04a', { at: [x, 0.28, 0.44 * s], rot: [Math.PI / 2, 0, 0], seg: 10 }); k.tube(0.2, 0.2, 0.06, '#54343c', { at: [x, 0.28, 0.44 * s], rot: [Math.PI / 2, 0, 0], seg: 10 }); });
    k.brick(1.06, 0.62, 0.7, '#ffd978', { at: [0, 1.3, 0], glow: 1 });
    for (let i = 0; i < 9; i++) k.gem(0.14, i % 2 ? '#fff4d2' : '#ffe39a', { at: [-0.4 + (i % 5) * 0.2, 1.1 + (i % 2) * 0.07 + (i > 4 ? 0.1 : 0), 0.3], glow: 0.9, rot: [i, 0, i] });
    for (const x of [-0.55, 0.55]) k.mirror((s) => k.brick(0.06, 0.7, 0.06, '#e6b04a', { at: [x, 1.32, 0.37 * s] }));
    k.awning(1.4, 0.5, 6, red, CREAM, { at: [0, 1.82, 0.25], tilt: 0.42, drop: 0.12 });
    k.group({ rot: [0, Math.PI, 0] }, () => k.awning(1.4, 0.5, 6, CREAM, red, { at: [0, 1.82, 0.25], tilt: 0.42, drop: 0.12 }));
    k.gem(0.1, BULB, { at: [0, 1.96, 0], glow: 1 });
    k.rod([-0.6, 0.86, 0.3], [-0.72, 0.9, 0.3], 0.03, '#54343c');
  },
  striker: (k) => {
    k.slab(1.16, 0.2, 1.16, '#8d4a3c', { at: [0, 0.1, 0] });
    k.tube(0.26, 0.3, 0.16, '#ffc83d', { at: [0, 0.28, 0.32], seg: 12, glow: 0.35 });
    k.slab(0.66, 4.0, 0.16, CREAM, { at: [0, 2.2, -0.3] });
    k.brick(0.12, 3.8, 0.04, '#2c2943', { at: [0, 2.2, -0.2] });
    const steps = ['#74e0c4', '#74e0c4', '#ffd257', '#ffd257', '#ff9a4a', '#ff7d4a'];
    steps.forEach((c, i) => k.mirror((s) => k.brick(0.2, 0.3, 0.05, c, { at: [0.21 * s, 0.75 + i * 0.56, -0.2], glow: i < 4 ? 1 : 0.35 })));
    k.slab(0.16, 0.12, 0.12, '#e2572f', { at: [0, 2.7, -0.16], glow: 0.6 });
    k.tube(0.42, 0.42, 0.14, '#c8492f', { at: [0, 4.46, -0.28], rot: [Math.PI / 2, 0, 0], seg: 14 });
    k.lathe([[0.001, 0.2], [0.14, 0.16], [0.2, 0], [0.26, -0.04]], '#ffc83d', { at: [0, 4.46, -0.14], rot: [Math.PI / 2, 0, 0], glow: 0.7, seg: 10 });
    bulbs(k, around(8, 0.42, 0).map(([x, , z]) => [x, 4.46 + z, -0.18] as const), 0.05, [BULB]);
    k.rod([0.34, 0.2, 0.4], [0.5, 1.0, 0.1], 0.035, '#9a6242');
    k.tube(0.13, 0.13, 0.32, '#5a3a44', { at: [0.5, 1.02, 0.1], rot: [0, 0, Math.PI / 2], seg: 8 });
  },
  rowboat: (k) => {
    const { outer, inner } = boatHull();
    k.add(outer, '#2f8a88', { top: '#e9ddc0' });
    k.add(inner, '#9a6242');
    for (const [x, w] of [[-1.1, 1.06], [-0.2, 1.16], [0.66, 1.0]] as const) k.slab(0.26, 0.06, w, '#c79a6a', { at: [x, 0.46, 0], cut: 0.02 });
    k.rod([-1.0, 0.56, 0.2], [1.1, 0.6, 0.34], 0.03, '#d8b483');
    k.slab(0.5, 0.03, 0.18, '#d8b483', { at: [1.2, 0.62, 0.34], cut: 0.01 });
    k.tube(0.14, 0.14, 0.24, '#c8492f', { at: [-1.38, 0.7, 0], seg: 8 });
    k.tube(0.1, 0.1, 0.18, '#ffd070', { at: [-1.38, 0.72, 0], seg: 8, glow: 1, scale: [1.3, 1, 1.3] });
  },
  stringpole: (k) => {
    k.lathe([[0.001, 0], [0.26, 0], [0.26, 0.1], [0.1, 0.24]], '#3b3654', { seg: 8 });
    for (let i = 0; i < 7; i++) k.tube(0.07, 0.07, 0.6, i % 2 ? '#c8492f' : CREAM, { at: [0, 0.4 + i * 0.6, 0], seg: 7 });
    k.gem(0.12, '#ffc83d', { at: [0, 4.5, 0], glow: 0.6 });
    for (let a = 0; a < 4; a++) {
      const t = (a * Math.PI) / 2 + 0.6; const c = Math.cos(t); const s = Math.sin(t);
      const p = (u: number): readonly [number, number, number] => [c * 1.05 * u, 4.36 - 0.95 * u + 0.45 * (u * u - u) * 2 * -1 * -1, s * 1.05 * u];
      for (let j = 0; j < 3; j++) k.rod(p(j / 3), p((j + 1) / 3), 0.012, '#3b3654');
      for (let j = 1; j <= 4; j++) k.gem(0.075, FAIR[(j + a) % 4]!, { at: p(j / 4), glow: 1 });
    }
  },
  teacupride: (k) => {
    k.lathe([[0.001, 0], [2.4, 0], [2.48, 0.08], [2.48, 0.3], [2.36, 0.36], [2.0, 0.36]], '#3f8a86', { seg: 18 });
    k.tube(2.1, 2.1, 0.02, '#e8d4a6', { at: [0, 0.37, 0], seg: 18 });
    k.tube(1.86, 1.86, 0.02, '#cf6a45', { at: [0, 0.38, 0], seg: 18 });
    bulbs(k, around(12, 2.44, 0.38), 0.07, FAIR);
    const cups = ['#f0b13a', '#e9ddc0', '#74b8a4', '#e07b52'];
    around(4, 1.32, 0.42, 0.78).forEach(([x, y, z], i) => {
      const pivot = [x, 0, z] as const;
      k.lathe([[0.62, 0.04], [0.66, 0.1], [0.36, 0.1]], CREAM, { at: [x, y, z], seg: 9, part: Part.Spin, pivot });
      k.lathe([[0.3, 0.08], [0.5, 0.28], [0.58, 0.72], [0.51, 0.72], [0.44, 0.34], [0.001, 0.26]], cups[i]!, { at: [x, y, z], seg: 9, part: Part.Spin, pivot });
      k.brick(0.1, 0.34, 0.09, cups[i]!, { at: [x + 0.68, y + 0.44, z], part: Part.Spin, pivot });
      k.brick(0.18, 0.09, 0.09, cups[i]!, { at: [x + 0.6, y + 0.6, z], part: Part.Spin, pivot });
    });
    k.lathe([[0.38, 0], [0.5, 0.6], [0.44, 0.86], [0.16, 1.02], [0.001, 1.26]], CREAM, { at: [0, 0.4, 0], seg: 9, top: '#e07b52' });
    k.gem(0.13, BULB, { at: [0, 1.72, 0], glow: 1 });
  },
  prizewall: (k) => {
    const frame = '#3f8a86';
    k.slab(3.3, 2.5, 0.12, '#7c3f4e', { at: [0, 1.28, -0.62] });
    k.mirror((s) => k.slab(0.12, 2.5, 1.2, frame, { at: [1.6 * s, 1.26, -0.06] }));
    k.slab(3.36, 0.86, 0.2, '#c8492f', { at: [0, 0.44, 0.56] });
    for (let i = 0; i < 4; i++) k.brick(0.42, 0.8, 0.02, CREAM, { at: [-1.26 + i * 0.84, 0.44, 0.67] });
    k.slab(3.4, 0.08, 0.36, '#e6b04a', { at: [0, 0.9, 0.52], cut: 0.02 });
    k.brick(3.1, 0.06, 0.4, '#9a6242', { at: [0, 1.0, -0.38] });
    const toys = ['#f0b13a', '#74b8a4', '#e07b52', '#e9ddc0', '#8f7ab8'];
    for (let i = 0; i < 4; i++) plush(k, -1.14 + i * 0.76, 1.03, -0.36, 1.15, toys[i]!, i % 2 ? 'rabbit' : 'bear');
    k.pane(3.0, 0.5, '#ffdf9a', { at: [0, 1.9, -0.55], glow: 0.9 });
    k.awning(3.4, 0.66, 6, '#e9ddc0', '#3f8a86', { at: [0, 2.6, -0.36], tilt: 0.24, drop: 0.2 });
    bulbs(k, Array.from({ length: 8 }, (_, i) => [-1.54 + i * 0.44, 2.28, 0.02] as const), 0.055, FAIR);
  },
};

/** Looks for all scenery, plus `car:b` and `stall:b`, second versions so that a street does not repeat itself. */
export function propLooks(): Record<string, UnitLook> {
  const out: Record<string, UnitLook> = {};
  const make = (f: (k: Toy) => void): UnitLook => { const k = new Toy(); f(k); return { geometry: k.build(), gait: STILL }; };
  for (const id of PROP_IDS) out[id] = make(BUILD[id]);
  out['car:b'] = make((k) => car(k, '#d8b35a', '#e6c878', 'taxi'));
  out['stall:b'] = make((k) => stall(k, '#24807f', CREAM, ['#d98a86', '#9fb6c4', '#d98a86'], true));
  return out;
}
