/**
 * Fills in public/audio, which is not in git. Runs by itself before `npm run dev`, `build` and `deploy`.
 * A worktree copies from the main checkout. A fresh clone, on any computer, downloads from the live game.
 */
import { execFileSync } from 'node:child_process';
import { constants, copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIVE = 'https://nobody-special.juanix.workers.dev';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const here = join(root, 'public/audio');
const sounds = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.mp3')) : []);

function mainCheckout(): string | null {
  try {
    return dirname(resolve(root, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: root, encoding: 'utf8' }).trim()));
  } catch {
    return null;
  }
}

async function get(path: string): Promise<Response> {
  const res = await fetch(`${LIVE}/${path}`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res;
}

async function download(): Promise<number> {
  // The offline worker names every file of the game, so it doubles as the list.
  const names = [...new Set([...(await (await get('sw.js')).text()).matchAll(/"\.\/audio\/([\w-]+\.mp3)"/g)].flatMap((m) => m[1] ?? []))];
  if (names.length === 0) throw new Error('the live game lists no sounds');
  // All or nothing: half a set would look complete the next time.
  const part = `${here}.part`;
  rmSync(part, { recursive: true, force: true });
  mkdirSync(part, { recursive: true });
  await Promise.all(names.map(async (f) => writeFileSync(join(part, f), Buffer.from(await (await get(`audio/${f}`)).arrayBuffer()))));
  rmSync(here, { recursive: true, force: true });
  renameSync(part, here);
  return names.length;
}

const main = mainCheckout();
if (main && main !== root) {
  const have = new Set(sounds(here));
  const missing = sounds(join(main, 'public/audio')).filter((f) => !have.has(f));
  mkdirSync(here, { recursive: true });
  for (const f of missing) copyFileSync(join(main, 'public/audio', f), join(here, f), constants.COPYFILE_FICLONE);
  if (missing.length > 0) console.log(`Copied ${missing.length} sounds from ${main}`);
}
if (sounds(here).length === 0) {
  try {
    console.log(`Downloaded ${await download()} sounds from the live game`);
  } catch (e) {
    console.warn(`No sounds, so the game will be silent. ${e instanceof Error ? e.message : String(e)}`);
  }
}
