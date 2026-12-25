import type { StageId } from '../sim/types';
import type { SampleId } from './manifest';

/**
 * The scores. Notation is described in `theory.ts`; `tools/audio-check.ts` proves every bar adds up and every held note fits its chord.
 * The hero's tune is the title's first phrase: up from the fifth to a leaning third, then a sigh back down (5 1 2 b3, 2 1 5).
 */
export type Voice = 'bass' | 'vibes' | 'keys' | 'organ' | 'guitar' | 'horn';
export type PieceId = 'title' | StageId | 'won' | 'lost';

export interface SectionSrc {
  readonly chords: string;
  readonly lead: readonly [Voice, string];
  /** Fills the holes the lead leaves. */
  readonly answer: readonly [Voice, string];
  /** Written out, or a style the bass player improvises in from the chords. */
  readonly bass: string | { readonly style: 'walk' | 'drive' | 'two' | 'waltz' };
  /** Rhythm of the comping hand, one or two bars. */
  readonly comp: string;
  /** Brass punches, eight bars. */
  readonly hits: string;
  readonly groove: string;
}
export interface Lane {
  readonly s: SampleId;
  /** Lowest and highest intensity (0 to 4) that plays this. */
  readonly from: number;
  readonly to?: number;
  readonly v: number;
  readonly rate?: number;
  /** `X` accent, `x` normal, `o` ghost. Bars split by `|` repeat. */
  readonly p: string;
}
export interface Turn {
  readonly s: string;
  readonly lead?: Voice;
  readonly answer?: Voice;
  /** Band only, no tune. */
  readonly vamp?: true;
  readonly bars?: number;
}
export interface PieceSrc {
  readonly name: string;
  readonly bpm: number;
  readonly beats: number;
  /** Where the off-beat falls: 0.5 is straight, 0.67 is triplets. */
  readonly swing: number;
  /** Tonic pitch class and mode, for gems and stings that must be in key. */
  readonly tonic: number;
  readonly minor: boolean;
  readonly comp: Voice;
  /** Evens out loudness between pieces. Measured, not guessed. */
  readonly gain: number;
  readonly sections: Readonly<Record<string, SectionSrc>>;
  readonly grooves: Readonly<Record<string, readonly Lane[]>>;
  readonly fill: readonly Lane[];
  /** Order of play. After the last turn it starts again from `loop`. */
  readonly form: readonly Turn[];
  readonly loop: number;
  readonly boss?: { readonly bpm: number; readonly form: readonly Turn[] };
}

const NONE = 'R | R | R | R | R | R | R | R';
const walk = { style: 'walk' } as const;
const drive = { style: 'drive' } as const;
const two = { style: 'two' } as const;
const waltz = { style: 'waltz' } as const;

const title: PieceSrc = {
  name: 'Nobody Special', bpm: 118, beats: 4, swing: 0.64, tonic: 2, minor: true, comp: 'keys', gain: 1,
  sections: {
    A: {
      chords: 'Dm6 | Dm6 | Gm9 | Gm9 | Em7b5 | A7b9 | Dm6 | A7b9',
      lead: ['horn', 're A4e D5e E5e F5q. E5e | D5e A4q. rh | re Bb4e D5e F5e A5q. G5e | F5e D5q. rh | re G4e Bb4e D5e G5q. F5e | E5e C#5q. re Bb4e A4e G4e | A4h. rq | rh re C#5e E5e G5e'],
      answer: ['vibes', 'R | rh re F5e G#5e A5e | R | rh re D5e F5e G5e | R | R | rh re D5e C#5e D5e | A4q rh.'],
      bass: 'D2q. A1e D2q F2q | A2q. F2e D2q F#2q | G2q. D2e G2q Bb2q | D3q. Bb2e G2q F2q | E2q. Bb1e E2q G2q | A2q. E2e C#2q A1q | D2q. A1e D2q F2q | A1q. C#2e E2q C#2q',
      comp: '...x..x.|...x....', hits: '........|......x.|........|......x.|........|........|........|x..x....', groove: 'cool',
    },
    B: {
      chords: 'Bbmaj7 | Bbmaj7 | A7sus | A7 | Gm7 | C7 | Fmaj7 | A7b9',
      lead: ['horn', 'D5h. C5q | A4q. F4q. rq | D5h. E5q | C#5q. A4q. rq | Bb4q. D5e F5q. D5e | E5h C5q Bb4q | A4q. C5e F5q E5q | E5q. C#5e Bb4q A4q'],
      answer: ['vibes', 'rh re F5e A5e F5e | rh. F5e D5e | rh re G5e A5e G5e | rh. E5e G5e | R | rh re G5e E5e G5e | R | R'],
      bass: 'Bb1h F2h | Bb2q A2q F2q D2q | A1h E2h | A2q G2q E2q C#2q | G2q D2q Bb1q B1q | C2q E2q G2q E2q | F2q C2q A1q F2q | A1q C#2q E2q A2q',
      comp: 'x..x....', hits: '........|........|........|........|........|........|........|....x.x.', groove: 'swing',
    },
    C: {
      chords: 'Dm6 | Bb7 | Dm6 | Bb7 | Gm7 | Em7b5 A7b9 | Dm6 | A7b9',
      lead: ['horn', "D5e' F5e' re A5e ~q G#5e A5e | Ab5e F5q. D5q rq | D5e' F5e' re A5e ~q G#5e A5e | Bb5e Ab5q. F5q rq | G5q. F5e D5q Bb4q | E5q D5q C#5q E5q | D5h rh | re A4e Bb4e C#5e E5q G5q"],
      answer: ['vibes', 'R | rh. F5t Ab5t D6t | R | rh. D6t Bb5t Ab5t | R | R | rh F5t A5t D6t B5q | R'],
      bass: walk, comp: '..x...x.', hits: '........|..x.....|........|..x.....|........|........|x.....x.|........', groove: 'swing',
    },
  },
  grooves: {
    cool: [
      { s: 'snap', from: 0, v: 0.55, p: '..x...x.' }, { s: 'swirl', from: 0, v: 0.5, p: 'x...x...' }, { s: 'ride', from: 1, v: 0.7, p: 'X.xoX.xo' },
      { s: 'kick', from: 1, v: 0.5, p: 'x......o|x..o....' }, { s: 'rim', from: 2, v: 0.4, p: '......x.|......xo' },
    ],
    swing: [
      { s: 'ride', from: 0, v: 0.9, p: 'X.xxX.xx' }, { s: 'hat', from: 0, v: 0.6, p: '..x...x.' }, { s: 'brush', from: 1, v: 0.45, p: '..x...x.' },
      { s: 'kick', from: 1, v: 0.55, p: 'x...x..o|x..ox...' }, { s: 'snap', from: 0, v: 0.4, p: '..x...x.' },
    ],
  },
  fill: [{ s: 'brush', from: 1, v: 0.55, p: '....xoxX' }, { s: 'tom', from: 2, v: 0.4, p: '......xx' }],
  form: [{ s: 'A', vamp: true, bars: 4 }, { s: 'A' }, { s: 'A', lead: 'vibes', answer: 'horn' }, { s: 'B' }, { s: 'A', lead: 'guitar' }, { s: 'C' }, { s: 'B', lead: 'vibes', answer: 'keys' }, { s: 'A' }, { s: 'C', lead: 'vibes', answer: 'horn' }],
  loop: 1,
};

