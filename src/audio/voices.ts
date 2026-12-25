import type { Mixer } from './mixer';
import { GROUPS, type Group, type Layer, type Recipe } from './recipes';
import type { SampleBank } from './samples';

/** Effects never use more than this many sounds at once, music not included. */
export const MAX_VOICES = 30;

interface Live { readonly src: AudioScheduledSourceNode; readonly gain: GainNode; readonly group: Group; readonly pri: number; readonly start: number; readonly end: number }
export interface Shot { readonly pan?: number; readonly gain?: number; readonly rate?: number; /** Audio clock time. Defaults to now. */ readonly at?: number }

/** Plays recipes within a fixed budget. */
export class Voices {
  private readonly live: Live[] = [];
  private readonly last = new Map<Recipe, number>();
  private readonly groups: Record<Group, number> = { cast: 0, hit: 0, kill: 0, pickup: 0, world: 0, hostile: 0, big: 0, ui: 0, pulse: 0 };
  private seed = 77;
  /** Totals, for the audio test page. */
  readonly stats = { played: 0, cooled: 0, full: 0, stolen: 0, peak: 0, /** Priority 3 and up, turned away. Should stay at zero. */ missed: 0, refused: { cast: 0, hit: 0, kill: 0, pickup: 0, world: 0, hostile: 0, big: 0, ui: 0, pulse: 0 } satisfies Record<Group, number> };

  constructor(private readonly mix: Mixer, private readonly bank: SampleBank) {}

  get count(): number { return this.live.length; }

  play(r: Recipe, shot: Shot = {}): boolean {
    const now = this.mix.ctx.currentTime;
    const at = Math.max(now, shot.at ?? now);
    if (at - (this.last.get(r) ?? -9) < r.every) { this.stats.cooled++; return false; }
    this.sweep(now);
    const need = r.layers.length;
    if (this.groups[r.group] + need > GROUPS[r.group] && !this.steal(r.group, r.pri, need, now)) { this.refuse(r); return false; }
    while (this.live.length + need > MAX_VOICES) if (!this.drop(this.weakest(r.pri), now)) { this.refuse(r); return false; }
    this.last.set(r, at);
    const loose = r.loose ? 2 ** (((this.random() * 2 - 1) * r.loose) / 12) : 1;
    const vary = r.loose ? 0.88 + 0.24 * this.random() : 1;
    const bus = this.mix.bus(shot.pan ?? 0, r.clean === true);
    for (const l of r.layers) this.voice(l, r, at, (shot.rate ?? 1) * loose, (shot.gain ?? 1) * vary, bus);
    if (r.duck) this.mix.duck(r.duck[0], r.duck[1]);
    this.stats.played++;
    this.stats.peak = Math.max(this.stats.peak, this.live.length);
    return true;
  }
  /** Lets everything that belongs to the world fall silent. */
  quiet(): void {
    const now = this.mix.ctx.currentTime;
    for (let i = this.live.length - 1; i >= 0; i--) if (this.live[i]!.group !== 'ui') this.drop(i, now);
  }

  private voice(l: Layer, r: Recipe, at: number, rate: number, gain: number, bus: AudioNode): void {
    const { ctx } = this.mix;
    const start = at + (l.at ?? 0);
    const g = ctx.createGain();
    let src: AudioScheduledSourceNode;
    let end: number;
    if ('tone' in l) {
      const o = ctx.createOscillator();
      o.type = l.wave;
      o.frequency.setValueAtTime(l.tone[0] * rate, start);
      o.frequency.exponentialRampToValueAtTime(l.tone[1] * rate, start + l.dur);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(l.v * gain, start + 0.004);
      g.gain.setTargetAtTime(0, start + l.dur * 0.35, l.dur * 0.22);
      end = start + l.dur * 1.6;
      src = o;
      o.start(start);
      o.stop(end);
    } else {
      const id = typeof l.s === 'string' ? l.s : l.s[Math.floor(this.random() * l.s.length)]!;
      const s = this.bank.get(id);
      if (!s) return;
      const b = ctx.createBufferSource();
      b.buffer = s.buffer;
      const speed = (l.rate ?? 1) * rate;
      b.playbackRate.value = speed;
      const full = (s.buffer.duration - s.onset) / speed;
      g.gain.setValueAtTime(l.v * gain, start);
      end = start + full;
      if (l.cut !== undefined && l.cut < full) { g.gain.setTargetAtTime(0, start + l.cut * 0.6, l.cut * 0.16); end = start + l.cut * 1.5; }
      src = b;
      b.start(start, s.onset);
      if (end < start + full) b.stop(end);
    }
    let node: AudioNode = src;
    for (const [type, hz] of [['lowpass', l.lp], ['highpass', 'hp' in l ? l.hp : undefined]] as const) {
      if (hz === undefined) continue;
      const f = ctx.createBiquadFilter();
      f.type = type; f.frequency.value = this.mix.within(hz); f.Q.value = 0.5;
      node = node.connect(f);
    }
    node.connect(g).connect(bus);
    const v: Live = { src, gain: g, group: r.group, pri: r.pri, start, end };
    this.live.push(v);
    this.groups[r.group]++;
    src.onended = () => { src.disconnect(); g.disconnect(); };
  }
  private refuse(r: Recipe): void { this.stats.full++; this.stats.refused[r.group]++; if (r.pri >= 3) this.stats.missed++; }
  private sweep(now: number): void {
    for (let i = this.live.length - 1; i >= 0; i--) if (this.live[i]!.end <= now) this.forget(i);
  }
  private forget(i: number): void {
    const v = this.live[i]!;
    this.groups[v.group]--;
    const tail = this.live.pop()!;
    if (tail !== v) this.live[i] = tail;
  }
  private drop(i: number, now: number): boolean {
    const v = this.live[i];
    if (!v) return false;
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(0, now, 0.008);
    // One that has not started yet may refuse an earlier stop time in old browsers; the gain is already closing.
    try { v.src.stop(Math.max(now, v.start) + 0.05); } catch { /* already stopped */ }
    this.forget(i);
    this.stats.stolen++;
    return true;
  }
  /** The oldest voice of the lowest priority under `pri`, or -1. */
  private weakest(pri: number, group?: Group): number {
    let best = -1;
    for (let i = 0; i < this.live.length; i++) {
      const v = this.live[i]!;
      if (v.pri >= pri || (group && v.group !== group)) continue;
      const b = this.live[best];
      if (!b || v.pri < b.pri || (v.pri === b.pri && v.start < b.start)) best = i;
    }
    return best;
  }
  private steal(group: Group, pri: number, need: number, now: number): boolean {
    // Big moments may always replace an older one of their own kind.
    const reach = group === 'big' || group === 'ui' ? pri + 1 : pri;
    while (this.groups[group] + need > GROUPS[group]) if (!this.drop(this.weakest(reach, group), now)) return false;
    return true;
  }
  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2 ** 32;
  }
}
