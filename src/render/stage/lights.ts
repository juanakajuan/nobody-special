import { Color, type Vector4 } from 'three';
import { atmosphere, MAX_LIGHTS } from '../atmosphere';

/** How a light behaves over time. */
export type Flicker = 'steady' | 'flame' | 'beacon' | 'fault';

export interface Source {
  x: number;
  z: number;
  r: number;
  strength: number;
  readonly color: Color;
  flicker: Flicker;
  phase: number;
}

/** Slots 0 and 1 of the shared lamps belong to someone else. */
const FIRST = 2;
const SLOTS = MAX_LIGHTS - FIRST;
/** Lights fade to nothing at this distance, so new ones can appear beyond it unseen. */
const RANGE = 33;
const FADE = 6;

/**
 * Keeps every light source near the hero, and each frame gives the closest ones to the shaders. A light that loses its place
 * has already faded out by the time it goes, so nothing pops.
 */
export class Lights {
  private readonly sources: Source[] = [];
  private n = 0;
  private readonly order: number[] = [];
  private readonly dist: number[] = [];
  private readonly slot: number[] = new Array<number>(SLOTS).fill(-1);
  private rebuilt = false;
  private readonly colors = new Map<string, Color>();

  /** Starts the list again. A light that is still in it afterwards keeps its slot. */
  begin(): void {
    this.n = 0;
    this.rebuilt = true;
  }
  add(x: number, z: number, r: number, strength: number, color: string, flicker: Flicker = 'steady'): void {
    let c = this.colors.get(color);
    if (!c) { c = new Color(color); this.colors.set(color, c); }
    let s = this.sources[this.n];
    if (!s) { s = { x, z, r, strength, color: new Color(), flicker, phase: 0 }; this.sources.push(s); }
    s.x = x; s.z = z; s.r = r; s.strength = strength; s.color.copy(c); s.flicker = flicker;
    s.phase = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 6.283;
    this.n++;
  }

  /** `poolAt` and `poolColor` are the ground's own, longer list. */
  update(x: number, z: number, time: number, power: number, poolAt: Vector4[], poolColor: Color[]): void {
    const { order, dist } = this;
    const want = Math.min(this.n, poolAt.length + 1);
    let count = 0;
    for (let i = 0; i < this.n; i++) {
      const s = this.sources[i];
      // The view is wider than it is deep, and reaches further up the screen than down.
      const d = Math.hypot(s.x - x, (s.z - z + 2.5) * 1.15) - s.r * 0.35;
      dist[i] = d;
      if (d > RANGE) continue;
      if (count === want && (want === 0 || dist[order[count - 1]] <= d)) continue;
      let at = count < want ? count++ : count - 1;
      for (; at > 0 && dist[order[at - 1]] > d; at--) order[at] = order[at - 1];
      order[at] = i;
    }
    order.length = count;
    const cut = order.length > poolAt.length ? dist[order[poolAt.length]] : RANGE;
    for (let i = 0; i < poolAt.length; i++) {
      const id = order[i];
      if (id === undefined) { poolAt[i].set(0, 0, 1, 0); continue; }
      const s = this.sources[id];
      poolAt[i].set(s.x, s.z, s.r, s.strength * power * wave(s, time) * fade(cut - dist[id]));
      poolColor[i].copy(s.color);
    }

    // The shared slots: keep a light where it is while it stays among the closest.
    const near = Math.min(SLOTS, order.length);
    const last = order.length > SLOTS ? dist[order[SLOTS]] : RANGE;
    const slot = this.slot;
    if (this.rebuilt) {
      this.rebuilt = false;
      for (let k = 0; k < SLOTS; k++) if (slot[k] >= 0) slot[k] = this.find(atmosphere.uLampAt.value[FIRST + k]);
    }
    for (let k = 0; k < SLOTS; k++) if (slot[k] >= 0 && order.indexOf(slot[k]) >= near) slot[k] = -1;
    for (let k = 0; k < SLOTS; k++) if (order.indexOf(slot[k]) < 0) slot[k] = -1;
    for (let i = 0; i < near; i++) {
      const id = order[i];
      if (slot.indexOf(id) < 0) slot[slot.indexOf(-1)] = id;
    }
    for (let k = 0; k < SLOTS; k++) {
      const at = atmosphere.uLampAt.value[FIRST + k];
      const id = slot[k];
      if (id < 0) { at.w = 0; continue; }
      const s = this.sources[id];
      at.set(s.x, s.z, s.r, s.strength * power * 0.5 * wave(s, time) * fade(last - dist[id]));
      atmosphere.uLampColor.value[FIRST + k].copy(s.color);
    }
  }
  private find(at: Vector4): number {
    for (let i = 0; i < this.n; i++) if (this.sources[i].x === at.x && this.sources[i].z === at.y) return i;
    return -1;
  }
  clear(): void {
    for (let k = FIRST; k < MAX_LIGHTS; k++) atmosphere.uLampAt.value[k].w = 0;
  }
}

const fade = (d: number): number => Math.max(0, Math.min(1, d / FADE));
function wave(s: Source, t: number): number {
  switch (s.flicker) {
    case 'steady': return 1;
    case 'flame': return 0.94 + 0.06 * Math.sin(t * 2.1 + s.phase) + 0.03 * Math.sin(t * 7.3 + s.phase * 3);
    case 'beacon': return 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.6 + s.phase)) ** 3;
    case 'fault': return Math.sin(t * 1.3 + s.phase) > 0.93 && Math.sin(t * 47) > 0 ? 0.35 : 1;
  }
}
