import type { UiSound } from '../app/api';
import { ENEMIES } from '../sim/data/enemies';
import { ZONE_KINDS, type PropId, type ShotKind, type SimEvent, type StageId } from '../sim/types';
import { NIGHT, type World } from '../sim/world';
import { Conductor } from './conductor';
import type { SampleId } from './manifest';
import { Mixer, OPEN_HZ } from './mixer';
import type { PieceId } from './pieces';
import { CASTS, CUES, LANDINGS, UI_SOUNDS, type CueId } from './recipes';
import { SampleBank } from './samples';
import { Voices, type Shot } from './voices';

export type MusicMode = 'title' | 'run' | 'won' | 'lost' | 'off';
interface Rig { readonly ctx: BaseAudioContext; readonly mix: Mixer; readonly bank: SampleBank; readonly voices: Voices; readonly band: Conductor }

const MAJOR = [0, 2, 4, 7, 9] as const;
const MINOR = [0, 3, 5, 7, 10] as const;
/** Up the scale, then a figure that keeps turning over at the top so a long streak sparkles and never shrieks. */
const CLIMB = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 8, 9, 7, 10, 9, 8, 6, 7] as const;
const CLIMB_LOOP = 9;
const KILL_FIGURE = [0, 3, -2, 5, 0, -4, 3, 1] as const;
const METAL: ReadonlySet<PropId> = new Set<PropId>(['lamp', 'scooter', 'vending', 'barrels', 'roadsign', 'copier', 'aircon', 'antenna', 'striker']);
const TELEGRAPHS: ReadonlySet<number> = new Set(ZONE_KINDS.flatMap((k, i) => (k.startsWith('w_') ? [i] : [])));
const SHOT_CUES: Readonly<Partial<Record<ShotKind, CueId>>> = { e_letter: 'letter', e_paper: 'letter', e_key: 'key', e_staple: 'staple', e_light: 'lamp', e_ball: 'lob', e_prize: 'lob', e_brick: 'lob', e_tyre: 'lob' };

const sampleUrl = (id: SampleId): string => `${import.meta.env.BASE_URL}audio/${id}.mp3`;
const openContext = (): BaseAudioContext | null => (typeof AudioContext === 'undefined' ? null : new AudioContext({ latencyHint: 'interactive' }));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const semis = (n: number): number => 2 ** (n / 12);
/** The smallest shift, in semitones, that lands `from` on `to`, any octave. */
const nearest = (from: number, to: number): number => ((to - from) % 12 + 18) % 12 - 6;

/**
 * The only thing the game talks to. Safe to call from the first line of the program: until a gesture unlocks audio it just
 * remembers what should be playing, and if the browser has no audio at all every call does nothing.
 */
export class AudioDirector {
  private rig: Rig | null = null;
  private broken = false;
  private loaded = false;
  private asleep = false;
  private wanted: PieceId | null = null;
  private volume = { master: 0.8, music: 0.6, sfx: 0.8 };
  private timer: ReturnType<typeof setInterval> | null = null;

  private heat = 0.1;
  private kills = 0;
  private killAt = 0;
  private killStep = 0;
  private gems = 0;
  private bigGem = false;
  private gemPan = 0;
  private gemAt = 0;
  private gemStep = 0;
  private gemQuiet = 0;
  private lastStreak = 0;
  private beatAt = 0;
  private covered = false;
  private bosses = 0;

  constructor(private readonly open: () => BaseAudioContext | null = openContext, private readonly url: (id: SampleId) => string = sampleUrl) {}

