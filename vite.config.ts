import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import preact from '@preact/preset-vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig, type Plugin } from 'vite';

/** The worker itself, and Cloudflare's settings, which it reads but never hands out. */
const NOT_SERVED = new Set(['sw.js', '_headers']);

/** Writes a service worker that keeps the whole game available offline. New build, new cache. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const out = this.environment.config.build.outDir;
      const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !NOT_SERVED.has(f.name)).map((f) => relative(out, join(f.parentPath, f.name))).sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
      const cache = `nobody-special-${hash.digest('hex').slice(0, 12)}`;
      writeFileSync(join(out, 'sw.js'), `const CACHE = ${JSON.stringify(cache)};
const FILES = ${JSON.stringify(['./', ...files.map((f) => `./${f}`)])};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('nobody-special-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Pages come from the network first so an update shows up on the next visit. Everything else has a hashed name.
  // Many hosts answer with Vary: Origin, which would make every script miss the cache.
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('./', { ignoreVary: true })));
  else e.respondWith(caches.match(e.request, { ignoreVary: true }).then((hit) => hit ?? fetch(e.request)));
});
`);
    },
  };
}

/** Shown in Credits, so a tester can say which build they played. */
function build(): string {
  try {
    const day = execFileSync('git', ['log', '-1', '--format=%cs %h'], { encoding: 'utf8' }).trim();
    return execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }) ? `${day}, edited` : day;
  } catch {
    return 'local';
  }
}

export default defineConfig({
  base: './',
  // `npm run build` makes a plain dist/ for any host. `npm run deploy` sets this to lay the same files out for Cloudflare.
  plugins: [preact(), offline(), process.env.HOST_FOR === 'cloudflare' && cloudflare()],
  define: { __BUILD__: JSON.stringify(build()) },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
  server: { host: '127.0.0.1' },
});
