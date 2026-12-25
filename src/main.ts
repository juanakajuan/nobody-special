import { Game } from './app/game';
import { mountUi } from './ui';

const canvas = document.querySelector<HTMLCanvasElement>('#stage');
const root = document.querySelector<HTMLElement>('#ui');
if (!canvas || !root) throw new Error('index.html is missing #stage or #ui');

try {
  const game = new Game(canvas);
  mountUi(root, game);
  document.querySelector('#boot')?.remove();
  if (import.meta.env.DEV) Object.assign(window, { game });
  if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') void navigator.serviceWorker.register('./sw.js').catch(() => undefined);
} catch (e) {
  const boot = document.querySelector('#boot');
  if (boot) boot.textContent = 'This game needs WebGL 2, and this browser could not start it. Try updating the browser or turning on hardware acceleration.';
  throw e;
}
