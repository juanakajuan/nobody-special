import type { SampleId } from './manifest';
import { PIECES, type Lane, type PieceId, type PieceSrc, type Turn, type Voice } from './pieces';
import { chordAt, grinds, parseChords, parseLine, type Chord, type Note } from './theory';

/** Which player an event belongs to. The mask and the intensity mute players, not notes. */
export type Part = 'bass' | 'lead' | 'answer' | 'comp' | 'hits' | 'drums';
export const MAX_LEVEL = 4;
/** Intensity at which each player joins. */
export const PART_FROM: Readonly<Record<Part, number>> = { bass: 0, drums: 0, lead: 0, comp: 1, answer: 1, hits: 3 };

interface Timed {
  /** Quarter notes from the bar line, swing and feel included. */
  readonly at: number;
  readonly part: Part;
  readonly vel: number;
}
export interface Pitched extends Timed { readonly kind: 'note'; readonly voice: Voice | 'stab'; readonly midi: number; /** In quarter notes. */ readonly dur: number }
export interface Struck extends Timed { readonly kind: 'drum'; readonly sample: SampleId; readonly rate: number }
export type BandEvent = Pitched | Struck;

interface Section { readonly chords: readonly Chord[]; readonly lead: readonly Note[]; readonly answer: readonly Note[]; readonly bass: readonly Note[] | null }
export interface Piece { readonly id: PieceId; readonly src: PieceSrc; readonly sections: ReadonlyMap<string, Section> }

const cache = new Map<PieceId, Piece>();
export function piece(id: PieceId): Piece {
  const known = cache.get(id);
  if (known) return known;
  const src = PIECES[id];
  const sections = new Map(Object.entries(src.sections).map(([key, s]) => {
    const where = `${id} ${key}`;
    return [key, {
      chords: parseChords(s.chords, src.beats, `${where} chords`),
      lead: parseLine(s.lead[1], src.beats, `${where} lead`),
      answer: parseLine(s.answer[1], src.beats, `${where} answer`),
      bass: typeof s.bass === 'string' ? parseLine(s.bass, src.beats, `${where} bass`) : null,
    }] as const;
  }));
  const made: Piece = { id, src, sections };
  cache.set(id, made);
  return made;
}

/** Repeatable small variation: the same bar on the same pass always plays the same way. */
export function wobble(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** Moves the off-beat eighths later. */
const swung = (beat: number, s: number): number => {
  const whole = Math.floor(beat + 1e-6);
  const f = beat - whole;
  return whole + (f < 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s));
};

const LOW = 28;
const HIGH = 50;
const near = (pc: number, to: number): number => {
  let m = to + ((pc - to) % 12 + 18) % 12 - 6;
  if (m < LOW) m += 12;
  if (m > HIGH) m -= 12;
  return m;
};

