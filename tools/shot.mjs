/** node tools/shot.mjs "<url path>" out.png [width] [height]. Needs `npm run dev` on port 5173 (or PORT). */
import { chromium } from 'playwright';
const [path, out, w = '1400', h = '900'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 500)); });
await p.goto(`http://127.0.0.1:${process.env.PORT ?? 5173}${path}`);
await p.waitForFunction(() => document.title === 'ready', null, { timeout: 20000 }).catch(() => console.log('never became ready'));
await p.waitForTimeout(150);
await p.screenshot({ path: out });
await b.close();
