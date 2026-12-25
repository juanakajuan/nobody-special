import { along, mod, type District } from './district';
import { Act, sign } from './scenery';
import { facets, type Toy } from './toy';

const TILE = 96;
const EDGE = 23.35;
const CREAM = '#f0e0bd';
const RED = '#cf4f34';
const TEAL = '#2f8a86';
const GOLD = '#ffc94e';
const WOOD = '#8a5e4a';
const PILE = '#5b4048';
const BULBS = ['#ffd257', '#ff7d4a', '#74e0c4', '#fff0c8'] as const;
const WHEEL = 4.4;
const HUB = [-27, 0.75, -27.4] as const;

function railing(k: Toy, s: -1 | 1): void {
  const z = EDGE * s;
  k.brick(TILE, 0.09, 0.14, CREAM, { at: [0, 1.06, z] });
  k.brick(TILE, 0.06, 0.06, CREAM, { at: [0, 0.6, z] });
  k.brick(TILE, 0.06, 0.06, CREAM, { at: [0, 0.3, z] });
  for (let i = 0; i < 40; i++) {
    const x = -46.8 + i * 2.4;
    k.brick(0.13, 1.1, 0.13, CREAM, { at: [x, 0.55, z] });
    k.gem(0.085, BULBS[i % 4], { at: [x, 1.2, z], glow: 1, part: Act.Chase, pivot: [i / 4, 0, 0] });
  }
  // Under the deck.
  k.brick(TILE, 0.55, 0.36, WOOD, { at: [0, -0.3, z + 0.1 * s] });
  k.brick(TILE, 0.3, 0.3, PILE, { at: [0, -1.5, z] });
  for (let i = 0; i < 20; i++) {
    const x = -45.6 + i * 4.8;
    k.tube(0.24, 0.28, 5.6, PILE, { at: [x, -2.9, z], seg: 7 });
    if (s > 0) k.rod([x, -0.8, z + 0.1], [x + 4.8, -3.6, z + 0.1], 0.07, PILE);
  }
}

/** Tall poles behind the north rail with bulbs slung between them. */
function festoon(k: Toy): void {
  const z = -EDGE - 0.3;
  for (let i = 0; i < 8; i++) {
    const x = -42 + i * 12;
    k.tube(0.07, 0.1, 4.6, '#3b3654', { at: [x, 2.1, z], seg: 6 });
    k.gem(0.16, GOLD, { at: [x, 4.5, z], glow: 1 });
    const p = (u: number): readonly [number, number, number] => [x + 12 * u, 4.3 - 4 * 1.25 * u * (1 - u), z];
    for (let j = 0; j < 8; j++) {
      k.rod(p(j / 8), p((j + 1) / 8), 0.015, '#3b3654');
      if (j > 0) k.gem(0.11, BULBS[(i + j) % 4], { at: [p(j / 8)[0], p(j / 8)[1] - 0.1, z], glow: 1 });
    }
  }
}

function platform(k: Toy, x: number, z: number, w: number, d: number): void {
  k.brick(w, 0.4, d, '#9a6b50', { at: [x, -4.0, z] });
  for (let i = 0; i < Math.floor(w / 1.2); i++) k.brick(0.06, 0.42, d, PILE, { at: [x - w / 2 + 0.6 + i * 1.2, -3.99, z] });
  k.brick(w, 0.5, 0.2, CREAM, { at: [x, -3.7, z + d / 2] });
  for (let i = 0; i <= Math.floor(w / 1.5); i++) k.gem(0.1, BULBS[i % 4], { at: [x - w / 2 + 0.2 + i * 1.5, -3.36, z + d / 2], glow: 1, part: Act.Chase, pivot: [i / 4, 0, 0] });
  for (let i = 0; i < 4; i++) k.brick(0.4, 3, 0.4, PILE, { at: [x - w / 2 + 0.5 + (i * (w - 1)) / 3, -5.4, z + d / 2 - 0.3] });
}