/** The bass player: roots where the harmony changes, chord tones between, and a step into whatever comes next. */
function improviseBass(style: 'walk' | 'drive' | 'two' | 'waltz', chords: readonly Chord[], bar: number, beats: number, pass: number, last: number): Note[] {
  const from = bar * beats;
  const out: Note[] = [];
  let at = last;
  const put = (beat: number, dur: number, midi: number, vel: number): void => { out.push({ beat: from + beat, dur: dur * 0.92, midi, vel, triplet: false }); at = midi; };
  const here = chordAt(chords, from);
  const next = chordAt(chords, ((bar + 1) * beats) % (chords.at(-1)!.beat + chords.at(-1)!.dur));
  const { third, fifth } = here.quality;
  const goal = near(next.root, at);
  const step = (): number => {
    if (next.root === here.root) return near((here.root + fifth) % 12, at);
    const side = at > goal ? 1 : -1;
    const wanted = wobble(bar * 31 + pass * 7) < 0.65 ? goal + side : near((next.root + 7) % 12, at);
    return Math.min(HIGH, Math.max(LOW, wanted));
  };
  if (style === 'drive') {
    const root = near(here.root, 33);
    for (let i = 0; i < beats * 2; i++) {
      const b = i / 2;
      const c = chordAt(chords, from + b);
      const r = c === here ? root : near(c.root, 33);
      const tail = i >= beats * 2 - 2;
      const up = i % 8 === 3 || i % 8 === 6;
      put(b, 0.5, tail ? (i % 2 ? step() : r + (r + 7 > HIGH ? 0 : c.quality.fifth)) : up && r + 12 <= HIGH ? r + 12 : r, i % 2 ? 0.56 : 0.74);
    }
    return out;
  }
  if (style === 'two' || style === 'waltz') {
    const root = near(here.root, 36);
    const mid = Math.ceil(beats / 2);
    const other = chordAt(chords, from + mid);
    if (style === 'waltz') {
      put(0, 2, root, 0.86);
      put(2, 1, bar % 2 === 1 ? step() : near((here.root + fifth) % 12, root + 3), 0.66);
      return out;
    }
    put(0, mid, root, 0.86);
    put(mid, beats - mid, other === here ? near((here.root + fifth) % 12, root + 4) : near(other.root, root), 0.74);
    return out;
  }
  for (let b = 0; b < beats; b++) {
    const c = chordAt(chords, from + b);
    const starts = Math.abs(c.beat - (from + b)) < 1e-6;
    if (b === 0 || starts) put(b, 1, near(c.root, b === 0 ? Math.round((at + 38) / 2) : at), 0.88);
    else if (b === beats - 1) put(b, 1, step(), 0.74);
    else {
      const climb = wobble(bar * 13 + pass * 5 + 1) < 0.5;
      const colour = climb ? [third, fifth, 12 + 0, fifth] : [fifth, third, fifth, 0];
      const m = near((here.root + colour[(b - 1) % 4]!) % 12, at + (climb ? 3 : -2));
      put(b, 1, m === at ? near((here.root + fifth) % 12, at) : m, b % 2 ? 0.76 : 0.82);
    }
  }
  return out;
}

const SKINS: ReadonlySet<SampleId> = new Set(['kick', 'snare', 'tom', 'rim', 'brush', 'bongo']);
const cells = (p: string, bar: number): string => { const bars = p.split('|'); return bars[bar % bars.length]!; };
const STRENGTH: Readonly<Record<string, number>> = { X: 1, x: 0.74, o: 0.4 };

/** Everything the band plays in one bar at full intensity. The caller drops what the current level does not need. */
export interface Bar { readonly events: readonly BandEvent[]; readonly chords: readonly Chord[] }
const lastBass = new Map<PieceId, number>();