/** Lantern Row. G minor, a slow slink: finger snaps, a bass line with its hands in its pockets. */
const lantern: PieceSrc = {
  name: 'Three Weeks Behind', bpm: 110, beats: 4, swing: 0.66, tonic: 7, minor: true, comp: 'keys', gain: 1,
  sections: {
    A: {
      chords: 'Gm6 | Gm6 | Cm7 | D7#9 | Gm6 | Eb7 | Am7b5 D7b9 | Gm6',
      lead: ['vibes', "Bb4e' rq Bb4e A4e G4e rq | re D5e ~q C#5e D5q. | Eb5e' rq Eb5e D5e C5e rq | re F5e ~q F#5e D5q. | Bb4e' rq Bb4e A4e G4e rq | re Db5e ~q C5e Bb4q. | C5q. A4e F#4q Eb4q | G4h. rq"],
      answer: ['horn', 'R | rh. G4t Bb4t E5t | R | rh. A4t C5t F#5t | R | rh. G4t Bb4t Eb5t | R | rh. D5e E5e'],
      bass: 'G2q re D2e F2e F#2e G2q | G2q re Bb2e A2e G2e D2q | C2q re G2e Bb2e B2e C3q | D2q re A2e C3e A2e F#2q | G2q re D2e F2e F#2e G2q | Eb2q re Bb2e Db3e Bb2e G2q | A1q Eb2q D2q F#2q | G2q D2q G1q rq',
      comp: '...x....|...x..x.', hits: '........|........|........|...x....|........|........|........|..x.....', groove: 'slink',
    },
    B: {
      chords: 'Cm9 | F13 | Bbmaj7 | Ebmaj7 | Am7b5 | D7b9 | Gm6 | G7b9',
      lead: ['horn', 'Eb5q. D5e Bb4q G4q | A4h. C5q | D5q. C5e A4q F4q | G4h. Bb4q | C5q. Bb4e A4q Eb4q | F#4h. A4q | Bb4q A4q G4q D4q | B4h. rq'],
      answer: ['vibes', 'R | re C5e Eb5e F5e A5q. G5e | R | re Bb4e D5e Eb5e G5q. F5e | R | re A4e C5e D5e F#5q. Eb5e | R | re B4e D5e F5e Ab5q. F5e'],
      bass: walk, comp: 'x..x....', hits: '........|........|........|........|........|........|........|......xx', groove: 'swing',
    },
    C: {
      chords: 'Gm7 | Gm7 | Gm7 | Gm7 | Cm7 | Cm7 | D7#9 | D7#9',
      lead: ['guitar', "G3e' rq G3e Bb3e C4e C#4e D4e | re F4e ~q D4q rq | G3e' rq G3e Bb3e C4e C#4e D4e | re Bb4e ~q A4e G4q. | C4e' rq C4e Eb4e F4e F#4e G4e | re Bb4e ~q G4q rq | F4e D4e rq F4e F#4e A4e C5e | D5h re C5e A4e F#4e"],
      answer: ['horn', 'R | rh. D5e F5e | R | rh rq D5e F5e | R | rh. Eb5e G5e | R | R'],
      bass: "G1e' rq G1e Bb1e C2e C#2e D2e | G2q D2q F2q F#2q | G1e' rq G1e Bb1e C2e C#2e D2e | G2q D2q Bb1q B1q | C2e' rq C2e Eb2e F2e F#2e G2e | C3q G2q Eb2q C#2q | D2q A1q F#2q A2q | D2q C2q A1q F#1q",
      comp: '......x.|..x.....', hits: 'x..x....|........|x..x....|........|x..x....|........|x.......|x.......', groove: 'slink',
    },
    D: {
      chords: 'Ebmaj7 | D7b9 | Gm9 | Gm9 | Ebmaj7 | D7b9 | Gm6 | Am7b5 D7b9',
      lead: ['vibes', 'G5T F5T D5T Bb4h | F#5T Eb5T C5T A4h | Bb4T D5T F5T A5h | rh G5q. D5e | G5T F5T D5T Bb4h | C5T Eb5T F#5T A5h | G5h. E5q | R'],
      answer: ['horn', 'rh re F4e G4q | rh re Eb4e F#4q | R | D5q. C5e Bb4h | rh re F4e G4q | rh re A4e C5q | R | re C5e Eb5e D5e C5e A4e F#4q'],
      bass: 'Eb2h Bb2h | D2h A2h | G2h D2h | G2h F2q E2q | Eb2h Bb2h | D2h F#2h | G2h D2q Bb1q | A1q Eb2q D2q F#2q',
      comp: 'x.......|..x.....', hits: '........|........|........|........|........|........|........|........', groove: 'late',
    },
    E: {
      chords: 'Gm6 | Ab7 | Gm6 | Ab7 | Cm6 | Eb7 | D7b9 | D7b9',
      lead: ['horn', "re G4e Bb4e D5e E5q D5q | C5e Ab4q. rh | re G4e Bb4e D5e G5q E5q | Gb5e Eb5q. rh | re C5e Eb5e G5e A5q G5q | G5e Eb5e Db5q Bb4q rq | A4e C5e Eb5e F#5e A5q F#5q | D5h. rq"],
      answer: ['vibes', 'R | rh Eb5t Gb5t C6t Ab5q | R | rh C6t Ab5t Gb5t Eb5q | R | rh. Db5e G5e | R | rh. F#5e C6e'],
      bass: walk, comp: '..x..x..', hits: '........|x..x....|........|x..x....|........|........|....x.x.|x.......', groove: 'swing',
    },
    X: {
      chords: 'Gm6 | Gm6 | Ab7 | Ab7 | Gm6 | Gm6 | Db7 | D7b9',
      lead: ['horn', 'G4q. Bb4e D5q. C#5e | C5e Bb4e G4h. | Ab4q. C5e Eb5q. D5e | Eb5e C5e Ab4h. | G4q. Bb4e D5q. C#5e | E5e D5e Bb4h. | F5q. Eb5e Db5q B4q | C5q. A4e F#4q D4q'],
      answer: ['guitar', 'R | rq re G3e Bb3e D4e G4e D4e | R | rq re Ab3e C4e Eb4e Gb4e Eb4e | R | rq re G3e Bb3e D4e G4e D4e | R | R'],
      bass: 'G1e G1e rq Bb1e A1e Ab1e G1e | G1e G1e rq D2e C#2e C2e Bb1e | Ab1e Ab1e rq C2e Bb1e A1e Ab1e | Ab1e Ab1e rq Eb2e C2e Bb1e A1e | G1e G1e rq Bb1e A1e Ab1e G1e | G1e G1e rq D2e C#2e C2e Bb1e | Db2e Db2e rq F2e Eb2e D2e Db2e | D2e D2e rq F#2e A2e C3e D3e',
      comp: '..x...x.', hits: 'xx......|xx......|xx......|xx......|xx......|xx......|xx......|xx..x.x.', groove: 'boss',
    },
    Y: {
      chords: 'Cm7 | Cm7 | Gm6 | Gm6 | Ab7 | Ab7 | D7b9 | D7b9',
      lead: ['vibes', "C5e' Eb5e' G5q rq re G5e | F5e Eb5e C5q rh | Bb4e' D5e' G5q rq re G5e | F5e D5e Bb4q rh | Ab4e' C5e' Gb5q rq re Gb5e | Eb5e C5e Ab4q rh | A4e C5e Eb5e F#5e A5h | C6e A5e F#5e Eb5e D5q rq"],
      answer: ['horn', 'R | rh re G4e Bb4e C5e | R | rh re D4e E4e G4e | R | rh re Eb4e Gb4e Ab4e | R | R'],
      bass: drive, comp: '...x..x.', hits: 'x.......|......x.|x.......|......x.|x.......|......x.|x...x...|x.x.x.x.', groove: 'boss',
    },
  },
  grooves: {
    slink: [
      { s: 'snap', from: 0, v: 0.75, p: '..x...x.' }, { s: 'swirl', from: 0, v: 0.45, p: 'x...x...' }, { s: 'hat', from: 1, v: 0.6, p: '..xo..x.|..x..ox.' },
      { s: 'kick', from: 1, v: 0.6, p: 'x......o|x..o....' }, { s: 'rim', from: 2, v: 0.45, p: '......x.|...o..x.' }, { s: 'ride', from: 2, v: 0.7, p: 'X.xoX.xo' },
      { s: 'bongo', from: 3, v: 0.4, p: '...x.xo.|.o.x..xx' }, { s: 'tamb', from: 4, v: 0.8, p: '..x...x.' },
    ],
    swing: [
      { s: 'ride', from: 0, v: 0.85, p: 'X.xxX.xx' }, { s: 'hat', from: 0, v: 0.55, p: '..x...x.' }, { s: 'brush', from: 0, to: 2, v: 0.45, p: '..x...x.' },
      { s: 'kick', from: 1, v: 0.55, p: 'x...x..o|x..ox...' }, { s: 'snare', from: 3, v: 0.45, p: '..x...x.|..x.o.xo' }, { s: 'bongo', from: 3, v: 0.32, p: '.o.x.o.x' }, { s: 'tamb', from: 4, v: 0.8, p: '..x...x.' },
    ],
    late: [
      { s: 'swirl', from: 0, v: 0.6, p: 'x...x...' }, { s: 'snap', from: 0, v: 0.5, p: '......x.' }, { s: 'ride', from: 1, v: 0.6, p: 'x...x.xo' },
      { s: 'kick', from: 2, v: 0.4, p: 'x.......' }, { s: 'bongo', from: 3, v: 0.4, p: '..o..x.o|.o..x.ox' }, { s: 'rim', from: 3, v: 0.35, p: '......x.' },
    ],
    boss: [
      { s: 'kick', from: 0, v: 0.85, p: 'xx..x...|xx..x..x' }, { s: 'snare', from: 0, v: 0.6, p: '..x...x.|..x...xo' }, { s: 'ride', from: 0, v: 0.8, p: 'x.xxx.xx' },
      { s: 'tom', from: 2, v: 0.5, p: '....x.xx|....xxx.' }, { s: 'tamb', from: 3, v: 0.8, p: '..x...x.' },
    ],
  },
  fill: [{ s: 'snare', from: 1, v: 0.45, p: '....oxxX' }, { s: 'tom', from: 2, v: 0.45, p: '.....x.x' }, { s: 'kick', from: 1, v: 0.5, p: 'x...x...' }],
  form: [
    { s: 'A', vamp: true, bars: 4 }, { s: 'A' }, { s: 'B' }, { s: 'A', lead: 'horn', answer: 'vibes' }, { s: 'C' }, { s: 'D' }, { s: 'A', lead: 'guitar' }, { s: 'E' },
    { s: 'B', lead: 'vibes', answer: 'keys' }, { s: 'C', vamp: true, bars: 4 }, { s: 'E', lead: 'vibes', answer: 'horn' }, { s: 'D', lead: 'horn', answer: 'vibes' }, { s: 'C', answer: 'vibes' },
  ],
  loop: 1,
  boss: { bpm: 132, form: [{ s: 'X' }, { s: 'Y' }, { s: 'X', lead: 'organ' }, { s: 'Y', lead: 'guitar' }] },
};

