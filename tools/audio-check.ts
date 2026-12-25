/** Proves the scores: bars add up, held notes fit their chords, players do not grind, no section is missing. `npx tsx tools/audio-check.ts [--print] [piece]` */
import { MAX_LEVEL, PART_FROM, piece, playBar, type Pitched } from '../src/audio/arrange';
import { PIECES, type PieceId, type Turn, type Voice } from '../src/audio/pieces';
import { chordAt, grinds, type Note } from '../src/audio/theory';

const args = process.argv.slice(2);
const print = args.includes('--print');
const ids = (Object.keys(PIECES) as PieceId[]).filter((id) => args.every((a) => a.startsWith('--') || a === id));
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const name = (m: number): string => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
const RANGE: Record<Voice, readonly [number, number]> = { bass: [28, 52], vibes: [53, 88], keys: [48, 84], organ: [48, 86], guitar: [50, 86], horn: [52, 88] };
const problems: string[] = [];
let checked = 0;

for (const id of ids) {
  const p = piece(id);
  const { src } = p;
  const districts = ['lantern', 'interchange', 'towers', 'pier'];
  const boss = new Set(src.boss?.form.map((t) => t.s) ?? []);
  const ordinary = [...p.sections.keys()].filter((k) => !boss.has(k));
  if (districts.includes(id) && (ordinary.length < 4 || boss.size < 2)) problems.push(`${id}: ${ordinary.length} sections, ${boss.size} for the boss`);

  for (const [key, s] of p.sections) {
    const bars = Math.round((s.chords.at(-1)!.beat + s.chords.at(-1)!.dur) / src.beats);
    if (districts.includes(id) && bars !== 8) problems.push(`${id} ${key}: ${bars} bars`);
    for (const [part, list] of [['lead', s.lead], ['answer', s.answer], ['bass', s.bass ?? []]] as const) {
      const len = list.length ? Math.max(...list.map((n) => n.beat + n.dur)) : 0;
      if (len > bars * src.beats + 0.01) problems.push(`${id} ${key} ${part}: runs past the end`);
      if (print && list.length) console.log(`\n${id} ${key} ${part}`);
      list.forEach((n: Note, i) => {
        checked++;
        const c = chordAt(s.chords, n.beat);
        const inside = c.quality.tones.includes(((n.midi - c.root) % 12 + 12) % 12);
        const step = [list[i - 1], list[i + 1]].some((o) => o && Math.abs(o.midi - n.midi) <= 2 && Math.abs(o.midi - n.midi) > 0);
        const held = part === 'bass' ? n.dur > 1.2 : n.dur >= 0.85;
        if (print) console.log(`  bar ${Math.floor(n.beat / src.beats) + 1} beat ${(n.beat % src.beats + 1).toFixed(2)} ${name(n.midi).padEnd(4)} ${n.dur.toFixed(2)} over ${c.name.padEnd(7)} ${inside ? '' : held ? 'CLASH' : 'passing'}`);
        if (!inside && (held || !step)) problems.push(`${id} ${key} ${part} bar ${Math.floor(n.beat / src.beats) + 1} beat ${(n.beat % src.beats + 1).toFixed(1)}: ${name(n.midi)} (${n.dur.toFixed(2)}) over ${c.name}${held ? '' : ', no step'}`);
        const over = chordAt(s.chords, n.beat + n.dur - 0.3);
        if (n.dur > 0.6 && over !== c && part !== 'bass' && !over.quality.tones.includes(((n.midi - over.root) % 12 + 12) % 12)) problems.push(`${id} ${key} ${part} bar ${Math.floor(n.beat / src.beats) + 1}: ${name(n.midi)} hangs into ${over.name}`);
      });
    }
  }

  // The band as played, every player in, three times through so the improvised bass varies.
  const forms: (readonly Turn[])[] = [src.form, ...(src.boss ? [src.boss.form] : [])];
  let seconds = 0;
  forms.forEach((form, f) => {
    for (let pass = 0; pass < 3; pass++) for (const turn of form) {
      const bars = turn.bars ?? 8;
      if (pass === 0 && f === 0) seconds += (bars * src.beats * 60) / src.bpm;
      let hang: Pitched[] = [];
      for (let bar = 0; bar < bars; bar++) {
        const played = playBar(p, turn, bar, pass, MAX_LEVEL);
        const notes = [...hang, ...played.events.filter((e): e is Pitched => e.kind === 'note')];
        for (const n of notes) {
          const voice = n.voice;
          if (voice !== 'stab') { const [lo, hi] = RANGE[voice]; if (n.midi < lo || n.midi > hi) problems.push(`${id} ${turn.s} ${n.part}: ${name(n.midi)} is outside the ${voice}`); }
          if (n.part === 'bass' && n.at >= 0 && n.at < 0.06) {
            const c = chordAt(played.chords, bar * src.beats);
            if (!c.quality.tones.includes(((n.midi - c.root) % 12 + 12) % 12)) problems.push(`${id} ${turn.s} bar ${bar + 1}: bass ${name(n.midi)} under ${c.name}`);
          }
        }
        for (let i = 0; i < notes.length; i++) for (let j = i + 1; j < notes.length; j++) {
          const a = notes[i]!; const b = notes[j]!;
          if (!grinds(a.midi, b.midi) || (a.part === b.part && a.voice === b.voice)) continue;
          const overlap = Math.min(a.at + a.dur, b.at + b.dur) - Math.max(a.at, b.at);
          // The flat ninth over its own root is the sound of the chord, and an eighth-note bass approach is gone before it grinds.
          const c = chordAt(played.chords, bar * src.beats + Math.max(0, a.at, b.at) + 0.02);
          if (c.name.endsWith('7b9') && Math.min(a.midi, b.midi) % 12 === c.root) continue;
          if (overlap > (a.part === 'bass' || b.part === 'bass' ? 0.5 : 0.3)) problems.push(`${id} ${turn.s} bar ${bar + 1}: ${a.part} ${name(a.midi)} against ${b.part} ${name(b.midi)} for ${overlap.toFixed(2)}`);
        }
        hang = notes.filter((n) => n.at + n.dur > src.beats).map((n) => ({ ...n, at: n.at - src.beats }));
      }
    }
  });
  console.log(`${id.padEnd(12)} ${src.name.padEnd(24)} ${src.bpm} bpm ${src.beats}/4  sections ${ordinary.join('')}${boss.size ? ` + boss ${[...boss].join('')}` : ''}  form ${src.form.map((t) => t.s).join('')}  ${(seconds / 60).toFixed(1)} min before it repeats`);
}
const unique = [...new Set(problems)];
console.log(`\n${checked} written notes checked. Players join at: ${Object.entries(PART_FROM).map(([k, v]) => `${k} ${v}`).join(', ')}`);
console.log(unique.length ? `${unique.length} PROBLEMS\n${unique.join('\n')}` : 'No problems.');
process.exit(unique.length ? 1 : 0);
