import { WALK, type UnitLook } from '../../units';
import { domino, eyes, skull } from './face';
import { Figure, oval, type Rig, type Surface, type V2 } from './figure';

// Pearl Adeyemi, 71. Small, round, immovable. The lollipop is taller than she is.
const RIG: Rig = { hip: [0.36, 0.115], shoulder: [0.76, 0.265], neck: 0.84, head: [0.03, 1.1], tilt: 0.3 };
const GAIT = { ...WALK, leg: 0.42, arm: 0.35, bob: 0.028, lean: 0.03, stride: 1.35, sway: 0.09 };
const SKIN = '#6d4330'; const DEEP = '#553224'; const HAIR = '#ece8e2';
const COAT: readonly V2[] = [[0.001, 0.17], [0.325, 0.17], [0.345, 0.24], [0.33, 0.42], [0.318, 0.56], [0.285, 0.71], [0.17, 0.82], [0.001, 0.86]];

function face(f: Figure): Surface {
  const skin = skull(f, [0.04, -0.03, 0], [0.265, 0.25, 0.28], SKIN, { color: DEEP, y: -0.035, r: 0.046 }, true);
  f.mirror((s) => f.decal(skin, [0.135 * s, -0.075], oval(0.09, 0.065, 9), '#7f4c37', { lift: 0.006, puff: 0.014 }));
  const y = (x: number): number => -0.115 + 2.6 * x * x;
  f.band(skin, -0.078, 0.078, (x) => y(x) - 0.017 * (1 - (x / 0.078) ** 2) - 0.004, (x) => y(x) + 0.006, '#8e3b3a', { cols: 6, rows: 1, lift: 0.01 });
  f.mirror((s) => f.ball(0.03, '#f4ead6', { at: [0.02, -0.105, 0.285 * s], seg: 6 }));
  return skin;
}
function hair(f: Figure): void {
  for (const [x, y, z, r] of [[-0.12, 0.05, 0.2, 0.13], [-0.12, 0.05, -0.2, 0.13], [-0.2, 0.03, 0.08, 0.14], [-0.2, 0.03, -0.08, 0.14], [-0.17, -0.09, 0, 0.13], [0.02, 0.09, 0.235, 0.085], [0.02, 0.09, -0.235, 0.085]] as const) f.ball(r, HAIR, { at: [x, y, z], seg: 6 });
}
function cap(f: Figure, main: string, band: string, peak: string, badge: string): void {
  f.group({ at: [-0.045, 0.12, 0], rot: [0, 0, 0.22] }, () => {
    f.lathe([[0.255, -0.01], [0.265, 0.075], [0.325, 0.14], [0.315, 0.18], [0.17, 0.22], [0, 0.23]], main, { seg: 14 });
    f.lathe([[0.262, -0.012], [0.28, 0], [0.285, 0.062], [0.262, 0.075]], band, { seg: 14 });
    f.dome(1, Math.PI / 2, peak, { at: [0.15, 0.0, 0], rot: [0, 0, -0.06], scale: [0.225, 0.04, 0.225], seg: 12, rows: 2 });
    f.tube(0.052, 0.052, 0.03, badge, { at: [0.29, 0.085, 0], rot: [0, 0, Math.PI / 2 - 0.35], seg: 10 });
  });
}
function glasses(f: Figure, skin: Surface, frame: string): void {
  f.mirror((s) => {
    const p = skin.at(0.102 * s, 0.035);
    const yaw = Math.atan2(p.z, p.x - 0.0);
    f.group({ at: [p.x + 0.035, p.y, p.z], rot: [0, Math.PI / 2 - yaw * 0.75, 0] }, () => f.hoop(0.082, 0.014, frame, { seg: 12 }));
  });
  f.bone([0.335, 0.012, -0.022], [0.335, 0.012, 0.022], 0.011, 0.011, frame, { seg: 5 });
}
/** The lollipop, planted beside her in the left hand. Origin: the shoulder. */
function lollipop(f: Figure, sleeve: string, cuff: string, glove: string, disc: () => void, pole: readonly [string, string]): void {
  f.carry(-1, () => {
    f.bone([0, -0.02, 0], [0.03, -0.17, -0.09], 0.105, 0.088, sleeve);
    f.bone([0.03, -0.17, -0.09], [0.2, -0.14, -0.13], 0.086, 0.075, sleeve);
    f.cuff([0.15, -0.15, -0.115], [0.22, -0.137, -0.135], 0.095, 0.095, cuff);
    f.ball(0.1, glove, { at: [0.28, -0.12, -0.15], seg: 10 });
    f.group({ at: [0.3, 0, -0.16], rot: [0, 0, 0.1] }, () => {
      for (let i = 0; i < 6; i++) f.tube(0.027, 0.027, 0.235, pole[i % 2 === 0 ? 0 : 1], { at: [0, -0.59 + i * 0.235, 0], seg: 6 });
      f.group({ at: [0.0, 0.93, 0], rot: [0, 0, Math.PI / 2] }, disc);
    });
  });
}