/** The Interchange. E minor surf with its foot down. */
const interchange: PieceSrc = {
  name: 'Rush Hour', bpm: 158, beats: 4, swing: 0.5, tonic: 4, minor: true, comp: 'organ', gain: 0.94,
  sections: {
    A: {
      chords: 'Em | Em | G | D | Em | Em | C | B7',
      lead: ['guitar', 'E4e E4e G4e E4e B4q A4e G4e | F#4e G4e E4h rq | B4e B4e D5e B4e G4q A4e B4e | A4e F#4e D4h rq | E4e E4e G4e E4e B4q C5e B4e | A4e G4e E4h rq | C5q. B4e A4q G4q | F#4e A4e B4e D#5e F#5q rq'],
      answer: ['horn', "R | rh. B4e E5e | R | rh. F#4e A4e | R | rh. B4e G5e | R | rh. B4e' B4e'"],
      bass: drive, comp: '..x...x.', hits: '........|......xx|........|......xx|........|......xx|........|x.x.x...', groove: 'surf',
    },
    B: {
      chords: 'Am | Am | Em | Em | C | D | Em | B7',
      lead: ['horn', 'E5h. D5e C5e | A4h rh | B4h. A4e G4e | E4h rh | E5q. D5e C5q G4q | D5q. E5e F#5q A5q | G5h. F#5e E5e | D#5h rh'],
      answer: ['guitar', 'R | rh E4e A4e C5e E5e | R | rh E4e G4e B4e E5e | R | R | R | rh B3e D#4e F#4e A4e'],
      bass: drive, comp: 'x..x..x.', hits: '........|........|........|........|........|........|........|....xx..', groove: 'surf',
    },
    C: {
      chords: 'E7 | E7 | A7 | A7 | F7 | F7 | B7 | B7',
      lead: ['guitar', "E4e G4e G#4e B4e D5e B4e G#4e E4e | E4e G4e G#4e B4e E5h | A4e C5e C#5e E5e G5e E5e C#5e A4e | A4e C5e C#5e E5e A5h | F5e C5e A4e F4e A4e C5e Eb5e C5e | F5e Eb5e C5e A4e F4h | F#4e A4e B4e D#5e F#5e D#5e B4e A4e | B4q' B4q' D#5e F#5e A5q"],
      answer: ['horn', "R | rh re D5e' rq | R | rh re G5e' rq | R | rh re Eb5e' rq | R | R"],
      bass: walk, comp: 'x..x..x.', hits: 'x.......|.....x..|x.......|.....x..|x.......|.....x..|x.......|x.x.....', groove: 'twist',
    },
    D: {
      chords: 'Em9 | Cmaj7 | Am9 | B7sus B7 | Em9 | Cmaj7 | F#m7b5 | B7b9',
      lead: ['vibes', 'B4h. G4q | E5h. D5q | C5h. B4q | E5h D#5h | G5h. F#5q | E5h. B4q | C5h. A4q | D#5q F#5q A5q C6q'],
      answer: ['guitar', 'rq E3e G3e B3e F#4e rq | rq E3e G3e B3e D4e rq | rq E3e A3e C4e G4e rq | R | rq E3e G3e B3e D4e rq | rq E3e G3e B3e D4e rq | rq F#3e A3e C4e E4e rq | R'],
      bass: two, comp: 'x.......', hits: '........|........|........|........|........|........|........|......xx', groove: 'jam',
    },
    E: {
      chords: 'Em | F | Em | F | Em | F | D | B7',
      lead: ['horn', "B4e' B4e' rq B4e' B4e' D5q | C5e' C5e' rq A4e G4e F4q | B4e' B4e' rq B4e' B4e' D5q | C5e' C5e' rq F5e E5e C5q | E5e D5e B4e G4e E4h | F5e E5e C5e A4e F4h | F#5e E5e D5e A4e F#4e A4e D5q | D#5e F#5e B5q A5e F#5e D#5q"],
      answer: ['guitar', 'rq E4e G4e rh | rq F4e A4e rh | rq E4e G4e rh | rq F4e A4e rh | R | R | R | R'],
      bass: drive, comp: '..xx..x.', hits: 'xx..xx..|xx......|xx..xx..|xx......|........|........|........|..x..x..', groove: 'surf',
    },
    X: {
      chords: 'Em | Em | F7 | F7 | Em | Em | Bb7 | B7',
      lead: ['horn', 'E5e E5e rq E5e F#5e G5q | F#5e E5e B4h rq | F5e F5e rq F5e G5e A5q | G5e F5e C5h rq | E5e E5e rq E5e F#5e G5q | A5e G5e E5h rq | Bb5e Ab5e F5e D5e Bb4q D5q | D#5e F#5e A5e B5e ~h'],
      answer: ['guitar', 'R | rh. G4e E4e | R | rh. A4e F4e | R | rh. B4e G4e | R | R'],
      bass: drive, comp: '..x...x.', hits: 'xx......|........|xx......|........|xx......|........|x...x...|x...x.x.', groove: 'boss',
    },
    Y: {
      chords: 'Am | Am | Em | Em | F7 | F7 | B7 | B7',
      lead: ['guitar', 'A4e A4e C5e A4e E5e D5e C5e A4e | G4e A4e C5q A4h | E4e E4e G4e E4e B4e A4e G4e E4e | D4e E4e G4q E4h | F4e F4e A4e F4e C5e Eb5e C5e A4e | F4e A4e C5q Eb5h | D#5e D#5e F#5e D#5e B4e D#5e F#5e A5e | B5q A5q F#5q D#5q'],
      answer: ['horn', "R | rh E5q' E5q' | R | rh B4q' B4q' | R | rh C5q' A4q' | R | R"],
      bass: drive, comp: '...x..x.', hits: 'x.......|....x.x.|x.......|....x.x.|x.......|....x.x.|x...x...|x.x.x.x.', groove: 'boss',
    },
  },
  grooves: {
    surf: [
      { s: 'hat', from: 0, v: 0.7, p: 'XoxoXoxo' }, { s: 'kick', from: 0, v: 0.7, p: 'x...x...|x...xx..' }, { s: 'rim', from: 0, to: 0, v: 0.5, p: '..x...x.' },
      { s: 'snare', from: 1, v: 0.55, p: '..xx..x.|..xx..xo' }, { s: 'shaker', from: 2, v: 0.6, p: 'xoxoxoxoxoxoxoxo' }, { s: 'tom', from: 3, v: 0.4, p: '....x..x|x..x....' }, { s: 'tamb', from: 3, v: 0.75, p: '..X...X.' }, { s: 'ride', from: 4, v: 0.7, p: 'x.x.x.x.' },
    ],
    twist: [
      { s: 'ride', from: 0, v: 0.75, p: 'XxxxXxxx' }, { s: 'kick', from: 0, v: 0.7, p: 'x..xx...|x..xx.x.' }, { s: 'snare', from: 1, v: 0.55, p: '..x...x.|..x..ox.' },
      { s: 'rim', from: 0, to: 0, v: 0.45, p: '..x...x.' }, { s: 'snap', from: 2, v: 0.5, p: '..x...x.' }, { s: 'tamb', from: 3, v: 0.75, p: 'xoxoxoxo' }, { s: 'bongo', from: 3, v: 0.32, p: 'x.ox.ox.' },
    ],
    jam: [
      { s: 'hat', from: 0, v: 0.55, p: 'x.o.x.o.' }, { s: 'kick', from: 0, v: 0.5, p: 'x.......|x....x..' }, { s: 'rim', from: 1, v: 0.5, p: '....x...' },
      { s: 'shaker', from: 1, v: 0.55, p: 'xoxoxoxoxoxoxoxo' }, { s: 'bongo', from: 2, v: 0.38, p: '..o..x.o|.o..x.ox' }, { s: 'snare', from: 3, v: 0.4, p: '....x...|....x..o' },
    ],
    boss: [
      { s: 'kick', from: 0, v: 0.85, p: 'x.x.x.x.|x.x.x.xx' }, { s: 'snare', from: 0, v: 0.62, p: '..xx..x.|..xx.xx.' }, { s: 'ride', from: 0, v: 0.75, p: 'XxxxXxxx' },
      { s: 'tom', from: 2, v: 0.5, p: 'x..x..x.|x..x.xx.' }, { s: 'tamb', from: 3, v: 0.75, p: '..X...X.' },
    ],
  },
  fill: [{ s: 'snare', from: 1, v: 0.5, p: '..xx.xxX' }, { s: 'tom', from: 1, v: 0.5, p: '....xxxx' }, { s: 'kick', from: 0, v: 0.6, p: 'x...x...' }],
  form: [
    { s: 'A', vamp: true, bars: 4 }, { s: 'A' }, { s: 'A', lead: 'horn', answer: 'vibes' }, { s: 'B' }, { s: 'A' }, { s: 'C' }, { s: 'E' }, { s: 'B', lead: 'guitar', answer: 'vibes' }, { s: 'D' }, { s: 'D', lead: 'horn' },
    { s: 'A', lead: 'organ', answer: 'horn' }, { s: 'E', lead: 'guitar', answer: 'horn' }, { s: 'C', lead: 'horn', answer: 'vibes' }, { s: 'B' }, { s: 'C', vamp: true, bars: 4 }, { s: 'E' },
  ],
  loop: 1,
  boss: { bpm: 172, form: [{ s: 'X' }, { s: 'Y' }, { s: 'X', lead: 'organ' }, { s: 'Y', lead: 'horn', answer: 'vibes' }] },
};

