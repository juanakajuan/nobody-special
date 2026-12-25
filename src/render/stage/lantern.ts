import { along, mod, type District } from './district';
import { Act, sign } from './scenery';
import type { Word } from './signs';
import type { Toy } from './toy';

const TILE = 72;
/** The shop fronts stand just behind the northern limit. */
const FRONT = -21.5;
const IRON = '#3b3654';
const CREAM = '#f0dcb4';
const GLOW = '#ffc765';
const STOREY = 2.5;
const SHOP = 3.1;

interface House {
  readonly w: number;
  readonly floors: 1 | 2 | 3;
  readonly wall: string;
  readonly trim: string;
  readonly shop: string;
  readonly cloth: readonly [string, string] | null;
  readonly word: Word;
  readonly roof: 'tiles' | 'flat';
  readonly extra: 'laundry' | 'balcony' | 'banner' | 'shutters';
}
const STREET: readonly House[] = [
  { w: 7.6, floors: 2, wall: '#b9644c', trim: CREAM, shop: '#24605f', cloth: ['#24807f', CREAM], word: 'NOODLES, PROBABLY', roof: 'tiles', extra: 'laundry' },
  { w: 5.6, floors: 3, wall: '#d3a262', trim: '#8a4a3e', shop: '#7a3b3d', cloth: null, word: 'KEYS CUT', roof: 'flat', extra: 'banner' },
  { w: 8.2, floors: 1, wall: '#7f4a60', trim: '#e3b98a', shop: '#c9553a', cloth: ['#c9472e', CREAM], word: 'LAUNDERETTE', roof: 'tiles', extra: 'shutters' },
  { w: 6.4, floors: 2, wall: '#4b8380', trim: CREAM, shop: '#2f3a5a', cloth: ['#e0a13e', '#8f4334'], word: 'ABARA TAILORS', roof: 'flat', extra: 'balcony' },
  { w: 7.8, floors: 3, wall: '#a5523f', trim: '#e8c793', shop: '#3b5c4e', cloth: null, word: 'TO LET', roof: 'tiles', extra: 'laundry' },
  { w: 6.6, floors: 1, wall: '#dcc091', trim: '#a5523f', shop: '#24605f', cloth: ['#c9472e', '#f0dcb4'], word: 'HOT PIES', roof: 'flat', extra: 'banner' },
  { w: 7.2, floors: 2, wall: '#94566a', trim: CREAM, shop: '#8f4334', cloth: ['#4a7f68', CREAM], word: 'RADIO REPAIRS', roof: 'tiles', extra: 'shutters' },
  { w: 7.4, floors: 3, wall: '#c57a4c', trim: '#5b3b58', shop: '#5b3b58', cloth: ['#7f4a60', '#e3b98a'], word: 'PAWN & LOANS', roof: 'flat', extra: 'laundry' },
  { w: 6.8, floors: 1, wall: '#5c7f8c', trim: CREAM, shop: '#b9644c', cloth: ['#e0a13e', CREAM], word: 'BOOKS', roof: 'tiles', extra: 'balcony' },
  { w: 8.4, floors: 2, wall: '#b9644c', trim: '#e3b98a', shop: '#2f3a5a', cloth: ['#24807f', CREAM], word: 'TEA', roof: 'flat', extra: 'laundry' },
];
const WASHING = ['#f3e6c8', '#d96a48', '#5d9c98', '#f0c36a', '#c9d6d6', '#8f6a94'] as const;

/** Washing on a line from (x0) to (x1). */
function washing(k: Toy, x0: number, x1: number, y: number, z: number, salt: number): void {
  k.brick(x1 - x0, 0.03, 0.03, IRON, { at: [(x0 + x1) / 2, y, z] });
  let x = x0 + 0.35;
  for (let i = salt; x < x1 - 0.7; i++) {
    const w = 0.42 + ((i * 7) % 4) * 0.13;
    const h = 0.55 + ((i * 5) % 3) * 0.22;
    const color = WASHING[i % WASHING.length];
    k.brick(w, h, 0.03, color, { at: [x + w / 2, y - h / 2 - 0.02, z], part: Act.Sway, pivot: [x, y, z] });
    // Sleeves make a shirt.
    if (i % 3 === 0) k.brick(w + 0.36, 0.2, 0.03, color, { at: [x + w / 2, y - 0.14, z], part: Act.Sway, pivot: [x, y, z] });
    x += w + 0.16 + ((i * 3) % 3) * 0.14;
  }
}

