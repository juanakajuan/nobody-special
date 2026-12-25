import { Color } from 'three';
import type { StageId } from '../../sim/types';
import { setMood, type Mood } from '../atmosphere';

/** One moment of the night in one district. `at` is the clock, 0 to 900. */
interface Hour extends Mood {
  readonly at: number;
  /** Light on the ground. Darker than `light`, so figures always stand out from what they stand on. */
  readonly floor: string;
  /** Light on buildings and everything beyond the play area. */
  readonly scene: string;
  /** Deep water and the bottom of the city. */
  readonly deep: string;
  /** What puddles, water and dark glass reflect. */
  readonly sky: string;
  /** Strength of every lamp. */
  readonly lamps: number;
  /** Share of windows that are lit. */
  readonly windows: number;
}

const FRONT = [0.6, -0.62, -0.42] as const;
const HIGH = [0.46, -0.74, -0.42] as const;
const EAST = [-0.66, -0.52, -0.4] as const;

const HOURS: Readonly<Record<StageId, readonly Hour[]>> = {
  // Brick, soot and paper lanterns: rose to aubergine.
  lantern: [
    { at: 0, light: '#ffe0b4', shade: '#a2708c', rim: '#ff9f5e', fog: '#8a4a58', cast: 0.62, dir: FRONT, floor: '#e6bcb6', scene: '#eba98f', deep: '#5b3b58', sky: '#ffab7a', lamps: 0.42, windows: 0.45 },
    { at: 130, light: '#f0cdc4', shade: '#80609c', rim: '#e08a86', fog: '#4d2f56', cast: 0.6, dir: FRONT, floor: '#a87a92', scene: '#a0708e', deep: '#33264a', sky: '#a7608a', lamps: 0.85, windows: 0.75 },
    { at: 250, light: '#d9cbe4', shade: '#6a5a9e', rim: '#a9a0f0', fog: '#2a2044', cast: 0.6, dir: HIGH, floor: '#96799f', scene: '#6c5a92', deep: '#1d1a38', sky: '#5a4c92', lamps: 1, windows: 0.85 },
    { at: 600, light: '#bccbf4', shade: '#5059a4', rim: '#94b2ff', fog: '#1c1e3e', cast: 0.6, dir: HIGH, floor: '#6470b4', scene: '#4c5a98', deep: '#161a36', sky: '#4a5a9c', lamps: 1.05, windows: 0.28 },
    { at: 780, light: '#e6d3dc', shade: '#75689f', rim: '#f0b0a8', fog: '#7c5876', cast: 0.5, dir: [0.05, -0.8, -0.5], floor: '#9d86a6', scene: '#9f86a4', deep: '#4b4468', sky: '#d99aa0', lamps: 0.7, windows: 0.4 },
    { at: 900, light: '#fff0cc', shade: '#a27c92', rim: '#ffe0a4', fog: '#f0b088', cast: 0.55, dir: EAST, floor: '#ffdcb6', scene: '#ffd8b0', deep: '#b57f7c', sky: '#ffe0a8', lamps: 0.2, windows: 0.2 },
  ],
  // Petrol and sodium: a motorway at the hour nobody wants to be on one.
  interchange: [
    { at: 0, light: '#ffe2ba', shade: '#74809c', rim: '#ffa765', fog: '#c0775a', cast: 0.6, dir: FRONT, floor: '#dcbcac', scene: '#e0ac8a', deep: '#6e4f60', sky: '#ffb27c', lamps: 0.45, windows: 0.4 },
    { at: 130, light: '#e2d2c8', shade: '#5b7090', rim: '#d99a78', fog: '#4f4a62', cast: 0.6, dir: FRONT, floor: '#8b9aa8', scene: '#8a8296', deep: '#33344e', sky: '#8a7088', lamps: 0.9, windows: 0.7 },
    { at: 250, light: '#c8d6de', shade: '#4c6a8e', rim: '#8fc0e0', fog: '#1e3044', cast: 0.6, dir: HIGH, floor: '#7d949c', scene: '#6b8096', deep: '#14222f', sky: '#3f6480', lamps: 1, windows: 0.75 },
    { at: 600, light: '#b8cfe2', shade: '#42608c', rim: '#84c0ec', fog: '#14263a', cast: 0.6, dir: HIGH, floor: '#5480aa', scene: '#5c748e', deep: '#0f1c2a', sky: '#365a7c', lamps: 1.05, windows: 0.3 },
    { at: 780, light: '#e2dcd6', shade: '#66789a', rim: '#f0bfa0', fog: '#75788e', cast: 0.5, dir: [0.05, -0.8, -0.5], floor: '#90a2b2', scene: '#92a0b0', deep: '#46546a', sky: '#d6b0a2', lamps: 0.7, windows: 0.4 },
    { at: 900, light: '#fff2d2', shade: '#8a8698', rim: '#ffe6ac', fog: '#f2c494', cast: 0.55, dir: EAST, floor: '#ffe6c2', scene: '#ffdcb2', deep: '#a88a80', sky: '#ffeabc', lamps: 0.2, windows: 0.2 },
  ],
  // Glass and strip lights: clean, green and tired.
  towers: [
    { at: 0, light: '#ffe6c6', shade: '#7c86aa', rim: '#ffb27a', fog: '#c98b7e', cast: 0.6, dir: FRONT, floor: '#dccccc', scene: '#e4b8a4', deep: '#7a5f74', sky: '#e8b49a', lamps: 0.45, windows: 0.55 },
    { at: 130, light: '#dfe0d4', shade: '#5f7ea0', rim: '#d0b0a0', fog: '#4b5a78', cast: 0.6, dir: FRONT, floor: '#8fb0ac', scene: '#7d96a4', deep: '#2f3f5c', sky: '#7f95ac', lamps: 0.9, windows: 0.85 },
    { at: 250, light: '#cce2da', shade: '#45748e', rim: '#94e0d8', fog: '#153a48', cast: 0.6, dir: HIGH, floor: '#97aaa2', scene: '#5f8490', deep: '#0c2734', sky: '#3c7e8a', lamps: 1, windows: 0.95 },
    { at: 600, light: '#bcdade', shade: '#3c688c', rim: '#8cdcec', fog: '#0f2e40', cast: 0.6, dir: HIGH, floor: '#6c8eb2', scene: '#527588', deep: '#091f2e', sky: '#326e82', lamps: 1.05, windows: 0.8 },
    { at: 780, light: '#e6e2d8', shade: '#6a86a0', rim: '#f6cdb0', fog: '#7f98a8', cast: 0.5, dir: [0.05, -0.8, -0.5], floor: '#98b6b8', scene: '#90aab4', deep: '#4b6878', sky: '#dcc4b6', lamps: 0.7, windows: 0.6 },
    { at: 900, light: '#fff4d8', shade: '#8c92a2', rim: '#ffecb8', fog: '#f6d2a6', cast: 0.55, dir: EAST, floor: '#fff0e0', scene: '#ffe4be', deep: '#b09c94', sky: '#fff0c8', lamps: 0.2, windows: 0.35 },
  ],
  // Bare timber, black water, coloured bulbs.
  pier: [
    { at: 0, light: '#ffdfae', shade: '#a47484', rim: '#ffac66', fog: '#c8705a', cast: 0.62, dir: FRONT, floor: '#f0c4a4', scene: '#f0b48c', deep: '#8a5262', sky: '#ffb070', lamps: 0.45, windows: 0.6 },
    { at: 130, light: '#eecdb8', shade: '#806a92', rim: '#e89a78', fog: '#5c4460', cast: 0.6, dir: FRONT, floor: '#b48c88', scene: '#a88690', deep: '#373a5c', sky: '#c07a7c', lamps: 0.85, windows: 0.9 },
    { at: 250, light: '#d8d0d2', shade: '#5f6690', rim: '#a8bcf0', fog: '#1f2a48', cast: 0.6, dir: HIGH, floor: '#a89690', scene: '#74728e', deep: '#12203c', sky: '#4c6492', lamps: 1, windows: 1 },
    { at: 600, light: '#c4cee0', shade: '#52629a', rim: '#9cc4ff', fog: '#15243f', cast: 0.6, dir: HIGH, floor: '#7082b6', scene: '#5f6a8c', deep: '#0d1a34', sky: '#48689a', lamps: 1.05, windows: 1 },
    { at: 780, light: '#ecd6d0', shade: '#7a769c', rim: '#ffc0a0', fog: '#93788e', cast: 0.5, dir: [0.05, -0.8, -0.5], floor: '#ac9aa4', scene: '#a896a4', deep: '#4e5a7c', sky: '#eeaea0', lamps: 0.7, windows: 0.8 },
    { at: 900, light: '#fff0c4', shade: '#aa8690', rim: '#ffe4a0', fog: '#ffc288', cast: 0.55, dir: EAST, floor: '#ffe4ba', scene: '#ffdcb0', deep: '#c08c80', sky: '#ffe8a8', lamps: 0.25, windows: 0.5 },
  ],
};

