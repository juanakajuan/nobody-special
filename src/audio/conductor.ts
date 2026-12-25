import { brassHit, MAX_LEVEL, PART_FROM, piece, playBar, type BandEvent, type Part, type Piece } from './arrange';
import { Band } from './band';
import type { SampleId } from './manifest';
import type { Mixer } from './mixer';
import type { PieceId, Turn } from './pieces';
import type { SampleBank } from './samples';
import { chordAt, type Chord } from './theory';

interface Due { readonly time: number; readonly beat: number; readonly event: BandEvent; readonly level: number }
interface BarClock { readonly start: number; readonly beat: number; readonly from: number; readonly chords: readonly Chord[]; readonly shift: number }
/** What still plays while you are nobody. */
const QUIET_KIT: ReadonlySet<SampleId> = new Set(['snap', 'swirl', 'hat', 'ride', 'brush', 'click', 'rim']);

/** Reads the scores one bar at a time against the audio clock. */
export class Conductor {
  private song: Piece | null = null;
  private band: Band | null = null;
  private form: readonly Turn[] = [];
  private loop = 0;
  private turn = 0;
  private bar = 0;
  private pass = 0;
  private nextBar = 0;
  private due: Due[] = [];
  private now: BarClock | null = null;
  private coming: BarClock | null = null;
  private fighting = false;
  private cut = false;
  private shift = 0;
  private hushFrom = -1;
  private hushTo = -1;
  private restTo = 0;
  level = 1;
  /** Only this player is heard. For the test page. */
  solo: Part | null = null;

  constructor(private readonly mix: Mixer, private readonly bank: SampleBank) {}

  get playing(): PieceId | null { return this.song?.id ?? null; }
  get voices(): number { return this.band?.voices ?? 0; }
  get where(): string { return this.song ? `${this.song.id} ${this.form[this.turn]?.s ?? ''}${this.bar + 1}` : 'silence'; }
  /** Semitones over C of the current tonic. */
  get tonic(): number { return this.song ? (this.song.src.tonic + (this.now?.shift ?? 0)) % 12 : 2; }
  get minor(): boolean { return this.song?.src.minor ?? true; }

  play(id: PieceId | null, fade = 0.5): void {
    if (id === this.playing) return;
    this.band?.leave(fade);
    this.band = null; this.song = null; this.due = []; this.now = this.coming = null;
    this.fighting = this.cut = false; this.shift = 0; this.hushFrom = this.hushTo = -1; this.restTo = 0;
    if (!id) return;
    const p = piece(id);
    this.song = p;
    this.band = new Band(this.mix, this.bank, p.src.gain, 30 / p.src.bpm);
    this.form = p.src.form; this.loop = p.src.loop;
    this.turn = this.bar = this.pass = 0;
    this.nextBar = this.mix.ctx.currentTime + Math.max(0.08, fade * 0.6);
  }
  /** Swaps to the boss section, or back, at the next bar line. */
  boss(on: boolean): void {
    if (!this.song || on === this.fighting || (on && !this.song.src.boss)) return;
    this.fighting = on; this.cut = true;
  }
  /** Whole-song key change for the last stretch of a finale. Takes effect with the next section. */
  lift(semitones: number): void { this.shift = semitones; }
  /** Going into cover: the band thins to bass and a whisper of drums. */
  hush(): void { this.hushFrom = this.mix.ctx.currentTime; this.hushTo = Infinity; }
  /** Coming out: everyone lands together on the next beat. */
  slam(): void {
    const t = this.grid(1, 0.05);
    this.hushTo = Math.min(this.hushTo, t);
    this.punch(t, 0.9);
  }
  /** Caught: the band stops dead, then shuffles back in. */
  stumble(beats: number): void {
    this.rest(beats);
    this.hushTo = Math.min(this.hushTo, this.restTo);
  }
  /** Silence for a number of beats, then straight back in. */
  rest(beats: number): void { this.restTo = this.grid(1, 0) + beats * (this.now?.beat ?? 0.5); }