  /** Call from a click, key or touch. Cheap to call every time. */
  unlock(): void {
    this.guard(() => {
      if (!this.rig && !this.broken) this.build();
      const ctx = this.rig?.ctx;
      if (ctx && 'resume' in ctx && typeof ctx.resume === 'function' && ctx.state !== 'running' && !this.asleep && isLive(ctx)) void ctx.resume().catch(() => undefined);
    });
  }
  setVolumes(master: number, music: number, sfx: number): void {
    this.volume = { master, music, sfx };
    this.guard(() => this.rig?.mix.volumes(master, music, sfx));
  }
  music(mode: MusicMode, stage?: StageId): void {
    const id: PieceId | null = mode === 'off' ? null : mode === 'run' ? stage ?? 'lantern' : mode;
    // A run always starts its song from the top, even when it follows another in the same district.
    if (mode === 'run') { this.heat = 0.06; this.bosses = 0; this.covered = false; }
    this.wanted = id;
    this.guard(() => {
      const r = this.rig;
      if (!r || !this.loaded) return;
      const from = r.band.playing;
      if (from === id && mode !== 'run') return;
      if (from === id) r.band.play(null, 0.4);
      r.band.level = mode === 'run' ? 0 : 3;
      r.band.play(id, mode === 'won' || mode === 'lost' ? 0.3 : 0.7);
      r.mix.muffle(OPEN_HZ, 1, 0.1);
      if (mode === 'won') this.cue('dawn');
      if (mode === 'lost') this.cue('defeat');
    });
  }
  suspend(on: boolean): void {
    this.asleep = on;
    this.guard(() => {
      const ctx = this.rig?.ctx;
      if (ctx && isLive(ctx)) void (on ? ctx.suspend() : ctx.resume()).catch(() => undefined);
    });
  }
  ui(name: UiSound): void {
    this.guard(() => this.rig?.voices.play(UI_SOUNDS[name]));
  }

  /** Once per rendered frame, after the frame's events. `w` is null on menus. */
  frame(w: World | null, dt: number, paused: boolean): void {
    this.guard(() => {
      const r = this.rig;
      if (!r) return;
      this.mood(r, w, paused);
      if (w && !paused && w.phase === 'play') {
        this.temper(r, w, dt);
        this.flushKills(r);
        this.flushGems(r);
        this.pulse(r, w);
        this.telegraphs(r, w);
      } else { this.kills = 0; this.gems = 0; }
      r.band.pump(HORIZON);
    });
  }

  handle(e: SimEvent, w: World): void {
    this.guard(() => { if (this.rig) this.route(this.rig, e, w); });
  }

  /** For the test page. */
  inspect(): { voices: number; music: number; level: number; where: string; stats: Voices['stats']; failed: number } | null {
    const r = this.rig;
    return r ? { voices: r.voices.count, music: r.band.voices, level: r.band.level, where: r.band.where, stats: r.voices.stats, failed: r.bank.failed } : null;
  }
  /** For the test page: settles when every sample has loaded. */
  ready(): Promise<void> { return this.rig?.bank.ready ?? Promise.resolve(); }
  /** For the test page: pins the intensity, 0 to 4, or plays the boss section. */
  force(level: number, boss: boolean): void { if (this.rig) { this.rig.band.level = level; this.rig.band.boss(boss); } }

  // ---- set-up --------------------------------------------------------------

  private build(): void {
    const ctx = this.open();
    if (!ctx) { this.broken = true; return; }
    const mix = new Mixer(ctx);
    const bank = new SampleBank(ctx, this.url);
    this.rig = { ctx, mix, bank, voices: new Voices(mix, bank), band: new Conductor(mix, bank) };
    mix.volumes(this.volume.master, this.volume.music, this.volume.sfx);
    void bank.ready.then(() => this.guard(() => {
      this.loaded = true;
      const band = this.rig?.band;
      if (!band || !this.wanted) return;
      band.level = this.wanted === 'title' || this.wanted === 'won' || this.wanted === 'lost' ? 3 : 0;
      band.play(this.wanted, 0.1);
    }));
    // Frames stop when the tab is hidden and timers slow to one a second, so look much further ahead then.
    if (isLive(ctx) && typeof document !== 'undefined') this.timer = setInterval(() => this.guard(() => { if (!this.asleep) this.rig?.band.pump(document.hidden ? 2.6 : HORIZON); }), 90);
  }
  /** Sound must never stop the game. One failure and audio goes quiet for good. */
  private guard(f: () => void): void {
    if (this.broken) return;
    try { f(); } catch (err) {
      this.broken = true;
      if (this.timer !== null) clearInterval(this.timer);
      console.warn('audio switched off:', err);
    }
  }

  // ---- every frame ---------------------------------------------------------

