import { createContext, type ComponentChildren } from 'preact';
import { useContext, useLayoutEffect, useRef } from 'preact/hooks';
import type { App, Nav } from '../app/api';

const Ctx = createContext<App | null>(null);
export const AppProvider = Ctx.Provider;
export function useApp(): App {
  const app = useContext(Ctx);
  if (!app) throw new Error('No app in context');
  return app;
}

/** What the screen on top does with the buttons that are not movement. */
export interface ScopeKeys {
  back?: (() => void) | undefined;
  tab?: ((by: -1 | 1) => void) | undefined;
  alt1?: (() => void) | undefined;
  alt2?: (() => void) | undefined;
  /** Return true to swallow OK instead of pressing what has focus. */
  ok?: (() => boolean) | undefined;
}
interface Entry { readonly el: HTMLElement; keys: ScopeKeys; last: HTMLElement | null }

/** Screens stack: pause sits over the street, settings over pause. Only the top one hears the player. */
const stack: Entry[] = [];
const FOCUSABLE = 'button:not([disabled]), [role="slider"], textarea, [tabindex="0"]';
/** Left and right on a slider change it instead of moving away. */
const adjusters = new WeakMap<Element, (by: -1 | 1) => void>();
export const setAdjuster = (el: Element, f: (by: -1 | 1) => void): void => { adjusters.set(el, f); };

const isHtml = (e: Element | null): e is HTMLElement => e instanceof HTMLElement;
const shown = (e: HTMLElement): boolean => e.tabIndex >= 0 && e.getClientRects().length > 0;
const options = (s: Entry): HTMLElement[] => [...s.el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(shown);

export function focusFirst(s: Entry | undefined = stack.at(-1)): void {
  if (!s) return;
  const all = options(s);
  const first = all.find((e) => e.dataset.first !== undefined) ?? all.find((e) => e.closest('[data-scroll]')) ?? all[0];
  first?.focus({ preventScroll: true });
}

type Dir = 'up' | 'down' | 'left' | 'right';
/** Nearest thing in that direction: gap along the way, plus a stiff price for being off to one side. */
function towards(from: DOMRect, dir: Dir, list: readonly HTMLElement[], not: Element): HTMLElement | null {
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  const flat = dir === 'left' || dir === 'right';
  const sign = dir === 'right' || dir === 'down' ? 1 : -1;
  for (const e of list) {
    if (e === not) continue;
    const r = e.getBoundingClientRect();
    const ahead = flat ? (sign > 0 ? r.left - from.right : from.left - r.right) : sign > 0 ? r.top - from.bottom : from.top - r.bottom;
    const mid = flat ? (r.left + r.right - from.left - from.right) / 2 : (r.top + r.bottom - from.top - from.bottom) / 2;
    if (mid * sign < 4 || ahead < -Math.min(flat ? r.width : r.height, flat ? from.width : from.height) * 0.6) continue;
    const lo = flat ? r.top - from.bottom : r.left - from.right;
    const hi = flat ? from.top - r.bottom : from.left - r.right;
    const aside = Math.max(0, lo, hi);
    const centre = flat ? Math.abs(r.top + r.bottom - from.top - from.bottom) / 2 : Math.abs(r.left + r.right - from.left - from.right) / 2;
    const score = Math.max(0, ahead) + aside * 2.6 + centre * 0.18;
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}

function move(app: App, s: Entry, dir: Dir): void {
  const at = document.activeElement;
  if (!isHtml(at) || !s.el.contains(at) || !shown(at)) {
    focusFirst(s);
    app.sound('move');
    return;
  }
  const adjust = adjusters.get(at);
  if (adjust && (dir === 'left' || dir === 'right')) {
    adjust(dir === 'left' ? -1 : 1);
    return;
  }
  // A long page that has focus scrolls to its end before focus moves on.
  if (at.dataset.scroll !== undefined && (dir === 'up' ? at.scrollTop > 2 : dir === 'down' && at.scrollTop + at.clientHeight < at.scrollHeight - 2)) {
    at.scrollBy({ top: (dir === 'down' ? 0.4 : -0.4) * at.clientHeight });
    return;
  }
  const next = towards(at.getBoundingClientRect(), dir, options(s), at);
  if (next) {
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    app.sound('move');
  } else if (dir === 'up' || dir === 'down') {
    const box = at.closest<HTMLElement>('[data-scroll]') ?? s.el.querySelector<HTMLElement>('[data-scroll]');
    box?.scrollBy({ top: (dir === 'down' ? 0.4 : -0.4) * box.clientHeight });
  }
}

export function handleNav(app: App, root: HTMLElement, n: Nav): void {
  const s = stack.at(-1);
  if (!s) return;
  root.dataset.nav = 'on';
  switch (n) {
    case 'up': case 'down': case 'left': case 'right': move(app, s, n); break;
    case 'ok': {
      if (s.keys.ok?.()) break;
      const at = document.activeElement;
      if (isHtml(at) && s.el.contains(at) && shown(at)) { if (at.tagName !== 'TEXTAREA') at.click(); } else focusFirst(s);
      break;
    }
    case 'back': s.keys.back?.(); break;
    case 'tabLeft': case 'tabRight':
      if (!s.keys.tab) break;
      s.keys.tab(n === 'tabLeft' ? -1 : 1);
      // The new tab's contents exist after the next render.
      requestAnimationFrame(() => { if (stack.at(-1) === s) focusFirst(s); });
      break;
    case 'alt1': s.keys.alt1?.(); break;
    case 'alt2': s.keys.alt2?.(); break;
  }
}

export function Scope({ class: cls, label, children, ...keys }: ScopeKeys & { class: string; label: string; children: ComponentChildren }) {
  const el = useRef<HTMLDivElement>(null);
  const entry = useRef<Entry | null>(null);
  if (entry.current) entry.current.keys = keys;
  useLayoutEffect(() => {
    if (!el.current) return;
    const mine: Entry = { el: el.current, keys, last: null };
    entry.current = mine;
    const under = stack.at(-1);
    if (under) under.last = isHtml(document.activeElement) ? document.activeElement : null;
    stack.push(mine);
    focusFirst(mine);
    return () => {
      stack.splice(stack.indexOf(mine), 1);
      const top = stack.at(-1);
      if (top?.last?.isConnected) top.last.focus({ preventScroll: true });
      else focusFirst(top);
    };
  }, []);
  return <div ref={el} class={cls} role="dialog" aria-label={label}>{children}</div>;
}
