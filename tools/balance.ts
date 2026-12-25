/**
 * Plays many bot runs in parallel and prints balance tables.
 *   npm run balance -- [--runs 3] [--hero nurse] [--stage pier] [--rank 0] [--skill 0.8] [--nomask] [--meta mid]  [--journey] [--short]
 * --journey gives each district the permanent upgrades a player typically has by then.
 */
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { HERO_IDS, POWER_IDS, STAGE_IDS, type HeroId, type StageId, type StatMods } from '../src/sim/types';
import { play, type Result } from './bot';

const args = process.argv.slice(2);
const opt = (k: string, d: string): string => { const i = args.indexOf(`--${k}`); return i >= 0 ? (args[i + 1] ?? d) : d; };
const flag = (k: string): boolean => args.includes(`--${k}`);
const METAS: Record<string, StatMods> = {
  none: {},
  mid: { damage: 0.12, haste: 0.03, maxHp: 25, regen: 0.12, area: 0.04, xp: 0.08, armor: 1, moveSpeed: 0.03, ambush: 0.08, magnet: 0.3, rerolls: 2 },
  late: { damage: 0.26, haste: 0.09, maxHp: 45, regen: 0.36, area: 0.12, xp: 0.16, armor: 1, moveSpeed: 0.06, ambush: 0.24, magnet: 0.45, luck: 0.12, duration: 0.1, coverTime: 0.12, rerolls: 4 },
  full: { damage: 0.4, haste: 0.12, maxHp: 70, regen: 0.48, armor: 2, area: 0.16, duration: 0.15, moveSpeed: 0.09, magnet: 0.6, xp: 0.2, luck: 0.24, ambush: 0.32, coverTime: 0.24, revives: 1, rerolls: 5 },
};

interface Job { hero: HeroId; stage: StageId; seed: number }
const jobs: Job[] = [];
const runs = Number(opt('runs', '3'));
for (const hero of HERO_IDS) for (const stage of STAGE_IDS) for (let k = 0; k < runs; k++) {
  if (opt('hero', hero) !== hero || opt('stage', stage) !== stage) continue;
  jobs.push({ hero, stage, seed: 1000 + k * 77 + HERO_IDS.indexOf(hero) * 13 + STAGE_IDS.indexOf(stage) });
}

if (flag('shard')) {
  const n = Number(opt('of', '1'));
  const at = Number(opt('shard', '0'));
  for (let i = at; i < jobs.length; i += n) {
    const r = play({ ...jobs[i]!, rank: Number(opt('rank', '0')), meta: METAS[flag('journey') ? ({ lantern: 'none', interchange: 'mid', towers: 'late', pier: 'full' })[jobs[i]!.stage] : opt('meta', 'none')] ?? {} }, { mask: !flag('nomask'), skill: Number(opt('skill', '0.8')) });
    process.stdout.write(`${JSON.stringify(r)}\n`);
  }
} else {
  const n = Math.max(1, Math.min(10, availableParallelism() - 4, jobs.length));
  const results: Result[] = [];
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise<void>((done, fail) => {
    const c = spawn(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), ...args, '--shard', String(i), '--of', String(n)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let text = '';
    c.stdout.on('data', (d: Buffer) => { text += d.toString(); });
    c.on('close', (code) => { for (const l of text.split('\n')) if (l) results.push(JSON.parse(l) as Result); if (code) fail(new Error(`shard ${i} exited ${code}`)); else done(); });
  })));
  report(results);
}

function report(rs: Result[]): void {
  const avg = (a: number[]): number => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
  const row = (name: string, a: Result[]): void => console.log(name.padEnd(14), `win ${String(Math.round(avg(a.map((r) => +r.won)) * 100)).padStart(3)}%`, `time ${avg(a.map((r) => r.time / 60)).toFixed(1).padStart(5)}`, `lv ${avg(a.map((r) => r.level)).toFixed(0).padStart(3)}`, `kills ${avg(a.map((r) => r.kills)).toFixed(0).padStart(5)}`, `wages ${avg(a.map((r) => r.wages)).toFixed(0).padStart(4)}`, `calls ${avg(a.map((r) => r.calls)).toFixed(1)}`, `evo ${avg(a.map((r) => r.evolutions)).toFixed(1)}`, `amb ${avg(a.map((r) => r.ambushes)).toFixed(0)}`, `blown ${avg(a.map((r) => r.blown)).toFixed(0)}`, `peak ${Math.max(...a.map((r) => r.peak))}`);
  console.log(`\n${rs.length} runs`);
  row('ALL', rs);
  for (const s of STAGE_IDS) { const a = rs.filter((r) => r.stage === s); if (a.length) row(s, a); }
  console.log('');
  for (const h of HERO_IDS) { const a = rs.filter((r) => r.hero === h); if (a.length) row(h, a); }
  const lost = rs.filter((r) => !r.won).map((r) => r.time / 60).sort((a, b) => a - b);
  console.log('\ndeaths at', lost.map((t) => t.toFixed(1)).join(' '));
  console.log('level by minute', Array.from({ length: 16 }, (_, m) => avg(rs.filter((r) => r.levelsAt[m] !== undefined).map((r) => r.levelsAt[m]!)).toFixed(0)).join(' '));
  // Share of run damage per slot, compared with an even split. 1.0 is fair.
  if (flag('short')) return;
  console.log('\npower        picked  share/fair  share/fair evolved   win% with');
  const table = POWER_IDS.map((id) => {
    const plain: number[] = []; const evo: number[] = []; const wins: number[] = [];
    for (const r of rs) {
      const total = Object.values(r.dealt).reduce((s, x) => s + x, 0) || 1;
      const n = Object.keys(r.dealt).length;
      for (const [k, v] of Object.entries(r.dealt)) { if (k.replace('*', '') !== id) continue; (k.endsWith('*') ? evo : plain).push((v / total) * n); wins.push(+r.won); }
    }
    return { id, n: plain.length + evo.length, plain: avg(plain), evo: avg(evo), ne: evo.length, win: avg(wins) };
  }).sort((a, b) => (b.plain * (b.n - b.ne) + b.evo * b.ne) / Math.max(1, b.n) - (a.plain * (a.n - a.ne) + a.evo * a.ne) / Math.max(1, a.n));
  for (const t of table) console.log(t.id.padEnd(12), String(t.n).padStart(5), t.plain.toFixed(2).padStart(10), `${t.evo.toFixed(2)} (${t.ne})`.padStart(16), `${Math.round(t.win * 100)}%`.padStart(12));
}