/** The Towers. C minor, five beats to the bar: an office that will not add up. The percussion is a typewriter. */
const towers: PieceSrc = {
  name: 'Night Shift', bpm: 140, beats: 5, swing: 0.58, tonic: 0, minor: true, comp: 'keys', gain: 1,
  sections: {
    A: {
      chords: 'Cm7 | Cm7 | Abmaj7 | G7b9 | Cm7 | Cm7 | Dm7b5 | G7b9',
      lead: ['vibes', "G4e' G4e' G4e' Bb4e C5q. Bb4e rq | Eb5e D5e C5e G4e ~q rh | G4e' G4e' G4e' Ab4e C5q. Bb4e rq | D5e B4e Ab4e F4e ~q rh | G4e' G4e' G4e' Bb4e C5q. Bb4e rq | Eb5e F5e G5e Bb5e ~q rh | Ab5q. F5e D5q C5q Ab4q | B4h. rh"],
      answer: ['horn', 'R | rh. Eb4e F4e G4q | R | rh. Ab4e G4e F4q | R | rh. G4e F4e Eb4q | R | rh. D5e F5e Ab5q'],
      bass: 'C2q. G2e Bb2q C3q G2q | C2q. G2e Eb2q C2q A1q | Ab1q. Eb2e G2q Ab2q Eb2q | G1q. D2e F2q G2q B1q | C2q. G2e Bb2q C3q G2q | C2q. G2e Eb2q C2q C#2q | D2q. Ab2e C3q D3q Ab2q | G2q. D2e B1q G1q B1q',
      comp: '...x..x...', hits: '..........|......x...|..........|......x...|..........|......x...|..........|x..x......', groove: 'desk',
    },
    B: {
      chords: 'Fm9 | Bb13 | Ebmaj7 | Abmaj7 | Dm7b5 | G7b9 | Cm9 | C7b9',
      lead: ['horn', 'C5h. Ab4q G4q | D5h. C5q Bb4q | Bb4h. G4q F4q | C5h. rh | Ab4q C5q F5q. Eb5e D5q | B4h. Ab4q F4q | G4h. Eb4q D4q | E4h. rh'],
      answer: ['vibes', 'rq Ab5e G5e Eb5q rh | rq Ab5e G5e F5q rh | rq D5e F5e G5q rh | rh. Eb5e G5e C6q | R | rq F5e Ab5e D5q rh | rq Bb4e D5e G5q rh | rh. Bb4e Db5e G5q'],
      bass: walk, comp: 'x..x......|......x...', hits: '..........|..........|..........|..........|..........|..........|..........|......x.x.', groove: 'five',
    },
    C: {
      chords: 'Cm6 | Db7 | Cm6 | Db7 | Fm6 | Gb7 | G7b9 | G7b9',
      lead: ['vibes', 'C5e Eb5e G5q Eb5q C5e A4e rq | B4e Db5e F5q Db5q Ab4q rq | C5e Eb5e G5q A5q G5e Eb5e rq | F5e Ab5e B5q Ab5q F5q rq | F5e Ab5e C6q Ab5q F5e D5e rq | E5e Gb5e Bb5q Gb5q Db5q rq | D5e F5e Ab5q F5e D5e B4e Ab4e rq | G4h. rh'],
      answer: ['horn', "rh rh G4q' | rh rh F4q' | rh rh Eb4q' | rh rh Ab4q' | rh rh C5q' | rh rh Bb4q' | R | rh. B4e D5e F5q"],
      bass: walk, comp: '..x...x...', hits: '........x.|........x.|........x.|........x.|........x.|........x.|..........|x.x.......', groove: 'five',
    },
    D: {
      chords: 'Abmaj7 | Gm7 | Fm9 | Ebmaj7 | Dm7b5 | G7b9 | Cm9 | Cm9',
      lead: ['horn', 'Eb5h. C5h | D5h. Bb4h | C5h. Ab4h | Bb4h. G4h | F4q Ab4q C5q D5h | F5h. B4h | Eb5h. D5h | C5h. rh'],
      answer: ['vibes', 'rq C5e G5e C6e G5e rh | rq Bb4e F5e Bb5e F5e rh | rq Ab4e Eb5e G5e Eb5e rh | rq G4e D5e G5e D5e rh | R | rq Ab4e D5e Ab5e F5e rh | rq G4e Bb4e G5e Bb5e rh | rh. G5e D5e Bb4q'],
      bass: two, comp: 'x.........', hits: '..........|..........|..........|..........|..........|..........|..........|..........', groove: 'desk',
    },
    E: {
      chords: 'Cm7 | Bbm7 | Cm7 | Bbm7 | Abmaj7 | Gm7 | Dm7b5 | G7b9',
      lead: ['guitar', "C4e' rq C4e Eb4e F4e G4q Eb4q | Bb3e' rq Bb3e Db4e Eb4e F4q rq | C4e' rq C4e Eb4e F4e Bb4q G4q | F4e Db4e Bb3q rh. | Ab3e C4e Eb4e G4e Bb4q G4h | G3e Bb3e D4e F4e Bb4q F4h | D4e F4e Ab4e C5e Ab4h. | F4e D4e B3e Ab3e G3h."],
      answer: ['horn', "R | rh rh F5q' | R | rh Db5e F5e Ab5q rq | R | R | R | R"],
      bass: 'C2e C2e rq C2q G2q Bb2q | Bb1e Bb1e rq Bb1q F2q Ab2q | C2e C2e rq C2q G2q Bb2q | Bb1e Bb1e rq Bb1q F2q A1q | Ab1q. Eb2e Ab2q G2q Eb2q | G2q. D2e Bb1q G1q C#2q | D2q. Ab2e C3q Ab2q F2q | G2q. D2e B1q G1q B1q',
      comp: '..x...x...', hits: '..........|........x.|..........|....x.....|..........|..........|..........|......x.x.', groove: 'five',
    },
    X: {
      chords: 'Cm6 | Cm6 | Db7 | Db7 | Cm6 | Cm6 | Gb7 | G7b9',
      lead: ['horn', "C5e' C5e' rq Eb5e D5e C5q G4q | A4h. rh | Db5e' Db5e' rq F5e Eb5e Db5q Ab4q | B4h. rh | C5e' C5e' rq Eb5e F5e G5q Eb5q | A5h. rh | Bb5e Gb5e E5q Db5q Bb4h | B4e D5e F5e Ab5e G5h."],
      answer: ['vibes', 'R | rh. C6e A5e Eb5q | R | rh. B5e Ab5e F5q | R | rh. C6e G5e Eb5q | R | R'],
      bass: 'C2e C2e rq C2e Eb2e F2e F#2e G2q | C2e C2e rq G2e F2e Eb2e D2e C2q | Db2e Db2e rq Db2e F2e Gb2e G2e Ab2q | Db2e Db2e rq Ab2e Gb2e F2e Eb2e B1q | C2e C2e rq C2e Eb2e F2e F#2e G2q | C2e C2e rq G2e A2e G2e F2e Eb2q | Gb2e Gb2e rq Gb2e E2e Db2e Bb1e Gb1q | G1e G1e rq B1e D2e F2e Ab2e B2q',
      comp: '..x...x...', hits: 'xx........|xx........|xx........|xx........|xx........|xx........|xx........|xx..x.x.x.', groove: 'boss',
    },
    Y: {
      chords: 'Fm6 | Fm6 | Cm6 | Cm6 | Ab7 | Ab7 | G7b9 | G7b9',
      lead: ['vibes', 'F5e Ab5e C6e Ab5e F5e D5e C5q rq | D5e F5e Ab5h rh | Eb5e G5e A5e G5e Eb5e C5e G4q rq | A4e C5e Eb5h rh | Eb5e Gb5e Ab5e Gb5e Eb5e C5e Ab4q rq | C5e Eb5e Gb5h rh | F5e Ab5e B5e Ab5e F5e D5e B4q Ab4q | G4e B4e D5e F5e Ab5e G5e ~h'],
      answer: ['horn', 'R | rh. C5e D5e F5q | R | rh. G4e A4e C5q | R | rh. Ab4e C5e Eb5q | R | R'],
      bass: drive, comp: '...x..x...', hits: 'x.........|......x.x.|x.........|......x.x.|x.........|......x.x.|x..x..x.x.|x.x.x.x.x.', groove: 'boss',
    },
  },
  grooves: {
    desk: [
      { s: 'click', from: 0, v: 0.62, rate: 1.5, p: 'x.xxx.o.xx|xox.x.xxo.' }, { s: 'hat', from: 0, v: 0.55, p: '..x...x.x.' }, { s: 'kick', from: 1, v: 0.55, p: 'x..x..x...' },
      { s: 'rim', from: 1, v: 0.45, p: '......x...|......x..o' }, { s: 'ride', from: 2, v: 0.7, p: 'X.x.x.X.xo' }, { s: 'bongo', from: 3, v: 0.36, p: 'x..o..x.xo' }, { s: 'shaker', from: 4, v: 0.7, p: 'xoxoxoxoxo' },
    ],
    five: [
      { s: 'ride', from: 0, v: 0.8, p: 'X.xxx.X.xx' }, { s: 'hat', from: 0, v: 0.55, p: '..x...x...' }, { s: 'kick', from: 1, v: 0.55, p: 'x..x..x...|x.....x..o' },
      { s: 'brush', from: 0, to: 2, v: 0.42, p: '......x...' }, { s: 'snare', from: 3, v: 0.45, p: '...o..x...|...o..x.o.' }, { s: 'click', from: 2, v: 0.5, rate: 1.5, p: 'x.xxx.o.xx|xox.x.xxo.' }, { s: 'tamb', from: 4, v: 0.75, p: '......x.x.' },
    ],
    boss: [
      { s: 'kick', from: 0, v: 0.85, p: 'xx..x.x...|xx..x.x..x' }, { s: 'snare', from: 0, v: 0.6, p: '..x...x.x.' }, { s: 'ride', from: 0, v: 0.75, p: 'X.xxX.xxX.' },
      { s: 'tom', from: 2, v: 0.5, p: '....x..x.x' }, { s: 'click', from: 1, v: 0.6, rate: 1.5, p: 'xxxxxxxxxx' }, { s: 'tamb', from: 3, v: 0.7, p: '..x...x.x.' },
    ],
  },
  fill: [{ s: 'gem', from: 0, v: 0.3, rate: 0.75, p: '........x.' }, { s: 'snare', from: 1, v: 0.42, p: '....o.xoxX' }, { s: 'tom', from: 2, v: 0.42, p: '......x.xx' }, { s: 'kick', from: 1, v: 0.5, p: 'x.....x...' }],
  form: [
    { s: 'A', vamp: true, bars: 2 }, { s: 'A' }, { s: 'B' }, { s: 'A', lead: 'horn', answer: 'vibes' }, { s: 'C' }, { s: 'E' }, { s: 'D' }, { s: 'A', answer: 'organ' }, { s: 'E', lead: 'horn', answer: 'vibes' }, { s: 'B', lead: 'vibes', answer: 'keys' },
    { s: 'C', lead: 'guitar' }, { s: 'D', lead: 'organ' }, { s: 'E', vamp: true, bars: 4 },
  ],
  loop: 1,
  boss: { bpm: 156, form: [{ s: 'X' }, { s: 'Y' }, { s: 'X', lead: 'organ' }, { s: 'Y', lead: 'guitar' }] },
};