function bigWheel(k: Toy): void {
  const [hx, hy, hz] = HUB;
  platform(k, hx, hz, 11, 4);
  const on = { part: Act.Wheel, pivot: HUB } as const;
  for (const dz of [-0.55, 0.55]) {
    k.ring(WHEEL, 0.11, CREAM, { at: [hx, hy, hz + dz], ...on });
    k.ring(WHEEL * 0.62, 0.06, RED, { at: [hx, hy, hz + dz], ...on });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      k.brick(0.1, WHEEL, 0.07, i % 2 ? RED : CREAM, { at: [hx + Math.cos(a) * WHEEL * 0.5, hy + Math.sin(a) * WHEEL * 0.5, hz + dz], rot: [0, 0, a - Math.PI / 2], ...on });
    }
  }
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    k.gem(0.13, BULBS[i % 4], { at: [hx + Math.cos(a) * WHEEL, hy + Math.sin(a) * WHEEL, hz + 0.72], glow: 1, ...on });
    if (i % 2 === 0) k.gem(0.1, '#fff0c8', { at: [hx + Math.cos(a) * WHEEL * 0.62, hy + Math.sin(a) * WHEEL * 0.62, hz + 0.68], glow: 1, ...on });
  }
  k.tube(0.8, 0.8, 1.5, GOLD, { at: [hx, hy, hz], rot: [Math.PI / 2, 0, 0], seg: 12, glow: 0.7 });
  const cabins = [RED, GOLD, TEAL, CREAM, '#e07b52'] as const;
  for (let i = 0; i < 10; i++) {
    const o = { part: Act.Gondola, pivot: [hx, hy, (i / 10) * Math.PI * 2] } as const;
    k.slab(1.05, 0.56, 1.0, cabins[i % 5], { at: [hx, hy - 0.85, hz], cut: 0.12, ...o });
    k.slab(1.3, 0.12, 1.15, CREAM, { at: [hx, hy + 0.02, hz], cut: 0.04, ...o });
    k.brick(0.9, 0.4, 0.8, '#ffd98c', { at: [hx, hy - 0.36, hz], glow: 1, ...o });
  }
  for (const dz of [-1.3, 1.3]) k.mirror((s) => k.rod([hx, hy, hz + dz], [hx + 3.2 * s, -4, hz + dz * 1.3], 0.13, TEAL));
}

function helterSkelter(k: Toy): void {
  const x = -9; const z = -27.2;
  platform(k, x, z, 7, 6);
  const at = (y: number): number => 1.75 - (y + 4) * 0.095;
  for (let i = 0; i < 7; i++) { const y = -3.8 + i * 0.85; k.tube(at(y + 0.85), at(y), 0.85, i % 2 ? CREAM : RED, { at: [x, y + 0.42, z], seg: 14 }); }
  k.lathe([[1.3, 0], [1.4, 0.1], [0.05, 1.7], [0.001, 1.7]], TEAL, { at: [x, 3.4, z], seg: 12 });
  k.tube(0.95, 0.95, 0.9, '#ffd98c', { at: [x, 2.7, z], seg: 10, glow: 1 });
  for (let i = 0; i < 5; i++) k.brick(0.14, 0.92, 0.14, RED, { at: [x + Math.cos(i * 1.26 + 0.6) * 0.98, 2.7, z + Math.sin(i * 1.26 + 0.6) * 0.98] });
  k.gem(0.2, GOLD, { at: [x, 5.2, z], glow: 1 });
  for (let i = 0; i < 40; i++) {
    const a = i * 0.36 + 0.5; const y = 2.1 - i * 0.145; const r = at(y) + 0.42;
    k.brick(0.72, 0.08, r * 0.42, GOLD, { at: [x + Math.cos(a) * r, y, z + Math.sin(a) * r], rot: [0, -a, 0.12] });
    if (i % 2 === 0) k.gem(0.07, '#fff0c8', { at: [x + Math.cos(a) * (r + 0.38), y + 0.16, z + Math.sin(a) * (r + 0.38)], glow: 1, part: Act.Chase, pivot: [i / 12, 0, 0] });
  }
}

