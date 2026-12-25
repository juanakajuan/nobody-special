/** The audio bench: a button for everything, and offline renders for `tools/audio-render.mjs`. */
import type { Part } from '../src/audio/arrange';
import { Conductor } from '../src/audio/conductor';
import { AudioDirector, type MusicMode } from '../src/audio/director';
import type { SampleId } from '../src/audio/manifest';
import { Mixer } from '../src/audio/mixer';
import type { PieceId } from '../src/audio/pieces';
import { CASTS, CUES, UI_SOUNDS, type CueId, type Recipe } from '../src/audio/recipes';
import { SampleBank, SAMPLE_IDS } from '../src/audio/samples';
import { Voices } from '../src/audio/voices';
import { GEAR_IDS, POWER_IDS, STAGE_IDS, type HeroId, type StageId } from '../src/sim/types';
import { STEP, World } from '../src/sim/world';
import { think } from './bot';

const url = (id: SampleId): string => `/audio/${id}.mp3`;

// ---- offline ---------------------------------------------------------------

/** 16-bit stereo WAV as base64. Returns the true peak before rounding too. */
function wav(b: AudioBuffer): { peak: number; data: string } {
  const l = b.getChannelData(0);
  const r = b.getChannelData(1);
  const out = new DataView(new ArrayBuffer(44 + l.length * 4));
  const text = (at: number, s: string): void => { for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); out.setUint32(4, 36 + l.length * 4, true); text(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true);
  out.setUint32(24, b.sampleRate, true); out.setUint32(28, b.sampleRate * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); text(36, 'data'); out.setUint32(40, l.length * 4, true);
  let peak = 0;
  for (let i = 0; i < l.length; i++) {
    peak = Math.max(peak, Math.abs(l[i]!), Math.abs(r[i]!));
    out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i]!)) * 32767, true);
    out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i]!)) * 32767, true);
  }
  const bytes = new Uint8Array(out.buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { peak, data: btoa(s) };
}
const RATE = 44100;

async function theme(id: PieceId, level: number, boss: boolean, seconds: number, solo: Part | null): Promise<{ peak: number; data: string }> {
  const ctx = new OfflineAudioContext(2, seconds * RATE, RATE);
  const mix = new Mixer(ctx);
  const bank = new SampleBank(ctx, url);
  await bank.ready;
  mix.volumes(1, 1, 1);
  const c = new Conductor(mix, bank);
  c.level = level;
  c.solo = solo;
  c.play(id, 0);
  c.boss(boss);
  c.pump(seconds);
  return wav(await ctx.startRendering());
}
/** Every recipe in a row, one a second, for level checks. */
async function sounds(): Promise<{ peak: number; data: string; names: string[] }> {
  const all: [string, Recipe][] = [...Object.entries(CASTS).map(([k, r]): [string, Recipe] => [`cast ${k}`, r]), ...Object.entries(CUES).map(([k, r]): [string, Recipe] => [k, r]), ...Object.entries(UI_SOUNDS).map(([k, r]): [string, Recipe] => [`ui ${k}`, r])];
  const gap = 2.5;
  const ctx = new OfflineAudioContext(2, all.length * gap * RATE, RATE);
  const mix = new Mixer(ctx);
  const bank = new SampleBank(ctx, url);
  await bank.ready;
  mix.volumes(1, 1, 1);
  const v = new Voices(mix, bank);
  all.forEach(([, r], i) => { if (i > 0) void ctx.suspend(i * gap).then(() => { v.play(r); void ctx.resume(); }); else v.play(r); });
  return { ...wav(await ctx.startRendering()), names: all.map(([n]) => n) };
}

interface RunLog { t: number; voices: number; music: number; level: number; where: string; cover: boolean; enemies: number }
/** A real night played by the bot, rendered through the real director, `skip` seconds in. */
async function run(stage: StageId, hero: HeroId, skip: number, seconds: number, seed: number, rate = RATE): Promise<{ peak: number; data: string; log: RunLog[]; counts: Record<string, number>; stats: Voices['stats'] | null; ms: number }> {
  const ctx = new OfflineAudioContext(2, seconds * rate, rate);
  const d = new AudioDirector(() => ctx, url);
  d.setVolumes(1, 1, 1);
  d.unlock();
  await d.ready();
  d.music('run', stage);
  const w = new World({ hero, stage, seed, rank: 0, meta: { maxHp: 900, regen: 20 }, daily: false, powers: POWER_IDS, gear: GEAR_IDS });
  const mem = { a: 0, t: 0, x: 0, y: 0 };
  const bot = { mask: true, skill: 0.8 };
  const choices = (): void => {
    if (w.phase === 'draft') w.choose(Math.max(0, w.draft.findIndex((c) => c.type === 'power')));
    else if (w.phase === 'favour') w.chooseFavour(0);
    else if (w.phase === 'chest') w.closeChest();
  };
  while (w.time < skip && w.phase !== 'won' && w.phase !== 'lost') { if (w.phase === 'play') w.step(think(w, bot, mem)); else choices(); w.events.length = 0; }
  const log: RunLog[] = [];
  const counts: Record<string, number> = {};
  let spent = 0;
  let next = 0;
  const frame = (t: number): void => {
    if (w.phase === 'play') w.step(think(w, bot, mem)); else choices();
    const t0 = performance.now();
    for (const e of w.events) {
      const key = e.t === 'mask' ? `mask ${e.to}${e.blown ? ' blown' : ''}` : e.t === 'wave' ? `wave ${e.kind}` : e.t;
      counts[key] = (counts[key] ?? 0) + 1;
      d.handle(e, w);
    }
    w.events.length = 0;
    d.frame(w, STEP, false);
    spent += performance.now() - t0;
    if (t >= next) { next += 0.25; const s = d.inspect(); if (s) log.push({ t, voices: s.voices, music: s.music, level: s.level, where: s.where, cover: w.hero.identity === 'cover', enemies: w.enemies.n }); }
  };
  const tick = (i: number): void => {
    const t = (i * STEP);
    if (t >= seconds - 0.01) return;
    void ctx.suspend(t).then(() => { frame(t); tick(i + 1); void ctx.resume(); });
  };
  frame(0);
  tick(1);
  const sound = await ctx.startRendering();
  // A whole night is only for counting voices, not for keeping.
  const out = seconds > 200 ? { peak: 0.5, data: '' } : wav(sound);
  return { ...out, log, counts, stats: d.inspect()?.stats ?? null, ms: spent / (seconds / STEP) };
}
declare global { interface Window { bench: { theme: typeof theme; run: typeof run; sounds: typeof sounds } } }
window.bench = { theme, run, sounds };