/** The Pier. A jazz waltz in F with a calliope that smiles a little too long. */
const pier: PieceSrc = {
  name: 'Everyone Loves Harold', bpm: 164, beats: 3, swing: 0.62, tonic: 5, minor: false, comp: 'keys', gain: 1,
  sections: {
    A: {
      chords: 'F6 | D7b9 | Gm7 | C7 | F6 | Abdim7 | Gm7 | C7',
      lead: ['organ', 'C5q A4e C5e F5q | Eb5q D5q A4q | Bb4q G4e Bb4e D5q | E5h rq | C5q A4e C5e F5q | Ab5q F5q D5q | G5q. F5e D5q | E5q C5q rq'],
      answer: ['vibes', 'R | R | R | rh E5t G5t Bb5t | R | R | R | rh Bb5t G5t E5t'],
      bass: waltz, comp: '..x.x.', hits: '......|......|......|..x...|......|......|......|x..x..', groove: 'waltz',
    },
    B: {
      chords: 'Bbmaj7 | Bbm6 | Am7 | D7b9 | Gm7 | C7 | F6 | F7',
      lead: ['horn', 'D5h F5q | Db5h F5q | C5h E5q | Eb5h F#4q | Bb4q D5q F5q | E5q. D5e C5q | A4h C5q | Eb5h rq'],
      answer: ['vibes', 'rq A5e F5e rq | rq G5e F5e rq | rq G5e E5e rq | rq A5e F#5e rq | R | R | rq D5e F5e A5q | rh C5t Eb5t A5t'],
      bass: waltz, comp: '..x.x.|...x..', hits: '......|......|......|......|......|......|......|....x.', groove: 'glide',
    },
    C: {
      chords: 'Dm6 | Dm6 | Bb7 | A7b9 | Dm6 | Gm6 | Em7b5 | A7b9',
      lead: ['vibes', 'D5e F5e A5q F5q | B5h A5q | Ab5e F5e D5q Bb4q | C#5h rq | D5e F5e A5q D6q | Bb5h G5q | E5e G5e Bb5q G5q | C#5q E5q rq'],
      answer: ['horn', 'R | rq D4e F4q. | R | rq E4e G4q. | R | rq D4e E4q. | R | rh Bb4e A4e'],
      bass: walk, comp: '...x..', hits: '......|......|......|..x...|......|......|......|..x.x.', groove: 'glide',
    },
    D: {
      chords: 'F6 | A7 | Dm7 | F7 | Bbmaj7 | Bdim7 | F6 | C7',
      lead: ['horn', 'A4h C5q | C#5h E5q | F5h D5q | Eb5h C5q | D5q F5q A5q | Ab5h F5q | C5q. D5e F5q | E5h rq'],
      answer: ['vibes', 'rq F5e C5e A5q | rq A5e G5e C#5q | rq A5e F5e C5q | rq A5e F5e Eb5q | R | rq D6e B5e Ab5q | R | rh Bb5t G5t E5t'],
      bass: waltz, comp: '..x.x.', hits: 'x.....|......|x.....|......|x.....|x.....|x.....|x.x.x.', groove: 'waltz',
    },
    E: {
      chords: 'Dm6 | Bbmaj7 | Gm7 | A7b9 | Dm6 | Bb7 | Em7b5 A7b9 | Dm6',
      lead: ['guitar', 'D4e E4e F4q A4q | D5h A4q | Bb4e A4e G4q D4q | E4h rq | D4e E4e F4q A4q | D5h Ab4q | G4q Bb4q C#5q | D5h rq'],
      answer: ['organ', 'R | rq F5e A5e F5q | R | rq G5e E5e C#5q | R | rq F5e Ab5e F5q | R | rh A5t F5t D5t'],
      bass: two, comp: 'x..x..', hits: '......|......|......|....x.|......|......|......|x.....', groove: 'glide',
    },
    X: {
      chords: 'Dm6 | Dm6 | Eb7 | Eb7 | Dm6 | Dm6 | Bb7 | A7b9',
      lead: ['horn', 'D5q D5e E5e F5q | A5h F5q | Eb5q Eb5e F5e G5q | Bb5h G5q | D5q D5e E5e F5q | B5h A5q | Ab5q F5q D5q | C#5q E5q G5q'],
      answer: ['guitar', 'R | rq D4e F4e A4q | R | rq Eb4e G4e Bb4q | R | rq D4e F4e A4q | R | R'],
      bass: drive, comp: '..x.x.', hits: 'x.....|x.....|x.....|x.....|x.....|x.....|x..x..|x.x.x.', groove: 'boss',
    },
    Y: {
      chords: 'Gm6 | Gm6 | Dm6 | Dm6 | Eb7 | Eb7 | Em7b5 | A7b9',
      lead: ['vibes', 'G5e Bb5e D6q Bb5q | E5h G5q | F5e A5e D6q A5q | D5h F5q | G5e Bb5e Db6q Bb5q | Eb5h G5q | G5e Bb5e D6q Bb5q | C#6q A5q E5q'],
      answer: ['horn', 'R | rq Bb4q D5q | R | rq F4q A4q | R | rq G4q Bb4q | R | R'],
      bass: drive, comp: '..x.x.', hits: 'x.....|....x.|x.....|....x.|x.....|....x.|x..x..|x.x.x.', groove: 'boss',
    },
  },
  grooves: {
    waltz: [
      { s: 'kick', from: 0, v: 0.6, p: 'x.....' }, { s: 'brush', from: 0, to: 2, v: 0.42, p: '..x.x.' }, { s: 'ride', from: 1, v: 0.75, p: 'X.xxx.|X.x.xx' },
      { s: 'hat', from: 0, v: 0.55, p: '..x.x.' }, { s: 'snare', from: 3, v: 0.42, p: '..x.x.|..x.xo' }, { s: 'tamb', from: 2, v: 0.6, p: '....x.' }, { s: 'bongo', from: 4, v: 0.34, p: 'x.oxo.' },
    ],
    glide: [
      { s: 'ride', from: 0, v: 0.75, p: 'X.xxx.|x.xxX.' }, { s: 'swirl', from: 0, v: 0.45, p: 'x.....' }, { s: 'rim', from: 1, v: 0.4, p: '...x..|....x.' },
      { s: 'kick', from: 1, v: 0.5, p: 'x..o..|x.....' }, { s: 'shaker', from: 2, v: 0.6, p: 'xoxoxo' }, { s: 'bongo', from: 3, v: 0.36, p: '.o.x.x|x..o.x' }, { s: 'tamb', from: 4, v: 0.7, p: '..x.x.' },
    ],
    boss: [
      { s: 'kick', from: 0, v: 0.85, p: 'x..x..|x..x.x' }, { s: 'snare', from: 0, v: 0.58, p: '..x.x.' }, { s: 'ride', from: 0, v: 0.75, p: 'XxxXxx' },
      { s: 'tom', from: 2, v: 0.5, p: '.x..xx|x..x..' }, { s: 'tamb', from: 3, v: 0.75, p: '..X.X.' },
    ],
  },
  fill: [{ s: 'snare', from: 1, v: 0.45, p: '..oxxX' }, { s: 'tom', from: 2, v: 0.45, p: '...xxx' }, { s: 'kick', from: 0, v: 0.55, p: 'x.....' }],
  form: [
    { s: 'A', vamp: true, bars: 4 }, { s: 'A' }, { s: 'A', lead: 'vibes', answer: 'horn' }, { s: 'B' }, { s: 'A' }, { s: 'C' }, { s: 'E' }, { s: 'D' }, { s: 'A', lead: 'horn', answer: 'vibes' }, { s: 'B', lead: 'vibes', answer: 'organ' }, { s: 'C', lead: 'organ' },
    { s: 'E', lead: 'horn', answer: 'vibes' }, { s: 'C', vamp: true, bars: 4 }, { s: 'D', lead: 'organ' }, { s: 'B' }, { s: 'E' }, { s: 'D' },
  ],
  loop: 1,
  boss: { bpm: 184, form: [{ s: 'X' }, { s: 'Y' }, { s: 'X', lead: 'organ' }, { s: 'Y', lead: 'guitar' }] },
};