export function playBar(p: Piece, turn: Turn, bar: number, pass: number, level: number): Bar {
  const { src } = p;
  const s = src.sections[turn.s]!;
  const parsed = p.sections.get(turn.s)!;
  const { beats, swing } = src;
  const from = bar * beats;
  const seed = pass * 4096 + turn.s.charCodeAt(0) * 64 + bar;
  const out: BandEvent[] = [];
  const inBar = (n: Note): boolean => n.beat >= from - 1e-6 && n.beat < from + beats - 1e-6;
  const time = (n: Note): number => (n.triplet ? n.beat - from : swung(n.beat - from, swing));
  let k = 0;
  const feel = (amount: number, lean = 0): number => lean + (wobble(seed * 131 + k++) - 0.5) * amount;
  const tune = (list: readonly Note[], part: 'lead' | 'answer', voice: Voice, vel: number): void => {
    // Low guitar tunes stay where they were written; everything else is moved into a register the instrument sings in.
    const low = Math.min(...list.map((n) => n.midi));
    const lift = voice === 'guitar' ? (low > 66 ? -12 : 0) : low < 57 ? 12 : 0;
    for (const n of list) if (inBar(n)) out.push({ kind: 'note', at: Math.max(0, time(n) + feel(0.03, part === 'lead' ? 0.02 : 0)), part, voice, midi: n.midi + lift, dur: n.dur, vel: n.vel * vel * (0.92 + 0.16 * wobble(seed + k)) });
  };
  const leadVoice = turn.lead ?? s.lead[0];
  const answerVoice = turn.answer ?? s.answer[0];
  if (!turn.vamp) {
    tune(parsed.lead, 'lead', leadVoice, 1);
    tune(parsed.answer, 'answer', answerVoice, 0.72);
  }

  const bassLine = parsed.bass?.filter(inBar) ?? improviseBass(typeof s.bass === 'string' ? 'walk' : s.bass.style, parsed.chords, bar, beats, pass, lastBass.get(p.id) ?? 38);
  if (bassLine.length) lastBass.set(p.id, bassLine.at(-1)!.midi);
  for (const n of bassLine) out.push({ kind: 'note', at: Math.max(0, time(n) + feel(0.016, -0.008)), part: 'bass', voice: 'bass', midi: n.midi, dur: n.dur, vel: n.vel * (0.94 + 0.12 * wobble(seed + k)) });

  // Comping listens: it leaves out any note that would grind against the tune.
  const tunes = turn.vamp ? [] : [...out.filter((e): e is Pitched => e.kind === 'note' && e.part !== 'bass')];
  const held = turn.vamp ? [] : [...parsed.lead, ...parsed.answer].filter((n) => n.beat < from && n.beat + n.dur > from);
  const clear = (midi: number, at: number, dur: number): boolean =>
    !tunes.some((t) => grinds(t.midi, midi) && t.at < at + dur && t.at + t.dur > at) && !held.some((n) => grinds(n.midi, midi) && n.beat + n.dur - from > at);
  const comp = cells(s.comp, bar);
  for (let i = 0; i < comp.length; i++) {
    if (comp[i] === '.') continue;
    const beat = (i / comp.length) * beats;
    // An off-beat stab belongs to the chord it leans into.
    const chord = chordAt(parsed.chords, from + beat);
    const long = s.groove === 'late' || s.groove === 'jam' || s.groove === 'soft';
    const dur = long ? 1.6 : src.comp === 'organ' ? 0.32 : 0.42;
    chord.shell.forEach((midi, j) => {
      if (clear(midi, beat, dur)) out.push({ kind: 'note', at: Math.max(0, swung(beat, swing) + feel(0.02) + j * 0.008), part: 'comp', voice: src.comp, midi, dur, vel: 0.5 });
    });
  }
  const hits = cells(s.hits, bar);
  for (let i = 0; i < hits.length; i++) {
    if (hits[i] === '.') continue;
    const beat = (i / hits.length) * beats;
    out.push(...brassHit(chordAt(parsed.chords, from + beat), swung(beat, swing), 0.62, (m) => clear(m, beat, 0.35)));
  }

  const lastBar = bar === (turn.bars ?? 8) - 1;
  const groove = src.grooves[s.groove]!;
  // A fill takes over the skins. The cymbals, snaps and typewriter keep time through it.
  const lanes: readonly Lane[] = lastBar && level > 0 && src.fill.length ? [...groove.filter((l) => !SKINS.has(l.s)), ...src.fill] : groove;
  for (const lane of lanes) {
    if (level < lane.from || level > (lane.to ?? MAX_LEVEL)) continue;
    const row = cells(lane.p, bar);
    for (let i = 0; i < row.length; i++) {
      const force = STRENGTH[row[i]!];
      if (force === undefined) continue;
      const beat = (i / row.length) * beats;
      const at = Math.max(0, swung(beat, swing) + feel(0.018));
      out.push({ kind: 'drum', at, part: 'drums', sample: lane.s, rate: (lane.rate ?? 1) * (lane.s === 'bongo' && i % 4 > 1 ? 0.78 : lane.s === 'tom' && i > row.length / 2 ? 0.8 : 1) * (0.985 + 0.03 * wobble(seed * 17 + i)), vel: force * lane.v * (0.88 + 0.24 * wobble(seed * 29 + i)) });
    }
  }
  if (bar === 0 && level >= 2 && !turn.vamp) out.push({ kind: 'drum', at: 0, part: 'drums', sample: 'crash', rate: 1, vel: 0.62 });
  out.sort((a, b) => a.at - b.at);
  return { events: out, chords: parsed.chords };
}

/** The section punching a chord: the sampled stab on the root and three horns voiced from the comping hand, an octave up. */
export function brassHit(chord: Chord, at: number, vel: number, ok: (midi: number) => boolean = () => true): Pitched[] {
  const root = 38 + ((chord.root - 38) % 12 + 12) % 12;
  const horns: Pitched[] = chord.shell.filter((m) => ok(m + 12)).map((m) => ({ kind: 'note', at, part: 'hits', voice: 'horn', midi: m + 12, dur: 0.3, vel: vel * 0.62 }));
  return [{ kind: 'note', at, part: 'hits', voice: 'stab', midi: root > 46 ? root - 12 : root, dur: 0.5, vel }, ...horns];
}
