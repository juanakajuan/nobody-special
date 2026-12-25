/** Notes, chords and voice leading. Pure functions, no audio. */

export interface Note {
  /** Quarter notes from the start of the section. */
  readonly beat: number;
  readonly dur: number;
  readonly midi: number;
  /** 0 to 1. */
  readonly vel: number;
  /** Triplets are written as played, so swing leaves them alone. */
  readonly triplet: boolean;
}

const STEP: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LENGTH: Readonly<Record<string, number>> = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25, t: 1 / 3, T: 2 / 3 };

const pitchClass = (letter: string, accidental: string): number => (STEP[letter]! + (accidental === '#' ? 1 : accidental === 'b' ? 11 : 0)) % 12;

/**
 * Bars are split by `|`. A token is a pitch, a length and an optional mark: `Bb4e.` is a dotted eighth, `r` rests, `~` extends the
 * note before, `R` rests a whole bar. Lengths: w h q e s, `t` triplet eighth, `T` triplet quarter. Marks: `'` short, `!` accent.
 */
export function parseLine(text: string, beats: number, where: string): Note[] {
  const out: Note[] = [];
  text.split('|').forEach((bar, n) => {
    let at = 0;
    for (const token of bar.trim().split(/\s+/)) {
      if (token === 'R') { at += beats; continue; }
      const m = /^(?:([A-G])([b#]?)(\d)|(r)|(~))([whqestT])(\.?)(['!]?)$/.exec(token);
      if (!m) throw new Error(`${where} bar ${n + 1}: cannot read "${token}"`);
      const dur = LENGTH[m[6]!]! * (m[7] ? 1.5 : 1);
      const last = out.at(-1);
      if (m[5]) {
        if (!last) throw new Error(`${where} bar ${n + 1}: nothing to extend`);
        out[out.length - 1] = { ...last, dur: last.dur + dur };
      } else if (!m[4]) {
        const midi = 12 * (Number(m[3]) + 1) + STEP[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
        const strong = Math.abs(at - Math.round(at)) < 0.01;
        out.push({ beat: n * beats + at, dur: m[8] === "'" ? dur * 0.55 : dur * 0.94, midi, vel: m[8] === '!' ? 1 : strong ? 0.82 : 0.72, triplet: m[6] === 't' || m[6] === 'T' });
      }
      at += dur;
    }
    if (Math.abs(at - beats) > 0.01) throw new Error(`${where} bar ${n + 1}: ${at.toFixed(2)} beats, wanted ${beats}`);
  });
  return out;
}

interface Quality {
  /** Every chord tone and allowed tension, in semitones over the root. */
  readonly tones: readonly number[];
  /** What the comping hand plays. The bass has the root. */
  readonly shell: readonly number[];
  readonly third: number;
  readonly fifth: number;
}
const Q = (tones: readonly number[], shell: readonly number[], third: number, fifth = 7): Quality => ({ tones, shell, third, fifth });
const QUALITIES: Readonly<Record<string, Quality>> = {
  '': Q([0, 4, 7, 9, 2], [0, 4, 7], 4),
  6: Q([0, 4, 7, 9, 2], [4, 9, 2], 4),
  maj7: Q([0, 4, 7, 11, 9, 2], [4, 11, 2], 4),
  7: Q([0, 4, 7, 10, 2, 9], [4, 10, 2], 4),
  13: Q([0, 4, 7, 10, 2, 9], [4, 10, 9], 4),
  '7b9': Q([0, 4, 7, 10, 1], [4, 10, 1], 4),
  '7#9': Q([0, 4, 7, 10, 3], [4, 10, 3], 4),
  '7sus': Q([0, 5, 7, 10, 2], [5, 10, 2], 5),
  m: Q([0, 3, 7, 2, 5, 10], [0, 3, 7], 3),
  m6: Q([0, 3, 7, 9, 2], [3, 9, 2], 3),
  m7: Q([0, 3, 7, 10, 2, 5], [3, 10, 7], 3),
  m9: Q([0, 3, 7, 10, 2, 5], [3, 10, 2], 3),
  m7b5: Q([0, 3, 6, 10, 5], [3, 6, 10], 3, 6),
  dim7: Q([0, 3, 6, 9], [3, 6, 9], 3, 6),
};

export interface Chord { readonly name: string; readonly beat: number; readonly dur: number; readonly root: number; readonly quality: Quality; readonly shell: readonly number[] }

/** Bars split by `|`, one or two chords each. In five time two chords split 3 and 2. */
export function parseChords(text: string, beats: number, where: string): Chord[] {
  const out: Chord[] = [];
  text.split('|').forEach((bar, n) => {
    const names = bar.trim().split(/\s+/);
    names.forEach((name, k) => {
      const m = /^([A-G])([b#]?)(.*)$/.exec(name);
      const quality = m ? QUALITIES[m[3]!] : undefined;
      if (!m || !quality) throw new Error(`${where} bar ${n + 1}: unknown chord "${name}"`);
      const root = pitchClass(m[1]!, m[2]!);
      const first = names.length === 1 ? beats : Math.ceil(beats / 2);
      const prev = out.at(-1)?.shell ?? null;
      out.push({ name, beat: n * beats + (k === 0 ? 0 : first), dur: k === 0 ? first : beats - first, root, quality, shell: lead(root, quality, prev) });
    });
  });
  return out;
}

export const chordAt = (list: readonly Chord[], beat: number): Chord => {
  let c = list[0]!;
  for (const x of list) if (x.beat <= beat + 1e-6) c = x;
  return c;
};

/** The voicing of this chord, between F3 and A4, that moves least from the one before. */
function lead(root: number, q: Quality, prev: readonly number[] | null): number[] {
  const pcs = q.shell.map((s) => (root + s) % 12);
  let best: number[] = [];
  let cost = Infinity;
  for (let low = 53; low <= 64; low++) {
    const k = pcs.indexOf(low % 12);
    if (k < 0) continue;
    const v = [low];
    const rest = pcs.filter((_, i) => i !== k).map((p) => low + ((p - low) % 12 + 12) % 12).sort((a, b) => a - b);
    v.push(...rest);
    if (v.at(-1)! > 69) continue;
    const move = prev ? v.reduce((s, m, i) => s + Math.abs(m - (prev[i] ?? m)), 0) : Math.abs(v[1]! - 60);
    const tight = v[1]! - v[0]! === 1 || v[2]! - v[1]! === 1 ? 6 : 0;
    if (move + tight < cost) { cost = move + tight; best = v; }
  }
  return best;
}

/** True when two pitches grind: a semitone, or a semitone plus an octave. */
export const grinds = (a: number, b: number): boolean => { const d = Math.abs(a - b); return d === 1 || d === 13; };