  /** The next point on the grid, `per` to a beat. Falls back to `now` when nothing plays. */
  grid(per: number, lead = 0): number {
    const t = this.mix.ctx.currentTime + lead;
    const b = this.coming && this.coming.start <= t ? this.coming : this.now;
    if (!b) return t;
    const step = b.beat / per;
    return Math.max(t, b.start + Math.ceil((t - b.start) / step - 1e-6) * step);
  }
  /** Length of a beat. */
  get beat(): number { return this.now?.beat ?? 0.5; }

  /** Schedules everything up to `horizon` seconds from now. Cheap when there is nothing to do. */
  pump(horizon: number): void {
    if (!this.song || !this.band) return;
    const t = this.mix.ctx.currentTime;
    if (this.nextBar < t - 0.25) { this.nextBar = t + 0.05; this.due = []; } // the tab was asleep: pick up from here
    while (this.nextBar < t + horizon) this.writeBar();
    if (this.coming && this.coming.start <= t) { this.now = this.coming; this.coming = null; }
    let i = 0;
    for (; i < this.due.length && this.due[i]!.time < t + horizon; i++) {
      const d = this.due[i]!;
      if (d.time < t - 0.06 || d.time < this.restTo || !this.wanted(d)) continue;
      this.band.play(d.event, Math.max(t, d.time), d.beat, this.shiftAt(d.time));
    }
    if (i > 0) this.due.splice(0, i);
  }

  private shiftAt(time: number): number { return (this.coming && time >= this.coming.start - 0.02 ? this.coming : this.now)?.shift ?? 0; }
  private wanted(d: Due): boolean {
    const e = d.event;
    if (d.level < PART_FROM[e.part] || (this.solo && this.solo !== e.part)) return false;
    if (d.time < this.hushFrom || d.time >= this.hushTo - 0.03) return true;
    return e.part === 'bass' || (e.kind === 'drum' && QUIET_KIT.has(e.sample));
  }
  private writeBar(): void {
    const { song } = this;
    if (!song) return;
    if (this.cut) {
      this.cut = false;
      const boss = song.src.boss;
      this.form = this.fighting && boss ? boss.form : song.src.form;
      this.loop = this.fighting ? 0 : song.src.loop;
      this.bar = 0;
      this.turn = this.fighting ? 0 : Math.min(this.form.length - 1, 1 + (this.pass * 3) % (this.form.length - 1));
    }
    const turn = this.form[this.turn]!;
    const bpm = this.fighting && song.src.boss ? song.src.boss.bpm : song.src.bpm;
    const beat = 60 / bpm;
    const level = Math.max(0, Math.min(MAX_LEVEL, this.fighting ? Math.max(3, this.level) : this.level));
    const shift = this.bar === 0 || !this.now ? this.shift : (this.coming ?? this.now).shift;
    const { events, chords } = playBar(song, turn, this.bar, this.pass, level);
    if (this.coming) this.now = this.coming;
    const clock: BarClock = { start: this.nextBar, beat, from: this.bar * song.src.beats, chords, shift };
    if (this.now) this.coming = clock; else this.now = clock;
    for (const event of events) this.due.push({ time: this.nextBar + event.at * beat, beat, event, level });
    this.nextBar += song.src.beats * beat;
    if (++this.bar >= (turn.bars ?? 8)) {
      this.bar = 0;
      if (++this.turn >= this.form.length) { this.turn = this.loop; this.pass++; }
    }
  }
  /** Brass, kick and cymbal together on the chord of the moment. */
  private punch(at: number, vel: number): void {
    const b = this.coming && at >= this.coming.start - 0.01 ? this.coming : this.now;
    if (!b || !this.band) return;
    const beat = b.from + (at - b.start) / b.beat;
    for (const e of brassHit(chordAt(b.chords, beat + 0.02), 0, vel)) this.band.play(e, at, b.beat, b.shift);
    for (const [sample, v] of [['kick', 0.95], ['crash', 0.9], ['snare', 0.6]] as const) this.band.play({ kind: 'drum', at: 0, part: 'drums', sample, rate: 1, vel: v * vel }, at, b.beat, 0);
  }
}
