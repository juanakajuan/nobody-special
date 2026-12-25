import { signal, type ReadonlySignal } from '@preact/signals';

/** `desk`: monitors. `short`: a phone on its side. `tall`: anything held upright. */
export type Form = 'desk' | 'short' | 'tall';
const current = signal<Form>('desk');
export const form: ReadonlySignal<Form> = current;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** One rem is picked so every form always has the same amount of room to lay out in. */
export function fit(w: number, h: number, scale: number): { form: Form; px: number } {
  if (w < h * 1.05) return { form: 'tall', px: Math.min(clamp(Math.min(w / 24.4, h / 45), 13, 20) * scale, w / 21.5) };
  const px = clamp(Math.min(w / 80, h / 45), 13.5, 30) * scale;
  if (h >= 540 && w / px >= 68 && h / px >= 39) return { form: 'desk', px };
  return { form: 'short', px: Math.min(clamp(h / 28, 13, 21) * scale, h / 25.5, w / 48) };
}
/** Read by the frame loop, which must not ask the page for its size. */
export const view = { w: 1280, h: 720, px: 16 };

export function applyFit(root: HTMLElement, scale: number): void {
  const f = fit(innerWidth, innerHeight, scale);
  view.w = innerWidth; view.h = innerHeight; view.px = f.px;
  document.documentElement.style.fontSize = `${f.px.toFixed(2)}px`;
  root.dataset.form = f.form;
  current.value = f.form;
}
