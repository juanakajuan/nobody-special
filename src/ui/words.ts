import type { Device, Nav } from '../app/api';
import { HEROES } from '../sim/data/heroes';
import { GEAR } from '../sim/data/gear';
import { POWERS } from '../sim/data/powers';
import { STAGES } from '../sim/data/stages';
import { MILESTONES, unlockHint, type MilestoneId, type Unlock } from '../meta/milestones';

export const int = (n: number): string => Math.round(n).toLocaleString('en-GB');
export const brief = (n: number): string => (n < 10_000 ? int(n) : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e5 ? 1 : 0)}k` : `${(n / 1e6).toFixed(1)}m`);
export const percent = (n: number): string => `${Math.round(n * 100)}%`;

/** The clock on the wall. One in-game hour is 100 seconds and the night starts at 9 pm. */
export function nightTime(clock: number, step = 1): { time: string; half: 'am' | 'pm' } {
  const mins = Math.floor((clock * 0.6) / step) * step + 21 * 60;
  const h = Math.floor(mins / 60) % 24;
  return { time: `${h % 12 === 0 ? 12 : h % 12}:${String(mins % 60).padStart(2, '0')}`, half: h < 12 ? 'am' : 'pm' };
}
export const nightText = (clock: number): string => {
  const t = nightTime(clock);
  return `${t.time} ${t.half}`;
};
/** Real minutes and seconds. */
export const span = (s: number): string => {
  const m = Math.floor(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
};
export const day = (at: number): string => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** What each menu action is bound to. The app reads this too, so prompts and behaviour cannot drift apart. */
export const NAV_KEYS: Readonly<Record<Nav, readonly string[]>> = {
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  ok: ['Enter', 'Space'], back: ['Escape', 'Backspace'], tabLeft: ['KeyQ'], tabRight: ['KeyE'], alt1: ['KeyR'], alt2: ['KeyX'],
};
const PAD: Readonly<Record<Nav, string>> = { up: 'Up', down: 'Down', left: 'Left', right: 'Right', ok: 'A', back: 'B', tabLeft: 'LB', tabRight: 'RB', alt1: 'Y', alt2: 'X' };

const KEY_WORDS: Readonly<Record<string, string>> = {
  ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'R Shift', ControlLeft: 'Ctrl',
  ControlRight: 'R Ctrl', AltLeft: 'Alt', AltRight: 'R Alt', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: '\'',
  Comma: ',', Period: '.', Slash: '/', Backslash: '\\',
};
export const keyName = (code: string): string => KEY_WORDS[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
export function promptFor(nav: Nav, device: Device): string | null {
  return device === 'touch' ? null : device === 'gamepad' ? PAD[nav] : keyName(NAV_KEYS[nav][0] ?? '');
}

export function unlockName(u: Unlock): string {
  switch (u.kind) {
    case 'hero': return HEROES[u.id].alias;
    case 'stage': return STAGES[u.id].name;
    case 'power': return POWERS[u.id].name;
    case 'gear': return GEAR[u.id].name;
    case 'wages': return `${int(u.amount)} wages`;
  }
}
export const unlockKind = (u: Unlock): string => ({ hero: 'New hero', stage: 'New district', power: 'New power', gear: 'New gear', wages: 'Paid' })[u.kind];

/** How to open something locked, without giving secrets away. */
export function howTo(kind: Unlock['kind'], id: string): string {
  const m: MilestoneId | null = unlockHint(kind, id);
  if (!m) return 'Locked.';
  return MILESTONES[m].secret ? 'Secret. It is always a cat.' : `${MILESTONES[m].text}.`;
}
/** The interface font has no right arrow, and words read better anyway. */
export const plain = (s: string): string => s.replace(/ → /g, ' to ');
