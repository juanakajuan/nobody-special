/**
 * Renders audio offline through the real engine and writes WAVs. Needs the dev server.
 *   node tools/audio-render.mjs <out folder> theme <piece> <level 0-4> [boss] [seconds]
 *   node tools/audio-render.mjs <out folder> themes [seconds]      every district at every level, and every boss
 *   node tools/audio-render.mjs <out folder> run <stage> <hero> <skip seconds> <seconds> [seed]
 *   node tools/audio-render.mjs <out folder> stems <piece...>       each player alone
 *   node tools/audio-render.mjs <out folder> stress                a whole night in each district, for voice counts
 *   node tools/audio-render.mjs <out folder> sounds                every recipe, 2.5 s apart
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, what, ...rest] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium' });
async function job(name, method, args) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 300)); });
  await page.routeWebSocket(/.*/, () => {}); // other people's edits must not reload a render half-way
  await page.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}/audio.html`);
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 20000 });
  const t0 = Date.now();
  const { data, ...info } = await page.evaluate(([m, a]) => window.bench[m](...a), [method, args]);
  writeFileSync(`${out}/${name}.wav`, Buffer.from(data, 'base64'));
  if (Object.keys(info).length > 1) writeFileSync(`${out}/${name}.json`, JSON.stringify(info));
  console.log(`${name}: peak ${(20 * Math.log10(info.peak)).toFixed(1)} dB, rendered in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.close();
}
const jobs = [];
if (what === 'theme') { const boss = rest.includes('boss'); const s = Number(rest.filter((x) => x !== 'boss')[2] ?? 60); jobs.push([`${rest[0]}-${boss ? 'boss' : rest[1]}`, 'theme', [rest[0], Number(rest[1]), boss, s, null]]); }
if (what === 'themes') {
  const s = Number(rest[0] ?? 60);
  for (const id of ['title', 'lantern', 'interchange', 'towers', 'pier']) for (const l of id === 'title' ? [2] : [0, 1, 2, 3, 4]) jobs.push([`${id}-${l}`, 'theme', [id, l, false, s, null]]);
  for (const id of ['lantern', 'interchange', 'towers', 'pier']) jobs.push([`${id}-boss`, 'theme', [id, 4, true, s, null]]);
  for (const id of ['won', 'lost']) jobs.push([id, 'theme', [id, 2, false, s, null]]);
}
if (what === 'stems') for (const id of rest) for (const part of ['bass', 'drums', 'lead', 'answer', 'comp', 'hits']) jobs.push([`${id}-${part}`, 'theme', [id, 4, false, 60, part]]);
if (what === 'run') jobs.push([`run-${rest[0]}`, 'run', [rest[0], rest[1], Number(rest[2]), Number(rest[3]), Number(rest[4] ?? 5)]]);
if (what === 'stress') [['lantern', 'courier'], ['interchange', 'crossing'], ['towers', 'electrician'], ['pier', 'cat']].forEach(([s, h], i) => jobs.push([`stress-${s}`, 'run', [s, h, 0, 960, 11 + i, 8000]]));
if (what === 'sounds') jobs.push(['sounds', 'sounds', []]);
await Promise.all(Array.from({ length: 5 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await job(...j); }));
await browser.close();