function masked(): UnitLook {
  const f = new Figure(RIG);
  const suit = '#ff7a00'; const accent = '#f4f1de'; const dark = '#3a2a4a';
  f.legs(() => {
    f.bone([0, 0.3, 0], [0, 0.14, 0], 0.098, 0.088, dark);
    f.cuff([0, 0.1, 0], [0, 0.2, 0], 0.095, 0.112, accent);
    f.shoe(0.3, 0.2, 0.125, accent, suit, 0.045);
  });
  lollipop(f, suit, accent, accent, () => {
    f.tube(0.275, 0.275, 0.05, suit, { seg: 16 });
    f.tube(0.235, 0.235, 0.066, accent, { seg: 16, glow: 0.4 });
    f.tube(0.12, 0.12, 0.082, suit, { seg: 14, glow: 0.4 });
  }, [accent, suit]);
  f.arm(1, (s) => {
    f.bone([0, -0.02, 0], [0.0, -0.15, 0.08 * s], 0.105, 0.09, suit);
    f.bone([0, -0.15, 0.08 * s], [0.1, -0.25, 0.09 * s], 0.088, 0.078, suit);
    f.cuff([0.05, -0.2, 0.085 * s], [0.115, -0.265, 0.09 * s], 0.112, 0.098, accent);
    f.mitt([0.15, -0.31, 0.09 * s], 0.112, accent, s);
  });
  const skin = f.torso(COAT, 0.95, 1, suit);
  f.belt(skin, 0.2, 0.055, accent);
  f.belt(skin, 0.5, 0.062, accent, { lift: 0.016 });
  f.sash(skin, 0.6, -0.17, 0.1, accent, { lift: 0.024 });
  f.decal(skin, [-0.015, 0.615], oval(0.17, 0.17, 10), dark, { lift: 0.042, fine: 0 });
  f.decal(skin, [-0.015, 0.615], oval(0.105, 0.105, 10), suit, { lift: 0.052, fine: 0, glow: 0.35 });
  f.lathe([[0.16, 0.78], [0.215, 0.82], [0.2, 0.89], [0.14, 0.9]], accent, { seg: 10 });
  f.cloth([-0.16, 0.8, 0], () => f.sheet({ y: 0.81, len: 0.6, top: 0.22, bottom: 0.4, back: 0.23, curl: 0.12, dip: 0.04, flare: 0.17, belly: 0.07, fold: 0.03, folds: 2, cols: 8, rows: 6, color: accent, lining: '#ffb35c', trim: suit }));
  f.head(() => {
    const s2 = face(f);
    hair(f);
    cap(f, suit, accent, dark, accent);
    domino(f, s2, 0.03, 0.68, 0.17, suit, { peak: 0.02, dip: 0.025, lift: 0.018 });
    f.pair(s2, [0.102, 0.035], oval(0.125, 0.12, 12), '#ffffff', { lift: 0.032, fine: 0, glow: 0.95 });
    glasses(f, s2, accent);
  });
  return { geometry: f.build(), gait: GAIT };
}

function cover(): UnitLook {
  const f = new Figure(RIG);
  const coat = '#77697a'; const vest = '#c3b84a'; const stripe = '#e4e0cf'; const dark = '#46404c';
  f.legs(() => {
    f.bone([0, 0.3, 0], [0, 0.13, 0], 0.09, 0.078, '#9a7f6a');
    f.shoe(0.29, 0.195, 0.125, '#5b4a48', '#3a3234', 0.045);
  });
  lollipop(f, coat, dark, '#8a5a4c', () => {
    f.tube(0.265, 0.265, 0.045, dark, { seg: 16 });
    f.tube(0.24, 0.24, 0.058, '#d8b13e', { seg: 16 });
    f.chip(0.1, 0.07, 0.35, dark);
  }, ['#d9d4c5', dark]);
  f.arm(1, (s) => {
    f.bone([0, -0.02, 0], [0.0, -0.15, 0.08 * s], 0.105, 0.09, coat);
    f.bone([0, -0.15, 0.08 * s], [0.1, -0.25, 0.09 * s], 0.088, 0.08, coat);
    f.mitt([0.145, -0.305, 0.09 * s], 0.1, '#8a5a4c', s);
  });
  const skin = f.torso(COAT, 0.95, 1, coat);
  // Tabard over the winter coat.
  const tabard = f.torso([[0.336, 0.36], [0.345, 0.365], [0.334, 0.56], [0.3, 0.71], [0.19, 0.81], [0.15, 0.815]], 0.97, 1.02, vest);
  f.belt(tabard, 0.49, 0.055, stripe, { lift: 0.008 });
  f.mirror((s) => f.band(tabard, s * 0.17 - 0.03, s * 0.17 + 0.03, () => 0.52, () => 0.775, stripe, { cols: 1, rows: 4, lift: 0.008 }));
  f.band(skin, -0.012, 0.012, () => 0.18, () => 0.36, dark, { cols: 1, rows: 3, lift: 0.018 });
  // Scarf, home-knitted.
  f.lathe([[0.17, 0.77], [0.225, 0.8], [0.225, 0.87], [0.15, 0.91]], '#a65f4a', { seg: 12 });
  f.group({ at: [0.27, 0.68, 0.09], rot: [0.12, 0, 0.3] }, () => f.block(0.05, 0.22, 0.1, '#a65f4a', { r: 0.02 }));
  f.head(() => {
    const s2 = face(f);
    hair(f);
    cap(f, '#5d6470', dark, dark, '#c9b27a');
    eyes(f, s2, { on: [0.102, 0.035], size: [0.105, 0.11], iris: '#2b1814', lid: { color: SKIN, amount: 0.2 }, brow: { color: HAIR, y: 0.118, w: 0.1, h: 0.022, tilt: 0.012 } });
    glasses(f, s2, '#8b6f4c');
  });
  return { geometry: f.build(), gait: GAIT };
}

export const crossing = { masked, cover };