function lantern(k: Toy, x: number, y: number, z: number, r: number, color = '#ff8a35'): void {
  k.lathe([[0.001, -r], [0.7 * r, -0.8 * r], [r, 0], [0.7 * r, 0.8 * r], [0.001, r]], color, { at: [x, y, z], glow: 1, top: '#ffce70', seg: 8 });
  k.brick(r * 0.7, r * 0.22, r * 0.7, IRON, { at: [x, y + r, z] });
}

function window(k: Toy, x: number, y: number, z: number, w: number, h: number, trim: string, salt: number, shutters: string | null): void {
  k.pane(w + 0.22, h + 0.22, trim, { at: [x, y, z + 0.02] });
  k.pane(w, h, salt % 5 === 0 ? '#ffe4a4' : salt % 3 === 0 ? '#ffb455' : GLOW, { at: [x, y, z + 0.04], glow: 1, part: Act.Window, pivot: [salt * 1.7, y, 0] });
  k.brick(0.05, h, 0.03, trim, { at: [x, y, z + 0.05] });
  k.brick(w, 0.05, 0.03, trim, { at: [x, y + h * 0.12, z + 0.05] });
  k.brick(w + 0.34, 0.1, 0.22, trim, { at: [x, y - h / 2 - 0.12, z + 0.1] });
  if (shutters) k.mirror((s) => k.brick(w * 0.42, h + 0.12, 0.06, shutters, { at: [x + (w * 0.72 + 0.08) * s, y, z + 0.06] }));
}

