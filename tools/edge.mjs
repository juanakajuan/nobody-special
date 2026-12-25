/** Checks the awkward moments: closing the tab on a win, keys held through a card pick, rebinding. node tools/edge.mjs [url] */
import { chromium } from 'playwright';
const [url = 'http://127.0.0.1:5173/'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
let failed = 0;
const check = (name, ok, got) => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : JSON.stringify(got)); };
const open = async () => {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => check(`no page error: ${e.message}`, false));
  await p.goto(url);
  await p.waitForFunction(() => 'game' in window && !document.querySelector('#boot'));
  await p.waitForTimeout(500);
  return p;
};
const start = async (p) => {
  await p.keyboard.press('Enter'); await p.waitForTimeout(700); await p.keyboard.press('KeyX');
  await p.waitForFunction(() => window.game.screen.value === 'run' && window.game.world.value?.phase === 'play');
};
const totals = (p) => p.evaluate(() => { const t = window.game.profile.value; return { runs: t.totals.runs, wins: t.totals.wins, history: t.history.length }; });

let p = await open();
await start(p);
await p.evaluate(() => { const w = window.game.world.value; w.stats.maxHp = 1e6; w.hero.hp = 1e6; });

await p.keyboard.down('KeyD');
await p.waitForTimeout(300);
await p.evaluate(() => { const w = window.game.world.value; w.gainXp(w.hero.xpNext + 1); });
await p.waitForFunction(() => window.game.world.value.phase === 'draft');
await p.waitForTimeout(900);
await p.keyboard.press('Digit1');
await p.waitForFunction(() => window.game.world.value.phase === 'play');
const x0 = await p.evaluate(() => window.game.world.value.hero.x);
await p.waitForTimeout(700);
const x1 = await p.evaluate(() => window.game.world.value.hero.x);
check('still walking after a card pick', x1 - x0 > 1, { x0, x1 });
await p.keyboard.up('KeyD');
await p.waitForTimeout(300);
const x2 = await p.evaluate(() => window.game.world.value.hero.x);
await p.waitForTimeout(400);
const x3 = await p.evaluate(() => window.game.world.value.hero.x);
check('stops when the key is let go', Math.abs(x3 - x2) < 1, { x2, x3 });

await p.keyboard.press('KeyP'); await p.waitForTimeout(400);
const paused = await p.evaluate(() => window.game.paused.value);
await p.keyboard.press('KeyP'); await p.waitForTimeout(400);
check('P pauses and P resumes', paused && !(await p.evaluate(() => window.game.paused.value)), { paused });

await p.evaluate(() => { const w = window.game.world.value; w.time = 600; });
await p.evaluate(() => { const w = window.game.world.value; w.atWin = structuredClone(w.tally); w.phase = 'won'; });
await p.waitForTimeout(600);
await p.close({ runBeforeUnload: true });
await new Promise((r) => setTimeout(r, 500));
p = await open();
const t = await totals(p);
check('a win survives closing the tab, once', t.runs === 1 && t.wins === 1 && t.history === 1, t);

await start(p);
await p.evaluate(() => { const w = window.game.world.value; w.stats.maxHp = 1e6; w.hero.hp = 1e6; w.time = 600; w.atWin = structuredClone(w.tally); w.phase = 'won'; });
await p.waitForTimeout(500);
await p.evaluate(() => { window.game.world.value.goEndless(); const w = window.game.world.value; w.director.nextBoss = w.time; });
await p.waitForFunction(() => window.game.world.value.bosses.length > 0, undefined, { timeout: 10000 }).then(() => check('a boss turns up in a double shift', true), () => check('a boss turns up in a double shift', false));
await p.evaluate(() => { const w = window.game.world.value; w.stats.revives = 0; w.hero.hp = 1; w.phase = 'lost'; });
await p.waitForFunction(() => window.game.outcome.value !== null, undefined, { timeout: 8000 });
const t2 = await totals(p);
check('falling after a win still counts as one win', t2.runs === 2 && t2.wins === 2 && t2.history === 2, t2);

const keys = await p.evaluate(() => { const g = window.game; const names = Object.keys(g).concat(Object.getOwnPropertyNames(Object.getPrototypeOf(g))); return { names: names.filter((n) => /bind|capture/i.test(n)), keys: g.profile.value.settings.keys }; });
await p.evaluate(() => { window.game.rebind('pause', 'Space'); });
const after = await p.evaluate(() => window.game.profile.value.settings.keys);
check('Escape is never handed to another action', Object.entries(after).every(([a, k]) => a === 'pause' || !k.includes('Escape')) && Object.values(after).every((k) => k.length > 0), { keys, after });
await b.close();
console.log(failed ? `${failed} failed` : 'all good');
process.exitCode = failed ? 1 : 0;
