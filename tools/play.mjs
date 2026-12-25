/**
 * Plays the real game in a browser with the bot at the wheel, and takes pictures.
 * node tools/play.mjs <outdir> [--hero nurse] [--stage pier] [--minute 8] [--secs 20] [--every 4] [--size 1280x720] [--touch] [--meta full] [--die] [--keep]
 *  --minute  skips ahead without drawing    --die  one health left    --all  opens every hero and district    --slow 4  pretends the processor is 4 times slower    --noshots  only measure    --firefox, --webkit  another browser
 */
import { chromium, firefox, webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2);
const out = args[0];
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i > 0 ? args[i + 1] : d; };
const flag = (k) => args.includes(`--${k}`);
const [w, h] = opt('size', '1280x720').split('x').map(Number);
const touch = flag('touch');
mkdirSync(out, { recursive: true });
const ff = flag('firefox') || flag('webkit');
const b = ff ? await (flag('webkit') ? webkit : firefox).launch() : await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio', ...(flag('uncap') ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, ...(ff ? {} : { isMobile: touch }), deviceScaleFactor: Number(opt('dpr', touch ? 2 : 1)) });
const p = await ctx.newPage();
const seen = new Set();
const say = (m) => { if (!seen.has(m)) { seen.add(m); console.log(m); } };
p.on('pageerror', (e) => say(`PAGE ERROR ${e.message}\n${e.stack?.split('\n').slice(0, 6).join('\n')}`));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') say(`${m.type()}: ${m.text().slice(0, 300)}`); });
await p.goto(opt('url', 'http://127.0.0.1:5173/'));
await p.waitForFunction(() => 'game' in window && !document.querySelector('#boot'), null, { timeout: 30000 });
await p.evaluate(async (o) => {
  const g = window.game;
  const { think, pickCard } = await import('/tools/bot.ts');
  if (o.all) { const m = await import('/src/meta/milestones.ts'); const q = structuredClone(g.profile.value); q.milestones = [...m.MILESTONE_IDS]; q.beaten = { lantern: 10, interchange: 10, towers: 10, pier: 10 }; q.tutorial = { moved: true, masked: true, revealed: true }; g.profile.value = q; }
  g.selection.value = { hero: o.hero, stage: o.stage, rank: o.rank };
  g.startRun();
  const w = g.world.value;
  if (w.cfg.hero !== o.hero || w.cfg.stage !== o.stage) console.warn(`asked for ${o.hero} ${o.stage}, got ${w.cfg.hero} ${w.cfg.stage}`);
  const mem = { a: 0, t: 0, x: 0, y: 0 };
  const opts = { mask: o.mask, skill: 0.9 };
  while (w.time < o.minute * 60) {
    w.hero.hp = w.stats.maxHp;
    if (w.phase === 'play') w.step(think(w, opts, mem));
    else if (w.phase === 'draft') w.choose(pickCard(w));
    else if (w.phase === 'favour') w.chooseFavour(0);
    else if (w.phase === 'chest') w.closeChest();
    else break;
    w.events.length = 0;
  }
  g.touched();
  if (o.die) w.hero.hp = 1;
  window.bot = { pick: () => pickCard(w), frames: [], hold: false };
  let last = performance.now();
  const tick = (t) => {
    window.bot.frames.push(t - last); last = t;
    if (o.god) w.hero.hp = w.stats.maxHp;
    if (w.phase === 'play' && !window.bot.hold) { const i = think(w, opts, mem); g.touchMove(i.mx, i.my); if (i.mask) g.touchMask(); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, { hero: opt('hero', 'courier'), stage: opt('stage', 'lantern'), rank: Number(opt('rank', '0')), minute: Number(opt('minute', '0')), mask: !flag('nomask'), die: flag('die'), god: flag('god'), all: flag('all') });
if (opt('slow', '')) { const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(opt('slow', '1')) }); }
const every = Number(opt('every', '4')) * 1000;
const end = Date.now() + Number(opt('secs', '16')) * 1000;
let n = 0;
let next = Date.now() + 600;
let shown = '';
const shot = async (k) => { await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${k}.png` }); };
while (Date.now() < end) {
  const s = await p.evaluate(() => { const g = window.game; const q = g.world.value; return { phase: g.outcome.value ? 'payslip' : q?.phase ?? 'none', id: g.beat.value, cover: q?.hero.identity === 'cover' }; });
  if (s.phase === 'play') {
    if (!flag('noshots') && s.cover && !shown.includes('cover')) { shown += 'cover'; await p.waitForTimeout(900); await shot('cover'); }
    if (!flag('noshots') && Date.now() > next) { await shot('play'); next = Date.now() + every; }
  } else if (s.phase === 'payslip') { await p.waitForTimeout(2500); await shot('payslip'); break; }
  else if (s.phase === 'won') { await p.waitForTimeout(2500); await shot('won'); await p.evaluate(() => window.game.endRun()); }
  else if (s.phase === 'draft' || s.phase === 'favour' || s.phase === 'chest') {
    if (!flag('noshots') && !shown.includes(s.phase)) { shown += s.phase; await p.waitForTimeout(1400); await shot(s.phase); }
    await p.evaluate(() => { const g = window.game; const q = g.world.value; if (q.phase === 'draft') q.choose(window.bot.pick()); else if (q.phase === 'favour') q.chooseFavour(0); else if (q.phase === 'chest') q.closeChest(); g.touched(); });
  }
  await p.waitForTimeout(60);
}
const perf = await p.evaluate(() => {
  const f = window.bot.frames.slice(5).sort((a, c) => a - c);
  const at = (q) => +(f[Math.floor(f.length * q)] ?? 0).toFixed(1);
  const g = window.game; const r = g.view?.renderer?.info?.render;
  const q = g.world.value;
  return { frames: f.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(0.9999), enemies: q?.enemies.n, time: q?.time.toFixed(0), level: q?.hero.level, draws: r?.calls, tris: r?.triangles, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) };
});
console.log(JSON.stringify(perf));
await b.close();