function house(k: Toy, x0: number, o: House, salt: number): void {
  const x = x0 + o.w / 2;
  const h = SHOP + o.floors * STOREY;
  k.brick(o.w - 0.04, h, 9, o.wall, { at: [x, h / 2, FRONT - 4.5] });
  // Shop.
  k.brick(o.w - 0.3, SHOP - 0.1, 0.16, o.shop, { at: [x, SHOP / 2, FRONT + 0.02] });
  const doorSide = salt % 2 === 0 ? 1 : -1;
  const doorX = x + doorSide * (o.w / 2 - 1.05);
  const winW = o.w - 2.6;
  const winX = x - doorSide * 0.95;
  const empty = o.word === 'TO LET';
  k.pane(winW, 1.5, empty ? '#4a4460' : '#ffd685', { at: [winX, 1.42, FRONT + 0.11], glow: empty ? 0 : 1 });
  k.brick(winW + 0.2, 0.42, 0.24, o.trim, { at: [winX, 0.42, FRONT + 0.08] });
  for (let i = 1; i < 4; i++) k.brick(0.07, 1.5, 0.06, o.shop, { at: [winX - winW / 2 + (winW * i) / 4, 1.42, FRONT + 0.13] });
  if (empty) for (let i = 0; i < 3; i++) k.brick(winW * 0.9, 0.16, 0.05, '#b98a5c', { at: [winX, 1.0 + i * 0.42, FRONT + 0.17], rot: [0, 0, 0.1 - i * 0.09] });
  else for (let i = 0; i < 5; i++) k.brick(0.32, 0.26 + (i % 3) * 0.14, 0.04, WASHING[(i + salt) % 6], { at: [winX - winW / 2 + 0.4 + (i * (winW - 0.8)) / 4, 0.86 + (i % 3) * 0.07, FRONT + 0.14], glow: 0.45 });
  k.brick(1.02, 2.2, 0.08, '#4a2f44', { at: [doorX, 1.14, FRONT + 0.1] });
  k.pane(0.7, 1.15, '#ffb95c', { at: [doorX, 1.5, FRONT + 0.15], glow: empty ? 0.1 : 0.95 });
  k.brick(1.3, 0.12, 0.42, '#b7a08d', { at: [doorX, 0.06, FRONT + 0.3] });
  // Name board.
  k.brick(o.w - 0.5, 0.62, 0.14, o.shop, { at: [x, SHOP - 0.02, FRONT + 0.12] });
  sign(k, o.word, Math.min(4.4, o.w - 1), [x, SHOP - 0.01, FRONT + 0.2], o.shop, { glow: 0.25 });
  if (o.cloth) k.awning(o.w - 0.9, 0.95, Math.round((o.w - 0.9) / 0.62), o.cloth[0], o.cloth[1], { at: [x, SHOP - 0.52, FRONT + 0.5], tilt: 0.5, drop: 0.2 });
  else { lantern(k, x - o.w / 2 + 0.6, 2.36, FRONT + 0.45, 0.27); lantern(k, x + o.w / 2 - 0.6, 2.36, FRONT + 0.45, 0.27); }

  // Upper floors.
  k.brick(o.w, 0.16, 0.3, o.trim, { at: [x, SHOP + 0.42, FRONT + 0.04] });
  const cols = o.w > 7 ? 3 : 2;
  for (let f = 0; f < o.floors; f++) {
    const y = SHOP + 1.55 + f * STOREY;
    for (let c = 0; c < cols; c++) window(k, x + (c - (cols - 1) / 2) * (o.w / cols) * 0.94, y, FRONT, 0.95, 1.25, o.trim, salt * 11 + f * 5 + c + 1, o.extra === 'shutters' ? o.shop : null);
  }
  const y1 = SHOP + 1.55;
  if (o.extra === 'laundry') washing(k, x - o.w / 2 + 0.3, x + o.w / 2 - 0.3, y1 - 0.62 + STOREY * 0.5, FRONT + 0.75, salt);
  if (o.extra === 'balcony') {
    k.brick(o.w - 1.2, 0.12, 0.85, o.trim, { at: [x, y1 - 0.86, FRONT + 0.42] });
    k.brick(o.w - 1.2, 0.05, 0.05, IRON, { at: [x, y1 - 0.06, FRONT + 0.82] });
    for (let i = 0; i <= 10; i++) k.brick(0.035, 0.76, 0.035, IRON, { at: [x - (o.w - 1.2) / 2 + ((o.w - 1.2) * i) / 10, y1 - 0.42, FRONT + 0.82] });
    for (let i = 0; i < 3; i++) k.gem(0.24, i % 2 ? '#6b9a5c' : '#4f7d5a', { at: [x - 1.6 + i * 1.5, y1 - 0.62, FRONT + 0.62] });
  }
  if (o.extra === 'banner') {
    const bx = x + o.w / 2 - 0.62;
    k.slab(0.74, 2.7, 0.16, '#d9482c', { at: [bx, y1 + 0.75, FRONT + 0.3], glow: 0.85 });
    for (let i = 0; i < 4; i++) k.brick(0.4, 0.34, 0.02, '#ffe6b0', { at: [bx, y1 + 1.7 - i * 0.62, FRONT + 0.39], glow: 1 }).brick(0.16, 0.42, 0.025, i % 2 ? '#d9482c' : '#ffe6b0', { at: [bx, y1 + 1.7 - i * 0.62, FRONT + 0.39], glow: 1 });
  }
  if (salt % 3 === 1) { k.slab(0.8, 0.55, 0.4, '#b9b3b0', { at: [x - o.w / 2 + 0.7, y1 + 1.35, FRONT + 0.2] }); k.brick(0.5, 0.36, 0.02, '#6a6478', { at: [x - o.w / 2 + 0.7, y1 + 1.35, FRONT + 0.41] }); }

  // Roof.
  if (o.roof === 'tiles') {
    const tile = salt % 2 ? '#8f4a45' : '#6e4557';
    for (const s of [1, -1]) k.group({ at: [x, h + 0.86, FRONT - 4.4 + 2.35 * s], rot: [0.38 * s, 0, 0] }, () => {
      k.brick(o.w + 0.24, 0.16, 5.2, tile);
      if (s > 0) for (let i = 0; i < 6; i++) k.brick(o.w + 0.26, 0.06, 0.12, '#a96358', { at: [0, 0.1, -2.2 + i * 0.88] });
    });
    k.brick(o.w + 0.3, 0.2, 0.3, '#a96358', { at: [x, h + 1.86, FRONT - 4.4] });
    k.brick(0.7, 1.7, 0.7, o.wall, { at: [x + o.w * 0.3, h + 1.7, FRONT - 3.3] });
    k.brick(0.82, 0.14, 0.82, o.trim, { at: [x + o.w * 0.3, h + 2.55, FRONT - 3.3] });
    // Dormer.
    k.brick(1.5, 1.1, 1.6, o.trim, { at: [x - o.w * 0.18, h + 0.75, FRONT - 1.6] });
    k.pane(0.9, 0.66, GLOW, { at: [x - o.w * 0.18, h + 0.85, FRONT - 0.79], glow: 1, part: Act.Window, pivot: [salt * 3.1 + 0.4, 2, 0] });
    k.brick(1.8, 0.14, 1.9, tile, { at: [x - o.w * 0.18, h + 1.36, FRONT - 1.55], rot: [0.1, 0, 0] });
  } else {
    k.brick(o.w, 0.55, 0.3, o.trim, { at: [x, h + 0.2, FRONT - 0.1] });
    k.brick(o.w - 0.5, 0.06, 8.4, '#6b5666', { at: [x, h + 0.02, FRONT - 4.6] });
    k.tube(0.95, 0.95, 1.5, '#a06a48', { at: [x - o.w * 0.2, h + 1.5, FRONT - 3], seg: 9 });
    k.cone(1.1, 0.6, '#5b3b4c', { at: [x - o.w * 0.2, h + 2.55, FRONT - 3], seg: 9 });
    for (const s of [-1, 1]) k.brick(0.1, 0.8, 0.1, IRON, { at: [x - o.w * 0.2 + 0.6 * s, h + 0.4, FRONT - 2.4] });
    k.slab(1.4, 0.9, 1.1, '#a9a4a6', { at: [x + o.w * 0.24, h + 0.5, FRONT - 2.2] });
    if (salt % 2) washing(k, x - 0.2, x + o.w / 2 - 0.2, h + 1.9, FRONT - 5, salt + 2);
  }
}