function carousel(k: Toy): void {
  const x = 9; const z = -28.4; const n = 14;
  platform(k, x, z, 12, 7);
  const spin = { part: Act.Turn, pivot: [x, 0, z] } as const;
  k.tube(4.1, 4.3, 0.4, TEAL, { at: [x, -3.4, z], seg: 20 });
  k.tube(0.8, 0.9, 3.6, '#ffd98c', { at: [x, -1.5, z], seg: 10, glow: 0.9 });
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2; const da = (Math.PI * 2) / n;
    k.group({ at: [x, 0.2, z], rot: [0, -a0, 0] }, () => {
      // One striped wedge of canopy and its hanging edge.
      const c = i % 2 ? CREAM : RED;
      const p = (a: number, r: number, y: number): readonly [number, number, number] => [Math.cos(a) * r, y, Math.sin(a) * r];
      const h = da / 2;
      k.add(facets([[p(-h, 0.05, 1.8), p(h, 0.05, 1.8), p(h, 4.5, 0), p(-h, 4.5, 0)], [p(-h, 4.5, 0), p(h, 4.5, 0), p(h, 4.45, -0.45), p(-h, 4.45, -0.45)]], () => [0, -1, 0]), c, { ...spin });
      k.gem(0.12, BULBS[i % 4], { at: [4.6, -0.2, 0], glow: 1, ...spin });
    });
  }
  k.gem(0.3, GOLD, { at: [x, 2.2, z], glow: 1, detail: 1 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2; const hx = x + Math.cos(a) * 3.3; const hz = z + Math.sin(a) * 3.3;
    k.brick(0.08, 3.2, 0.08, GOLD, { at: [hx, -1.6, hz], ...spin });
    k.group({ at: [hx, -2.1 + (i % 2) * 0.5, hz], rot: [0, -a + Math.PI / 2, 0] }, () => {
      const c = i % 2 ? CREAM : '#e07b52';
      k.slab(1.1, 0.5, 0.36, c, { ...spin }).slab(0.3, 0.7, 0.26, c, { at: [0.55, 0.42, 0], rot: [0, 0, -0.4], ...spin }).slab(0.42, 0.24, 0.24, c, { at: [0.78, 0.72, 0], ...spin });
      k.brick(0.4, 0.12, 0.42, RED, { at: [0, 0.28, 0], ...spin });
    });
  }
}

function coaster(k: Toy): void {
  const z = -29.5; const n = 26; const from = 20; const to = 46;
  const y = (u: number): number => -1.6 + 2.9 * Math.sin(u * Math.PI * 3 + 0.4) * (0.65 + 0.35 * u);
  for (let i = 0; i < n; i++) {
    const u = i / n; const v = (i + 1) / n;
    const x0 = from + (to - from) * u; const x1 = from + (to - from) * v;
    for (const dz of [-0.5, 0.5]) k.rod([x0, y(u), z + dz], [x1, y(v), z + dz], 0.07, RED);
    k.brick(0.12, 0.08, 1.3, CREAM, { at: [x0, y(u), z] });
    if (i % 2 === 0) {
      for (const dz of [-0.6, 0.6]) k.rod([x0, y(u), z + dz], [x0, -5.6, z + dz * 1.6], 0.06, CREAM);
      k.rod([x0, y(u) - 0.3, z + 0.7], [from + ((to - from) * (i + 2)) / n, -4.6, z + 0.9], 0.04, CREAM);
      k.gem(0.1, BULBS[(i / 2) % 4], { at: [x0, y(u) + 0.12, z + 0.62], glow: 1, part: Act.Chase, pivot: [i / 8, 0, 0] });
    }
  }
  // The car that never came back.
  for (let i = 0; i < 3; i++) {
    const u = 0.42 + i * 0.05; const slope = Math.atan2(y(u + 0.01) - y(u), 0.01 * (to - from));
    k.slab(1.15, 0.6, 0.95, i ? TEAL : GOLD, { at: [from + (to - from) * u, y(u) + 0.42, z], rot: [0, 0, slope], cut: 0.12 });
  }
}

