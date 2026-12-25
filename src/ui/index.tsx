import '@fontsource-variable/overpass/wght.css';
import '@fontsource-variable/overpass-mono/wght.css';
import '@fontsource/shantell-sans/latin-500.css';
import './css/base.css';
import './css/parts.css';
import './css/title.css';
import './css/select.css';
import './css/flat.css';
import './css/board.css';
import './css/codex.css';
import './css/records.css';
import './css/settings.css';
import './css/hud.css';
import './css/cards.css';
import './css/sheets.css';
import { effect } from '@preact/signals';
import { render } from 'preact';
import type { App } from '../app/api';
import { AppProvider, handleNav } from './nav';
import { Run } from './run/Run';
import { Codex } from './screens/Codex';
import { Credits } from './screens/Credits';
import { Flat } from './screens/Flat';
import { Milestones } from './screens/Milestones';
import { Records } from './screens/Records';
import { Select } from './screens/Select';
import { Settings } from './screens/Settings';
import { Title } from './screens/Title';
import { useApp } from './nav';
import { applyFit } from './viewport';

function Screens() {
  const app = useApp();
  const home = (): void => { app.screen.value = 'title'; };
  switch (app.screen.value) {
    case 'title': return <Title />;
    case 'select': return <Select onBack={home} />;
    case 'flat': return <Flat onBack={home} />;
    case 'milestones': return <Milestones onBack={home} />;
    case 'codex': return <Codex onBack={home} />;
    case 'records': return <Records onBack={home} />;
    case 'settings': return <Settings onBack={home} />;
    case 'credits': return <Credits onBack={home} />;
    case 'run': return <Run />;
  }
}

/** Keys that would scroll the page or press the focused button by themselves. The app turns them into `Nav`. */
const OWN_KEYS = new Set(['Enter', 'Space', 'NumpadEnter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function mountUi(root: HTMLElement, app: App): void {
  root.classList.add('ui');
  root.dataset.nav = app.device.value === 'touch' ? 'off' : 'on';
  const mute = (e: KeyboardEvent): void => { if (OWN_KEYS.has(e.code) && !(e.target instanceof HTMLTextAreaElement)) e.preventDefault(); };
  root.addEventListener('keydown', mute);
  root.addEventListener('keyup', mute);
  root.addEventListener('pointerdown', () => { root.dataset.nav = 'off'; }, true);
  root.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX !== 0 || e.movementY !== 0)) root.dataset.nav = 'off'; }, true);
  root.addEventListener('contextmenu', (e) => { if (!(e.target instanceof HTMLTextAreaElement)) e.preventDefault(); });
  // Browsers only turn the first finger into clicks. With a thumb still on the stick, a card is tapped by the second.
  let second: { id: number; at: Element } | null = null;
  let tapped = -1e9;
  const button = (e: PointerEvent): HTMLElement | null => (e.target instanceof Element ? e.target.closest<HTMLElement>('[role="dialog"] button:not([disabled])') : null);
  root.addEventListener('pointerdown', (e) => { const at = button(e); if (e.pointerType === 'touch' && !e.isPrimary && at) second = { id: e.pointerId, at }; });
  root.addEventListener('pointerup', (e) => {
    if (second?.id !== e.pointerId) return;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('button');
    if (under && under === second.at) { under.click(); tapped = performance.now(); }
    second = null;
  });
  // Where the browser does send that click as well, one is enough.
  root.addEventListener('click', (e) => { if (e.isTrusted && performance.now() - tapped < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  // Safari zooms on pinch and double tap whatever the viewport tag says.
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  const refit = (): void => applyFit(root, app.profile.value.settings.uiScale);
  addEventListener('resize', refit);
  effect(refit);
  effect(() => { root.dataset.device = app.device.value; });
  effect(() => { root.dataset.calm = String(app.profile.value.settings.reduceFlashes); });
  app.onNav((n) => handleNav(app, root, n));
  render(<AppProvider value={app}><Screens /></AppProvider>, root);
}
