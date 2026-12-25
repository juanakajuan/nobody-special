/** Clicks through the real game and takes pictures. node tools/tour.mjs <outdir> [width] [height] [--touch] [--url http://...] */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [out, w = '1280', h = '720'] = process.argv.slice(2);
const touch = process.argv.includes('--touch');
const at = process.argv.indexOf('--url');
const url = at > 0 ? process.argv[at + 1] : 'http://127.0.0.1:5173/';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
const p = await ctx.newPage();
const seen = new Set();
const say = (m) => { if (!seen.has(m)) { seen.add(m); console.log(m); } };
p.on('pageerror', (e) => say(`PAGE ERROR ${e.message}\n${e.stack?.split('\n').slice(0, 5).join('\n')}`));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') say(`${m.type()}: ${m.text().slice(0, 300)}`); });
p.on('requestfailed', (r) => say(`failed: ${r.url()}`));
const t0 = Date.now();
await p.goto(url);
await p.waitForFunction(() => 'game' in window && !document.querySelector('#boot'), null, { timeout: 30000 });
console.log('boot ms', Date.now() - t0);
const shot = async (n) => { await p.screenshot({ path: `${out}/${n}.png` }); };
await p.waitForTimeout(1500);
await shot('01-title');
for (const s of ['select', 'flat', 'milestones', 'codex', 'records', 'settings', 'credits']) {
  await p.evaluate((x) => { window.game.screen.value = x; }, s);
  await p.waitForTimeout(700);
  await shot(`02-${s}`);
}
await b.close();
