import { along, mod, type District } from './district';
import { sign } from './scenery';
import type { Toy } from './toy';

const TILE = 48;
const STEEL = '#a9b6bc';
const DARK = '#2f3a4c';
const CONCRETE = '#9aa3a6';
/** Distance of the lower roads from the middle. life.ts drives cars along them. */
const FLY = 40;

/** Guard rail on one side: a low kerb, posts, two steel beams and reflectors. */
function rail(k: Toy, s: -1 | 1): void {
  const x = 20.45 * s;
  k.brick(0.62, 0.3, TILE, CONCRETE, { at: [x, 0.15, 0] });
  k.brick(0.2, 1.1, TILE, '#6f7b84', { at: [x + 0.42 * s, -0.4, 0] });
  for (const y of [0.62, 0.96]) {
    k.brick(0.09, 0.2, TILE, STEEL, { at: [x, y, 0] });
    k.brick(0.05, 0.07, TILE, '#d5dcda', { at: [x - 0.05 * s, y + 0.04, 0] });
  }
  for (let i = 0; i < 16; i++) {
    const z = -22.5 + i * 3;
    k.brick(0.14, 0.95, 0.14, DARK, { at: [x + 0.1 * s, 0.6, z] });
    k.brick(0.06, 0.13, 0.13, '#ffb03e', { at: [x - 0.1 * s, 0.8, z], glow: 1 });
  }
}

function column(k: Toy, s: -1 | 1, z: number): void {
  const x = 21.3 * s;
  k.slab(0.6, 1.4, 0.6, CONCRETE, { at: [x, 0.1, z] });
  k.tube(0.09, 0.15, 7.6, '#7f8c96', { at: [x, 4.4, z], seg: 7 });
  k.rod([x, 8.15, z], [x - 1.5 * s, 8.6, z], 0.06, '#7f8c96');
  k.slab(1.1, 0.16, 0.42, '#6b7884', { at: [x - 1.7 * s, 8.64, z] });
  k.brick(0.86, 0.06, 0.32, '#ffcf82', { at: [x - 1.7 * s, 8.53, z], glow: 1 });
}

/** A board on two legs that stand on the road below. */
function board(k: Toy, x: number, z: number, y: number, w: number, h: number, color: string, f: (cx: number, cy: number, cz: number) => void): void {
  k.mirror((s) => k.brick(0.24, 16, 0.24, '#76838d', { at: [x + (w / 2 - 0.7) * s, y - 8, z - 0.3] }));
  k.slab(w + 0.24, h + 0.24, 0.2, '#e8e6da', { at: [x, y, z - 0.08], cut: 0.08 });
  k.slab(w, h, 0.2, color, { at: [x, y, z], cut: 0.06 });
  f(x, y, z + 0.11);
}

function flyover(k: Toy, s: -1 | 1): void {
  const x = FLY * s;
  k.brick(9.4, 0.8, TILE, '#66727e', { at: [x, -14.1, 0] });
  k.brick(8.4, 0.04, TILE, '#4d5a68', { at: [x, -13.68, 0] });
  for (const e of [-4.55, 4.55]) k.brick(0.34, 0.8, TILE, '#99a3a6', { at: [x + e, -13.4, 0] });
  k.brick(0.24, 0.03, TILE, '#d9a94e', { at: [x, -13.64, 0] });
  for (let i = 0; i < 12; i++) for (const e of [-2.1, 2.1]) k.brick(0.14, 0.03, 1.8, '#d9dcd4', { at: [x + e, -13.64, -22 + i * 4] });
  for (const z of [-12, 12]) {
    k.slab(3.4, 26, 1.8, '#66727e', { at: [x, -27.5, z], cut: 0.3 });
    k.brick(0.12, 4, 0.12, '#7f8c96', { at: [x + 4.6 * s, -11.6, z + 6] });
    k.brick(1.2, 0.12, 0.34, '#ffc070', { at: [x + 4.1 * s, -9.6, z + 6], glow: 1 });
  }
}