  /** Where the listener stands: in the street, behind a coat collar, or outside the room. */
  private mood(r: Rig, w: World | null, paused: boolean): void {
    if (!w || w.phase === 'won' || w.phase === 'lost') { r.mix.muffle(OPEN_HZ, 1, 0.15); return; }
    if (paused) { r.mix.muffle(620, 0.5, 0.08); return; }
    if (w.phase !== 'play') { r.mix.muffle(1900, 0.7, 0.12); return; }
    // The closer they are to placing you, the more of the street leaks back in.
    if (w.hero.identity === 'cover') r.mix.muffle(Math.round(lerp(360, 820, w.hero.suspicion ** 2) / 60) * 60, 0.72, 0.16);
    else r.mix.muffle(OPEN_HZ, 1, 0.018);
  }
  /** How hot the night is, from the clock, the crowd, your health and bosses. Rises quickly, cools slowly. */
  private temper(r: Rig, w: World, dt: number): void {
    const night = Math.min(1, w.clock / NIGHT);
    const crowd = Math.min(1, w.enemies.n / (45 + 190 * night));
    const hurt = 1 - w.hero.hp / Math.max(1, w.stats.maxHp);
    const goal = Math.min(1, 0.04 + 0.5 * night ** 0.7 + 0.42 * crowd * (0.35 + 0.65 * Math.min(1, w.clock / 150)) + 0.12 * hurt + (w.endless ? 0.2 : 0));
    this.heat += (goal - this.heat) * (1 - Math.exp(-dt / (goal > this.heat ? 5 : 14)));
    const steps = [0.17, 0.36, 0.55, 0.74] as const;
    const at = r.band.level;
    // A step up needs the line crossed; a step down needs it clearly lost, so layers do not flicker.
    if (at < 4 && this.heat > steps[at]!) r.band.level = at + 1;
    else if (at > 0 && this.heat < steps[at - 1]! - 0.07) r.band.level = at - 1;
    const n = w.bosses.length;
    if (n !== this.bosses) {
      this.bosses = n;
      r.band.boss(n > 0);
      if (n === 0) r.band.lift(0);
    }
    const lead = w.bosses[0];
    if (lead && lead.phase === 2 && ENEMIES[lead.id].boss === 'finale') r.band.lift(2);
  }
  /** Kills land on a fine grid of the music, so a massacre becomes a drum fill. */
  private flushKills(r: Rig): void {
    if (this.kills === 0) return;
    const now = r.ctx.currentTime;
    const slot = r.band.beat / 8;
    if (now < this.killAt - 0.02) { this.kills = Math.min(this.kills, 12); return; }
    if (now - this.killAt > 0.35) this.killStep = 0;
    const many = this.kills >= 4;
    const at = this.killStep === 0 ? now : r.band.grid(8);
    const tired = Math.max(0.55, 1 - this.killStep * 0.025);
    const rate = semis(KILL_FIGURE[this.killStep % KILL_FIGURE.length]! + (many ? -3 : 0));
    r.voices.play(CUES[many ? 'killMany' : 'kill'], { at, gain: tired * (many ? 1 : 0.85 + 0.05 * this.kills), rate });
    this.killStep++;
    this.killAt = at + slot * (many ? 2 : 1);
    this.kills = 0;
  }
  private flushGems(r: Rig): void {
    if (this.gems === 0) return;
    const now = r.ctx.currentTime;
    if (now < this.gemAt - 0.015) { this.gems = Math.min(this.gems, 3); return; }
    if (now > this.gemQuiet) this.gemStep = 0;
    const i = this.gemStep < CLIMB.length ? this.gemStep : CLIMB_LOOP + ((this.gemStep - CLIMB_LOOP) % (CLIMB.length - CLIMB_LOOP));
    const scale = r.band.minor ? MINOR : MAJOR;
    const degree = CLIMB[i]!;
    // The sample sounds at E. Start near the tonic an octave below and climb two octaves.
    const note = nearest(4, r.band.tonic) - 12 + scale[degree % 5]! + 12 * Math.floor(degree / 5);
    const at = this.gemStep === 0 ? now : r.band.grid(8);
    r.voices.play(CUES[this.bigGem ? 'gemBig' : 'gem'], { at, rate: semis(note), pan: this.gemPan, gain: Math.max(0.5, 1 - this.gemStep * 0.022) });
    this.gemStep++;
    this.gemAt = at + r.band.beat / 8;
    this.gemQuiet = at + 0.6;
    this.gems--; this.bigGem = false;
  }
  /** In cover: your own heart, and then the clock. */
  private pulse(r: Rig, w: World): void {
    const now = r.ctx.currentTime;
    if (w.hero.identity !== 'cover') { this.covered = false; return; }
    if (!this.covered) { this.covered = true; this.beatAt = now + 0.4; }
    if (now + 0.05 < this.beatAt) return;
    const s = Math.min(1, w.hero.suspicion);
    const at = Math.max(now, this.beatAt);
    const gap = lerp(0.92, 0.3, s ** 0.85);
    r.voices.play(CUES.heart, { at, gain: 0.6 + 0.4 * s, rate: 1 + 0.22 * s });
    if (s > 0.4) r.voices.play(CUES.tick, { at: at + gap / 2, gain: (s - 0.3) * 1.3, rate: 0.9 + 0.35 * s });
    this.beatAt = at + gap;
  }
  /** Ground warnings have no event of their own: listen for ones that have only just appeared near you. */
  private telegraphs(r: Rig, w: World): void {
    const z = w.zones;
    for (let i = 0; i < z.n; i++) {
      if (z.t[i]! > 0.05 || !TELEGRAPHS.has(z.kind[i]!) || z.dead[i]) continue;
      const dx = z.x[i]! - w.hero.x;
      const dy = z.y[i]! - w.hero.y;
      const d = Math.hypot(dx, dy);
      if (d < 12) { r.voices.play(CUES.telegraph, { pan: dx / 12, gain: 1.15 - d / 18 }); return; }
    }
  }