// ---- buttons ---------------------------------------------------------------

const live = new AudioDirector(undefined, url);
const root = document.getElementById('ui')!;
const now = document.getElementById('now')!;
let ctx: AudioContext | null = null;
let raw: { bank: SampleBank; voices: Voices } | null = null;
const bench = (): { bank: SampleBank; voices: Voices } => {
  ctx ??= new AudioContext();
  if (!raw) { const mix = new Mixer(ctx); mix.volumes(0.8, 0.8, 0.8); const bank = new SampleBank(ctx, url); raw = { bank, voices: new Voices(mix, bank) }; }
  void ctx.resume();
  return raw;
};
function group(title: string, items: readonly (readonly [string, () => void])[]): void {
  const h = document.createElement('h2');
  h.textContent = title;
  root.append(h);
  for (const [name, f] of items) { const b = document.createElement('button'); b.textContent = name; b.onclick = f; root.append(b); }
}
const shot = (r: Recipe): void => { const b = bench(); void b.bank.ready.then(() => b.voices.play(r)); };
let level = 2;
let boss = false;
const apply = (): void => live.force(level, boss);
const mode = (m: MusicMode, stage?: StageId): void => { live.unlock(); live.music(m, stage); void live.ready().then(apply); };
group('Music', [['title', () => mode('title')], ...STAGE_IDS.map((s): readonly [string, () => void] => [s, () => mode('run', s)]), ['won', () => mode('won')], ['lost', () => mode('lost')], ['off', () => mode('off')]]);
group('Intensity', [...[0, 1, 2, 3, 4].map((n): readonly [string, () => void] => [String(n), () => { level = n; apply(); }]), ['boss on', () => { boss = true; apply(); }], ['boss off', () => { boss = false; apply(); }]]);
const hero: HeroId = 'courier';
let demo: World | null = null;
group('A night played by the bot, from the fourth minute', STAGE_IDS.map((s): readonly [string, () => void] => [s, () => {
  mode('run', s);
  const w = new World({ hero, stage: s, seed: 5, rank: 0, meta: { maxHp: 900, regen: 20 }, daily: false, powers: POWER_IDS, gear: GEAR_IDS });
  const mem = { a: 0, t: 0, x: 0, y: 0 };
  demo = w;
  const go = (): void => { if (w.phase === 'play') w.step(think(w, { mask: true, skill: 0.8 }, mem)); else if (w.phase === 'draft') w.choose(0); else if (w.phase === 'favour') w.chooseFavour(0); else if (w.phase === 'chest') w.closeChest(); };
  while (w.time < 240) { go(); w.events.length = 0; }
  let last = performance.now();
  const loop = (t: number): void => {
    if (demo !== w) return;
    for (let n = Math.min(4, Math.round((t - last) / 1000 / STEP)); n > 0; n--) go();
    for (const e of w.events) live.handle(e, w);
    w.events.length = 0;
    live.frame(w, Math.min(0.1, (t - last) / 1000), false);
    last = t;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}]).concat([['stop', () => { demo = null; mode('off'); live.frame(null, 0, false); }]]));
group('Interface', (Object.keys(UI_SOUNDS) as (keyof typeof UI_SOUNDS)[]).map((k) => [k, () => { live.unlock(); live.ui(k); }]));
group('Powers', POWER_IDS.map((k) => [k, () => shot(CASTS[k])]));
group('Moments', (Object.keys(CUES) as CueId[]).map((k) => [k, () => shot(CUES[k])]));
group('Raw samples', SAMPLE_IDS.map((k) => [k, () => shot({ layers: [{ s: k, v: 0.8 }], group: 'ui', every: 0, pri: 4, clean: true })]));
setInterval(() => {
  if (!demo) live.frame(null, 0.1, false);
  const s = live.inspect();
  if (s) now.textContent = `${s.where}   level ${s.level}   effects ${s.voices}   band ${s.music}   peak ${s.stats.peak}   files missing ${s.failed}`;
}, 100);

document.title = 'ready';