export const interchange: District = {
  scenery: { tile: { axis: 'z', size: TILE }, sink: [-12, -40] },
  build(k) {
    k.mirror((s) => { rail(k, s); flyover(k, s); });
    column(k, -1, -12);
    column(k, 1, 12);

    board(k, 26.4, -8, 2.9, 7.6, 3.4, '#1f6b77', (x, y, z) => {
      sign(k, 'CITY CENTRE', 5.6, [x + 0.5, y + 0.85, z], '#1f6b77', { glow: 0.55 });
      sign(k, 'EXIT CLOSED', 4.6, [x + 0.7, y - 0.55, z + 0.03], '#f0c03e', { glow: 0.8, ink: 'dark' });
      k.brick(0.3, 1.9, 0.03, '#f4efdc', { at: [x - 3.0, y - 0.25, z], glow: 0.6 });
      k.plate([[-0.45, 0], [0.45, 0], [0, 0.55]], 0.03, '#f4efdc', { at: [x - 3.0, y + 0.65, z], glow: 0.6 });
    });
    // The matrix sign, as helpful as ever.
    board(k, -25.6, 4, 2.4, 6.2, 2.0, '#1b2330', (x, y, z) => {
      sign(k, 'QUEUES LIKELY', 5.8, [x, y, z], '#1b2330', { glow: 0.6 });
      for (const ex of [-2.8, 2.8]) for (const ey of [-0.72, 0.72]) k.gem(0.14, '#ffab2e', { at: [x + ex, y + ey, z + 0.04], glow: 1 });
    });
    // Billboard: a pie, rising like the sun.
    board(k, 27.2, 15, 2.2, 8.4, 3.8, '#e58a3c', (x, y, z) => {
      k.pane(8.0, 3.4, '#f2a84a', { at: [x, y, z + 0.01], glow: 0.9 });
      for (let i = 0; i < 7; i++) k.plate([[-0.22, 0], [0.22, 0], [0.42, 2.4], [-0.42, 2.4]], 0.01, '#f8c766', { at: [x + 1.6, y - 1.6, z + 0.02], rot: [0, 0, -1.15 + i * 0.383], glow: 0.9 });
      k.plate(Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI) * 1.5, Math.sin((i / 12) * Math.PI) * 0.8] as const), 0.03, '#b8642e', { at: [x + 1.6, y - 1.0, z + 0.04], glow: 0.85 });
      k.brick(3.4, 0.62, 0.05, '#8a4326', { at: [x + 1.6, y - 1.3, z + 0.04], glow: 0.85 });
      sign(k, 'HOT PIES', 4.4, [x - 1.7, y + 0.8, z + 0.08], '#f2a84a', { glow: 0.9, ink: 'dark' });
    });
    board(k, -26.6, -17, 1.8, 7.4, 3.4, '#24555c', (x, y, z) => {
      k.pane(7.0, 3.0, '#2f7f80', { at: [x, y, z + 0.01], glow: 0.85 });
      sign(k, "HAROLD'S PIER", 6.4, [x, y + 0.7, z + 0.03], '#2f7f80', { glow: 0.9 });
      for (let i = 0; i < 5; i++) k.brick(1.4, 0.7, 0.02, i % 2 ? '#f3e3c0' : '#d9583a', { at: [x - 2.8 + i * 1.4, y - 0.8, z + 0.03], glow: 0.85 });
    });
    // A slip road crossing underneath.
    k.brick(44, 0.7, 7, '#5d6975', { at: [43.5, -8.6, 22] });
    k.brick(44, 0.6, 0.3, '#99a3a6', { at: [43.5, -8.1, 18.6] });
    k.brick(44, 0.6, 0.3, '#99a3a6', { at: [43.5, -8.1, 25.4] });
    for (let i = 0; i < 10; i++) k.brick(2, 0.03, 0.14, '#d9dcd4', { at: [24 + i * 4.3, -8.23, 22] });
  },
  city: { base: -42, block: 19, low: -34, high: -15.5, keep: [20, Infinity], south: 0 },
  life: { paper: 14, moths: 10, traffic: 46 },
  lights(x, z, add) {
    along(z, 24, (at, i) => add(mod(i, 2) === 0 ? 16.5 : -16.5, at, 11, 1.05, '#ff9c40', mod(i, 5) === 2 ? 'fault' : 'steady'), 12);
    // The central reservation is lit from above by something out of the picture.
    along(z, 24, (at) => add(0, at, 8.5, 0.85, '#ffa347'), 5);
    if (Math.abs(x) > 4) along(z, 6, (at) => add(20 * Math.sign(x), at, 1.8, 0.28, '#ffb03e'), 0);
  },
};
