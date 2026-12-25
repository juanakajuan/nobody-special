import { Act, sign } from './scenery';
import type { District } from './district';
import type { Toy } from './toy';

const EDGE = 40.42;
const WALL = '#8fa5a6';
const COPE = '#c3cfc6';
const STEEL = '#5d7080';

function parapet(k: Toy): void {
  // Four sides, each in panels, seen from inside.
  for (let side = 0; side < 4; side++) {
    k.group({ rot: [0, (side * Math.PI) / 2, 0] }, () => {
      for (let i = 0; i < 18; i++) {
        const x = -38.25 + i * 4.5;
        k.brick(4.42, 0.86, 0.5, i % 2 ? WALL : '#87a0a4', { at: [x, 0.43, -EDGE] });
        k.brick(0.1, 0.86, 0.56, STEEL, { at: [x + 2.25, 0.43, -EDGE] });
      }
      k.brick(81.6, 0.13, 0.72, COPE, { at: [0, 0.92, -EDGE] });
      k.brick(81, 0.05, 0.05, STEEL, { at: [0, 1.42, -EDGE] });
      for (let i = 0; i <= 18; i++) k.brick(0.06, 0.48, 0.06, STEEL, { at: [-40.5 + i * 4.5, 1.18, -EDGE] });
      // A strip of light under the coping.
      for (let i = 0; i < 9; i++) k.brick(2.6, 0.07, 0.04, '#d6ffe9', { at: [-36 + i * 9, 0.8, -EDGE + 0.27], glow: 1 });
    });
  }
  for (const x of [-EDGE, EDGE]) for (const z of [-EDGE, EDGE]) {
    k.slab(1.1, 1.5, 1.1, COPE, { at: [x, 0.75, z], cut: 0.08 });
    k.gem(0.24, '#ff8038', { at: [x, 1.72, z], glow: 1, detail: 1 });
  }
}

/** The company's name in lit letters, on a frame behind the north wall. */
function nameSign(k: Toy): void {
  const z = -42.2;
  for (let i = 0; i < 9; i++) {
    const x = -12 + i * 3;
    k.rod([x, -1.5, z - 0.2], [x, 4.6, z - 0.2], 0.07, STEEL);
    k.rod([x, 0, z - 2.4], [x, 3.8, z - 0.2], 0.05, STEEL);
  }
  for (const y of [1.6, 4.6]) k.brick(25, 0.12, 0.12, STEEL, { at: [0, y, z - 0.2] });
  k.slab(25.6, 3.5, 0.3, '#1d5560', { at: [0, 3.15, z], cut: 0.1 });
  sign(k, 'MERIDIAN', 25, [0, 3.15, z + 0.2], '#1d5560', { glow: 0.35 });
  for (let i = 0; i < 26; i++) for (const y of [1.48, 4.82]) k.brick(0.5, 0.1, 0.08, '#d6ffe9', { at: [-12.5 + i, y, z + 0.18], glow: 1, part: Act.Chase, pivot: [i / 26, 0, 0] });
}

function trimmings(k: Toy): void {
  // Window cleaners' crane on the east side, cradle over the edge.
  k.group({ at: [41.6, 0, -14] }, () => {
    k.slab(1.4, 1.1, 2.4, '#efd9a6', { at: [0.3, 0.95, 0] });
    k.rod([0.3, 1.2, -0.8], [3.8, 3.0, -0.8], 0.09, '#efd9a6');
    k.rod([0.3, 1.2, 0.8], [3.8, 3.0, 0.8], 0.09, '#efd9a6');
    k.brick(0.03, 6, 0.03, '#2f3a4c', { at: [3.8, 0, -0.8] }).brick(0.03, 6, 0.03, '#2f3a4c', { at: [3.8, 0, 0.8] });
    k.slab(0.9, 0.9, 3.2, '#e0653f', { at: [3.8, -3.2, 0] });
  });
  // Water tank on the west.
  k.group({ at: [-44.2, -2.4, -20] }, () => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.brick(0.2, 4, 0.2, STEEL, { at: [x, 0.6, z] });
    k.tube(1.8, 1.8, 2.6, '#a8764e', { at: [0, 3.4, 0], seg: 14 });
    k.cone(2.0, 1.1, '#9fb0b0', { at: [0, 5.2, 0], seg: 14 });
    for (const y of [2.6, 4.2]) k.tube(1.86, 1.86, 0.12, STEEL, { at: [0, y, 0], seg: 14 });
  });
  // Turning radar on the north-east corner, vents along the outside of the wall.
  k.tube(0.14, 0.2, 3, STEEL, { at: [31, 1.4, -42.2], seg: 8 });
  k.group({ at: [31, 3.1, -42.2] }, () => k.slab(3.4, 0.9, 0.24, '#dfe6dc', { part: Act.Turn, pivot: [31, 3.1, -42.2] }));
  for (const x of [-30, -26, -22, 21, 25]) {
    k.tube(0.5, 0.5, 1.9, '#a7b5b4', { at: [x, 0.6, -42], seg: 10 });
    k.lathe([[0.3, 0], [0.86, 0.1], [0.7, 0.4], [0.001, 0.62]], '#c3cfc6', { at: [x, 1.7, -42], seg: 10 });
  }
}

export const meridianTowers: District = {
  scenery: { tile: null, sink: [-6, -40] },
  build(k) {
    parapet(k);
    nameSign(k);
    trimmings(k);
  },
  city: { base: -42, block: 14, low: -30, high: -6, keep: [41, 41], south: -16, own: [41.2, 41.2] },
  life: { paper: 26, moths: 8, rain: 260 },
  lights(x, z, add) {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; add(Math.cos(a) * 9.2, Math.sin(a) * 9.2, 3.0, 0.5, '#9dffcb', 'steady'); }
    add(0, 0, 9.5, 0.28, '#d8f7e4');
    for (let i = -4; i <= 4; i++) {
      const p = i * 9;
      if (z < 0) add(p, -39.6, 4.6, 0.38, '#c4f5df'); else add(p, 39.6, 4.6, 0.42, '#c4f5df');
      if (x < 0) add(-39.6, p, 4.6, 0.5, '#c4f5df'); else add(39.6, p, 4.6, 0.5, '#c4f5df');
    }
    if (z < 0) { add(-7, -37.5, 8, 0.34, '#d2f2e6'); add(7, -37.5, 8, 0.34, '#d2f2e6'); }
    for (const [lx, lz] of [[-22, -14], [22, 13], [-20, 21], [21, -22], [0, 25], [0, -24], [26, -2], [-27, 3]] as const) add(lx, lz, 7.5, 0.6, '#ffc886');
  },
  rain: (clock) => Math.max(0, Math.min(1, (clock - 330) / 40)) * Math.max(0, Math.min(1, (560 - clock) / 40)),
};