  // ---- events --------------------------------------------------------------

  private cue(id: CueId, shot?: Shot): void { this.rig?.voices.play(CUES[id], shot); }
  /** Pitch shift that puts a sample whose key is `from` on the song's tonic or fifth, whichever is closer. */
  private inKey(r: Rig, from: number): number {
    const t = r.band.tonic;
    const a = nearest(from, t);
    const b = nearest(from, (t + 7) % 12);
    return semis(Math.abs(a) <= Math.abs(b) ? a : b);
  }

  private route(r: Rig, e: SimEvent, w: World): void {
    const pan = (x: number): number => Math.max(-1, Math.min(1, (x - w.hero.x) / 13));
    const far = (x: number, y: number): number => Math.max(0.45, 1 - Math.max(0, Math.hypot(x - w.hero.x, y - w.hero.y) - 6) / 22);
    switch (e.t) {
      case 'hit':
        if (ENEMIES[e.enemy].boss) this.cue('bossHit', { pan: pan(e.x) });
        else if (e.crit) this.cue('crit', { pan: pan(e.x) });
        else if (e.dmg > 6) this.cue('hit', { pan: pan(e.x) });
        return;
      case 'kill':
        if (ENEMIES[e.enemy].boss) return; // `bossDown` speaks for it
        if (e.elite || e.enemy === 'enforcer') this.cue('killElite', { pan: pan(e.x) });
        else this.kills++;
        return;
      case 'cast':
        r.voices.play(CASTS[e.power], { rate: (e.evolved ? 0.88 : 1) * (e.ambush ? 1.12 : 1), gain: e.ambush ? 1.3 : e.evolved ? 1.12 : 1, pan: 0.35 * Math.cos(e.angle) });
        return;
      case 'pulse':
        if (e.style === 'halt') this.cue('halt', { pan: pan(e.x) });
        else if (e.style === 'gravity') this.cue('gravity', { pan: pan(e.x) });
        else if (e.style === 'generic' && !w.hero.shield && w.hero.invuln > 0.45 && w.powers.some((p) => p.id === 'forcefield')) this.cue('shield');
        return;
      case 'chain': case 'cone': case 'slash':
        return; // their `cast` already spoke
      case 'land': {
        const l = LANDINGS[e.shot];
        if (l) r.voices.play(l, { pan: pan(e.x), gain: far(e.x, e.y) });
        return;
      }
      case 'pickup':
        this.pickup(e.kind, e.streak, pan(e.x));
        return;
      case 'heroHurt':
        this.cue('hurt', { gain: Math.min(1.15, 0.8 + e.dmg / 60) });
        return;
      case 'heal':
        if (e.amount >= 3) this.cue('heal');
        return;
      case 'mask':
        this.mask(r, e.to === 'cover', e.blown, e.banked);
        return;
      case 'coverReady':
        this.cue('coverReady', { rate: this.inKey(r, 2) });
        if (w.hero.def.id === 'cat') this.cue('meow', { gain: 0.5 });
        return;
      case 'spotted':
        this.cue('spotted', { pan: pan(e.x) });
        return;
      case 'levelUp':
        this.cue('levelUp', { rate: this.inKey(r, 6) });
        return;
      case 'evolve':
        this.cue('evolve');
        return;
      case 'enemyShot': {
        const c = SHOT_CUES[e.shot];
        if (c) this.cue(c, { pan: pan(e.x), gain: far(e.x, e.y) });
        return;
      }
      case 'blast':
        this.cue(w.bosses.length > 0 ? 'bossBlast' : 'blast', { pan: pan(e.x), gain: far(e.x, e.y) });
        return;
      case 'propBreak':
        this.cue(e.prop === 'car' || e.prop === 'van' ? 'propCar' : METAL.has(e.prop) ? 'propMetal' : 'propWood', { pan: pan(e.x), gain: far(e.x, e.y) });
        return;
      case 'bossIn':
        this.cue('bossIn', { pan: pan(e.x) * 0.5 });
        return;
      case 'bossDown':
        this.cue('bossDown', { gain: e.final ? 1.1 : 0.9 });
        r.band.rest(4);
        return;
      case 'bossMove':
        this.cue('bossMove', { rate: 0.88 + 0.06 * (e.move.length % 6) });
        return;
      case 'call':
        if (e.phase === 'start') { this.cue('callStart'); if (e.call === 'cattree') this.cue('meow', { at: r.ctx.currentTime + 0.5, pan: pan(e.x) }); } else {
          this.cue(e.phase === 'won' ? 'callWon' : 'callLost');
          if (e.phase === 'won' && e.call === 'cattree') this.cue('meow', { at: r.ctx.currentTime + 0.6 });
        }
        return;
      case 'wave':
        if (e.kind === 'swarm' || e.kind === 'ring') this.cue('swarm');
        else if (e.kind === 'elite') this.cue('elite');
        return;
      case 'revive':
        this.cue('revive');
        r.band.slam();
        return;
      case 'end':
        r.voices.quiet();
        return;
      default: {
        const never: never = e;
        return never;
      }
    }
  }
  private pickup(kind: Extract<SimEvent, { t: 'pickup' }>['kind'], streak: number, pan: number): void {
    switch (kind) {
      case 'xp1': case 'xp2': case 'xp3':
        if (streak <= this.lastStreak) this.gemStep = 0;
        this.lastStreak = streak;
        this.gems++; this.gemPan = pan;
        if (kind === 'xp3') this.bigGem = true;
        return;
      case 'coin': this.cue('coin', { pan }); return;
      case 'cash': this.cue('cash', { pan }); return;
      case 'food': this.cue('food'); return;
      case 'coffee': this.cue('coffee'); return;
      case 'magnet': this.cue('magnet'); return;
      case 'chest': this.cue('chest'); return;
      default: { const never: never = kind; return never; }
    }
  }
  /** The signature. Off: the door closes on the street. On: it flies open and the band lands on the next beat. */
  private mask(r: Rig, cover: boolean, blown: boolean, banked: number): void {
    if (cover) {
      r.band.hush();
      this.cue('cover');
      return;
    }
    r.mix.muffle(OPEN_HZ, 1, 0.012);
    if (blown) {
      this.cue('blown');
      r.band.stumble(2);
      return;
    }
    this.cue('reveal', { gain: Math.min(1.1, 0.85 + banked * 0.012) });
    r.band.slam();
  }
}

/** Seconds scheduled ahead while frames are running. Long enough to ride out a slow frame, short enough for the band to react. */
const HORIZON = 0.2;
const isLive = (ctx: BaseAudioContext): ctx is AudioContext => typeof AudioContext !== 'undefined' && ctx instanceof AudioContext;
