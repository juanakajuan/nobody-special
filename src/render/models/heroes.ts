import type { HeroId } from '../../sim/types';
import { Kit, Part } from '../kit';
import { WALK, type UnitLook } from '../units';

export type HeroLookKey = `${HeroId}:masked` | `${HeroId}:cover`;

/** Style reference: chunky vinyl-figure proportions, big head and hands, one loud colour plus one accent. */
function courier(): UnitLook {
  const k = new Kit();
  const suit = '#f2542d'; const accent = '#ffd23f'; const dark = '#2b2140'; const skin = '#8d5a3a';
  k.mirror((s) => {
    const part = s < 0 ? Part.LegL : Part.LegR;
    const pivot = [0, 0.62, 0.13 * s] as const;
    k.capsule(0.105, 0.26, dark, { at: [0, 0.42, 0.13 * s], part, pivot });
    k.box(0.34, 0.2, 0.19, accent, { at: [0.06, 0.1, 0.13 * s], r: 0.08, part, pivot });
    const arm = s < 0 ? Part.ArmL : Part.ArmR;
    const sh = [0, 1.12, 0.31 * s] as const;
    k.capsule(0.085, 0.24, suit, { at: [0.02, 0.95, 0.35 * s], rot: [0.16 * s, 0, 0.1], part: arm, pivot: sh });
    k.ball(0.125, accent, { at: [0.06, 0.72, 0.38 * s], part: arm, pivot: sh });
  });
  k.lathe([[0.001, 0.56], [0.2, 0.56], [0.23, 0.7], [0.27, 1.02], [0.25, 1.16], [0.1, 1.22], [0.001, 1.22]], suit, { scale: [0.85, 1, 1.12] });
  k.box(0.42, 0.09, 0.5, dark, { at: [0, 0.66, 0], r: 0.04 });
  k.plate([[-0.05, 0.16], [0.1, 0.16], [0.03, 0.03], [0.12, 0.03], [-0.07, -0.17], [-0.01, -0.02], [-0.1, -0.02]], 0.05, accent, { at: [0.22, 0.95, 0], rot: [0, Math.PI / 2, 0] });
  k.ball(0.3, suit, { at: [0.02, 1.5, 0], scale: [1, 0.98, 0.95], part: Part.Head, pivot: [0, 1.22, 0], seg: 16 });
  k.ball(0.25, skin, { at: [0.09, 1.42, 0], scale: [0.95, 0.75, 0.92], part: Part.Head, pivot: [0, 1.22, 0] });
  k.box(0.14, 0.13, 0.46, dark, { at: [0.25, 1.54, 0], r: 0.06, part: Part.Head, pivot: [0, 1.22, 0] });
  k.mirror((s) => k.box(0.04, 0.07, 0.13, '#ffffff', { at: [0.315, 1.545, 0.105 * s], r: 0.03, glow: 0.9, part: Part.Head, pivot: [0, 1.22, 0] }));
  k.plate([[0.1, 0], [-0.42, 0.16], [-0.3, 0.02], [-0.5, -0.03]], 0.06, accent, { at: [-0.12, 1.68, 0], bevel: 0.02, part: Part.Head, pivot: [0, 1.22, 0] });
  k.box(0.05, 0.62, 0.17, accent, { at: [-0.22, 0.95, 0.1], r: 0.02, part: Part.Cloth, pivot: [-0.2, 1.24, 0] });
  return { geometry: k.build(), gait: { ...WALK, leg: 0.95, arm: 0.95, lean: 0.24 } };
}

export function heroLooks(): Record<string, UnitLook> {
  return { 'courier:masked': courier() };
}