function harbour(k: Toy): void {
  for (const [x, z, c] of [[-38, 26.4, RED], [-14, 27.6, TEAL], [12, 26.6, GOLD], [34, 27.8, RED]] as const) {
    const o = { part: Act.Afloat, pivot: [x, -4.6, z] } as const;
    k.lathe([[0.001, -0.5], [0.5, -0.3], [0.55, 0], [0.12, 0.9], [0.001, 0.9]], c, { at: [x, -4.4, z], seg: 9, ...o });
    k.gem(0.13, '#fff0c8', { at: [x, -3.4, z], glow: 1, ...o });
  }
  for (const [x, z, c] of [[-26, 26.6, TEAL], [22, 26.2, RED]] as const) {
    const o = { part: Act.Afloat, pivot: [x, -4.6, z] } as const;
    k.plate([[-1.9, -0.6], [0.9, -0.7], [2, 0], [0.9, 0.7], [-1.9, 0.6]], 0.5, c, { at: [x, -4.4, z], rot: [Math.PI / 2, 0, 0], ...o });
    k.plate([[-1.7, -0.45], [0.8, -0.52], [1.6, 0], [0.8, 0.52], [-1.7, 0.45]], 0.06, '#d8b483', { at: [x, -4.13, z], rot: [Math.PI / 2, 0, 0], ...o });
    k.brick(0.24, 0.06, 1.1, WOOD, { at: [x - 0.7, -4.06, z], ...o }).brick(0.24, 0.06, 1.1, WOOD, { at: [x + 0.4, -4.06, z], ...o });
  }
}

export const haroldsPier: District = {
  scenery: { tile: { axis: 'x', size: TILE }, sink: [-3.6, -11], hub: WHEEL },
  build(k) {
    k.mirror((s) => railing(k, s));
    festoon(k);
    bigWheel(k);
    helterSkelter(k);
    carousel(k);
    coaster(k);
    harbour(k);
    k.mirror((s) => k.tube(0.12, 0.16, 5, RED, { at: [9 + 5.4 * s, 2.0, -EDGE - 0.6], seg: 8 }));
    k.slab(11.6, 1.8, 0.24, '#26305a', { at: [9, 3.5, -EDGE - 0.6], cut: 0.12 });
    sign(k, "HAROLD'S PIER", 11, [9, 3.5, -EDGE - 0.46], '#26305a', { glow: 0.4 });
    for (let i = 0; i < 24; i++) for (const y of [2.7, 4.3]) k.gem(0.1, BULBS[i % 4], { at: [3.4 + i * 0.487, y, -EDGE - 0.42], glow: 1, part: Act.Chase, pivot: [i / 6, 0, 0] });
  },
  water: { y: -4.6, z: [-75, 60], swell: 1, moon: 1, streaks: 7, colors: ['#ffc94e', '#ff7d4a', '#5fd6bb', '#ffe7b0'] },
  life: { paper: 20, moths: 16, gulls: 9 },
  lights(x, z, add) {
    const tint = ['#ffc25a', '#ff8850', '#6fdcc4', '#ffdd9a'] as const;
    for (const row of [-8, 8]) along(x, 13, (at, i) => add(at, row, 7, 0.9, tint[mod(i * 3 + (row > 0 ? 1 : 0), 4)], 'steady'), row > 0 ? 6.5 : 0);
    if (z < 8) along(x, 6, (at, i) => add(at, -22.6, 4.2, 0.55, tint[mod(i, 4)]), 3);
    if (z > -8) along(x, 6, (at, i) => add(at, 22.6, 3.4, 0.5, tint[mod(i, 4)]), 3);
  },
};