/** Mood values that only the stage's own materials use. Shared by reference, like `atmosphere`. */
export class Hours {
  readonly uFloor = { value: new Color() };
  readonly uScene = { value: new Color() };
  readonly uDeep = { value: new Color() };
  readonly uSky = { value: new Color() };
  readonly uWindows = { value: 0 };
  lamps = 1;
  private readonly keys: readonly Hour[];

  constructor(stage: StageId) {
    this.keys = HOURS[stage];
  }

  set(clock: number): void {
    const keys = this.keys;
    const last = keys.length - 1;
    const c = Math.max(0, Math.min(keys[last].at, clock));
    let i = 0;
    while (i < last - 1 && c > keys[i + 1].at) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const t = (c - a.at) / (b.at - a.at);
    setMood(a, b, t);
    mix(this.uFloor.value, a.floor, b.floor, t);
    mix(this.uScene.value, a.scene, b.scene, t);
    mix(this.uDeep.value, a.deep, b.deep, t);
    mix(this.uSky.value, a.sky, b.sky, t);
    this.uWindows.value = a.windows + (b.windows - a.windows) * t;
    this.lamps = a.lamps + (b.lamps - a.lamps) * t;
  }
}

const to = new Color();
const mix = (out: Color, a: string, b: string, t: number): void => { out.set(a).lerp(to.set(b), t); };