const LOUNGE: Readonly<Record<string, readonly Lane[]>> = {
  hit: [{ s: 'ride', from: 0, v: 0.8, p: 'X.xxX.xx' }, { s: 'kick', from: 0, v: 0.6, p: 'x...x...' }, { s: 'brush', from: 0, v: 0.45, p: '..x...x.' }],
  soft: [{ s: 'swirl', from: 0, v: 0.5, p: 'x...x...' }, { s: 'hat', from: 0, v: 0.35, p: '..x...x.' }],
};
/** The hero's tune in the major, then the walk home. */
const won: PieceSrc = {
  name: 'Clocking Off', bpm: 116, beats: 4, swing: 0.62, tonic: 2, minor: false, comp: 'keys', gain: 1.12,
  sections: {
    F: {
      chords: 'D6 | G6 A7 | D6 | D6', lead: ['horn', 're A4e D5e E5e F#5q. E5e | D5q B4q C#5q E5q | D5h. rq | R'], answer: ['vibes', 'R | R | re F#5e A5e B5e D6q rq | R'],
      bass: 'D2q A1q D2q F#2q | G2q B1q A1q C#2q | D2h A1h | D2h rh', comp: '..x...x.', hits: '......x.|x...x...|x.......|x.......', groove: 'hit',
    },
    G: {
      chords: 'Dmaj7 | Bm7 | Em7 | A7 | F#m7 | Bm7 | Em7 | A7',
      lead: ['vibes', 'F#5h. E5q | D5h rh | G5h. F#5q | E5h rh | A5h. E5q | F#5h rh | D5q E5q G5q B5q | A5h rh'], answer: ['keys', 'R | rh A4e B4q. | R | rh G4e C#5q. | R | rh D5e B4q. | R | rh C#5e E5q.'],
      bass: two, comp: 'x.......', hits: NONE.replaceAll('R', '........'), groove: 'soft',
    },
  },
  grooves: LOUNGE, fill: [], form: [{ s: 'F', bars: 4 }, { s: 'G' }, { s: 'G', lead: 'horn', answer: 'vibes' }], loop: 1,
};
const lost: PieceSrc = {
  name: 'Sent Home', bpm: 88, beats: 4, swing: 0.62, tonic: 2, minor: true, comp: 'keys', gain: 1.2,
  sections: {
    F: {
      chords: 'Dm6 | Bb7 | A7b9 | Dm6', lead: ['horn', 'A4q. G4e F4h | Ab4q. F4e D4h | G4q. E4e C#4h | D4h. rq'], answer: ['vibes', 'R | R | R | rh re A5e F5e D5e'],
      bass: 'D2h A1h | Bb1h Ab1h | A1h C#2h | D2h. rq', comp: 'x.......', hits: '........|........|........|........', groove: 'soft',
    },
    G: {
      chords: 'Dm6 | Gm6 | Dm6 | A7b9 | Dm6 | Gm6 | Dm6 | A7b9',
      lead: ['keys', 'rh F4q A4q | Bb4h. G4q | A4h rh | rh E4q C#4q | rh F4q A4q | D5h. Bb4q | A4h rh | G4h C#4q E4q'], answer: ['vibes', 'R | R | rh F5e D5q. | R | R | R | rh D5e B4q. | R'],
      bass: two, comp: '....x...', hits: NONE.replaceAll('R', '........'), groove: 'soft',
    },
  },
  grooves: LOUNGE, fill: [], form: [{ s: 'F', bars: 4 }, { s: 'G' }], loop: 1,
};

export const PIECES: Readonly<Record<PieceId, PieceSrc>> = { title, lantern, interchange, towers, pier, won, lost };