function backRow(k: Toy): void {
  const walls = ['#8a5a68', '#a3705a', '#5f7280', '#9a5a4c', '#7c6480'] as const;
  for (let i = 0; i < 9; i++) {
    const h = 9 + ((i * 7) % 5) * 1.5;
    const x = -32 + i * 8;
    k.brick(7.7, h, 7, walls[i % 5], { at: [x, h / 2, FRONT - 14.5 - (i % 3)] });
    k.brick(7.9, 0.4, 7.2, '#6b5066', { at: [x, h, FRONT - 14.5 - (i % 3)] });
    for (let f = 0; f < 2; f++) for (let c = 0; c < 4; c++) k.pane(0.85, 1.05, GLOW, { at: [x - 2.8 + c * 1.85, h - 1.6 - f * 2.4, FRONT - 10.95 - (i % 3)], glow: 1, part: Act.Window, pivot: [i * 5.3 + c * 1.9, f * 3, 0] });
  }
}

/** The canal: a low wall you could lean on, water, boats, and the roofs of the next street down the hill. */
function canal(k: Toy): void {
  for (let i = 0; i < 24; i++) k.slab(2.94, 0.46, 0.52, i % 2 ? '#a98f86' : '#b59a8c', { at: [-34.5 + i * 3, 0.23, 21.34], cut: 0.05 });
  k.brick(TILE, 0.1, 0.66, '#c7ab97', { at: [0, 0.5, 21.34] });
  k.brick(TILE, 2.2, 0.2, '#7d6470', { at: [0, -1.1, 21.6] });
  for (let i = 0; i < 24; i++) k.brick(1.6, 0.34, 0.04, i % 3 ? '#8f7480' : '#6f5866', { at: [-34.5 + i * 3 + (i % 2) * 0.8, -0.35 - (i % 4) * 0.34, 21.71] });
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 12;
    k.brick(0.34, 0.34, 0.34, '#8f7480', { at: [x, 0.7, 21.34] });
    k.brick(0.05, 0.5, 0.05, IRON, { at: [x, 1.05, 21.34] });
    lantern(k, x, 1.42, 21.34, 0.24);
    k.lathe([[0.001, 0.34], [0.14, 0.34], [0.1, 0.12], [0.14, 0]], IRON, { at: [x + 5.4, 0.54, 21.34], seg: 7 });
  }
  // Narrowboats.
  const boat = (x: number, z: number, hull: string, cabin: string, salt: number): void => {
    const o = { part: Act.Afloat, pivot: [x, -1.6, z] as const };
    k.plate([[-3.4, -0.85], [3.3, -0.85], [3.9, 0.85], [3.3, 0.85], [-3.4, 0.85]].map(([a, b]) => [a, b] as const), 0.66, hull, { at: [x, -1.42, z], rot: [Math.PI / 2, 0, 0], ...o });
    k.slab(4.8, 0.78, 1.3, cabin, { at: [x - 0.5, -0.78, z], ...o });
    k.slab(5.0, 0.1, 1.42, CREAM, { at: [x - 0.5, -0.36, z], ...o });
    for (let i = 0; i < 4; i++) k.pane(0.62, 0.34, GLOW, { at: [x - 2.2 + i * 1.12, -0.74, z + 0.66], glow: i === salt % 4 ? 0.2 : 1, ...o });
    k.tube(0.09, 0.09, 0.55, IRON, { at: [x + 0.9, -0.1, z], seg: 6, ...o });
    for (let i = 0; i < 3; i++) k.gem(0.2, i % 2 ? '#d96a48' : '#6b9a5c', { at: [x - 1.8 + i * 0.7, -0.2, z - 0.3], ...o });
    k.lathe([[0.001, -0.2], [0.16, 0], [0.001, 0.2]], '#ff8a35', { at: [x + 2.9, -0.55, z], glow: 1, seg: 7, ...o });
  };
  boat(-22, 23.4, '#8f4334', '#24706f', 1);
  boat(6, 23.8, '#2f3a5a', '#c9553a', 2);
  boat(26, 23.3, '#3b5c4e', '#d3a262', 3);

  // Next street, seen from above.
  k.brick(TILE, 2.4, 0.4, '#6f5866', { at: [0, -1.4, 26.2] });
  k.brick(TILE, 0.3, 24, '#4a3a50', { at: [0, -2.6, 38] });
  const tiles = ['#8f4a45', '#6e4557', '#a35a48', '#7a4a5e'] as const;
  for (let r = 0; r < 3; r++) {
    let x = -36;
    for (let i = 0; x < 35.9; i++) {
      const w = Math.min(36 - x, 5.4 + ((i * 5 + r * 3) % 4) * 1.1);
      const cx = x + w / 2;
      const z = 29.2 + r * 6.6;
      const top = 0.1 + r * 0.55 + ((i + r) % 3) * 0.35;
      const tile = tiles[(i + r) % 4];
      k.brick(w - 0.2, 3, 5.4, '#a3705a', { at: [cx, top - 2.2, z] });
      if ((i + r) % 4 === 3) {
        // A roof terrace, someone is up late.
        k.brick(w - 0.1, 0.12, 5.6, '#b59a8c', { at: [cx, top - 0.6, z] });
        k.brick(w - 0.1, 0.4, 0.14, CREAM, { at: [cx, top - 0.4, z + 2.75] });
        washing(k, cx - w / 2 + 0.4, cx + w / 2 - 0.4, top + 0.8, z + 0.4, i + r);
        k.slab(0.9, 0.5, 0.9, '#6b9a5c', { at: [cx - 1, top - 0.3, z + 1.6] });
        lantern(k, cx + 1.2, top + 0.1, z + 1.9, 0.2);
      } else {
        for (const s of [1, -1]) k.group({ at: [cx, top, z + 1.42 * s], rot: [0.44 * s, 0, 0] }, () => {
          k.brick(w + 0.1, 0.14, 3.3, tile);
          for (let j = 0; j < 4; j++) k.brick(w + 0.12, 0.08, 0.12, '#b0685a', { at: [0, 0.1, -1.2 + j * 0.8] });
          if (s > 0 && i % 2 === 0) k.brick(0.9, 0.05, 0.8, GLOW, { at: [-w * 0.2, 0.1, 0.1], glow: 1, part: Act.Window, pivot: [i * 2.3 + r * 7.1, 4, 0] });
        });
        k.brick(w + 0.16, 0.16, 0.26, '#b0685a', { at: [cx, top + 0.68, z] });
        k.brick(0.6, 1.1, 0.6, '#a3705a', { at: [cx + w * 0.3, top + 0.7, z - 0.7] });
        k.brick(0.7, 0.12, 0.7, CREAM, { at: [cx + w * 0.3, top + 1.26, z - 0.7] });
      }
      x += w;
    }
  }
}

export const lanternRow: District = {
  scenery: { tile: { axis: 'x', size: TILE }, spill: '#ff9a4c', spillHeight: 4.2 },
  build(k) {
    let x = -TILE / 2;
    STREET.forEach((h, i) => { house(k, x, h, i + 1); x += h.w; });
    backRow(k);
    canal(k);
  },
  water: { y: -1.75, z: [21.5, 26.3], swell: 0.55, moon: 0.12, streaks: 5, colors: ['#ff9340', '#ffc25a', '#ff7a35', '#ffd98c'] },
  life: { paper: 34, moths: 26, steam: true },
  lights(x, z, add) {
    // Lantern strings hung above the street.
    for (const row of [-7, 7]) along(x, 11, (at, i) => add(at, row, 6.6, 0.8, mod(i, 3) === 0 ? '#ff9038' : '#ffb44e', 'flame'), row > 0 ? 5.5 : 0);
    // Shop windows.
    if (z < 6) along(x, 7.2, (at) => add(at, -20.4, 4.6, 0.6, '#ffbe62'), 3.4);
    if (z > -6) along(x, 12, (at) => add(at, 21, 3.4, 0.6, '#ff9a48', 'flame'), 6);
  },
};
