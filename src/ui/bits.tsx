import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Nav, UiSound } from '../app/api';
import { POWERS, POWER_MAX } from '../sim/data/powers';
import { GEAR } from '../sim/data/gear';
import type { GearId, PowerId } from '../sim/types';
import { GearIcon, PowerIcon, UiIcon, type UiIconName } from './icons';
import { useApp } from './nav';
import { promptFor } from './words';

/** Icons are drawn for a pixel size; here the box decides, so they follow the interface scale. */
export const Ico = ({ s, children, class: cls = '' }: { s: number; children: ComponentChildren; class?: string }) => (
  <span class={`ico ${cls}`} style={{ width: `${s}rem`, height: `${s}rem` }}>{children}</span>
);
export const Ui = ({ name, s = 1.25, class: cls = '' }: { name: UiIconName; s?: number; class?: string }) => <Ico s={s} class={cls}><UiIcon name={name} size={32} /></Ico>;
export const Power = ({ id, evolved = false, s }: { id: PowerId; evolved?: boolean; s: number }) => <Ico s={s}><PowerIcon id={id} evolved={evolved} size={64} /></Ico>;
export const Gear = ({ id, s }: { id: GearId; s: number }) => <Ico s={s}><GearIcon id={id} size={64} /></Ico>;

/** A key cap or pad button. Draws nothing for touch. */
export function Prompt({ nav }: { nav: Nav }) {
  const text = promptFor(nav, useApp().device.value);
  return text ? <kbd>{text}</kbd> : null;
}

export interface BtnProps {
  onPress: () => void;
  children: ComponentChildren;
  kind?: 'sign' | 'plain' | 'quiet' | 'bad';
  icon?: UiIconName;
  prompt?: Nav;
  first?: boolean;
  disabled?: boolean;
  sound?: UiSound;
  class?: string;
  label?: string;
}
export function Btn({ onPress, children, kind = 'plain', icon, prompt, first, disabled = false, sound = 'click', class: cls = '', label }: BtnProps) {
  const app = useApp();
  return (
    <button type="button" class={`btn ${kind} ${cls}`} disabled={disabled} data-first={first ? '' : undefined} aria-label={label}
      onClick={() => { app.sound(sound); onPress(); }}>
      {icon && <Ui name={icon} />}
      <span class="btn-t">{children}</span>
      {prompt && <Prompt nav={prompt} />}
    </button>
  );
}

export function Head({ title, note, onBack, children }: { title: string; note?: string; onBack: () => void; children?: ComponentChildren }) {
  return (
    <header class="head">
      <Btn class="back" icon="back" onPress={onBack} sound="back" label="Back"><span class="wide-only">Back</span></Btn>
      <h1>{title}</h1>
      {note && <p class="head-note">{note}</p>}
      {children && <div class="head-side">{children}</div>}
    </header>
  );
}

export function Tabs<T extends string>({ items, at, onPick }: { items: readonly (readonly [T, string])[]; at: T; onPick: (id: T) => void }) {
  const app = useApp();
  return (
    <nav class="tabs">
      <Prompt nav="tabLeft" />
      {items.map(([id, name]) => (
        <button type="button" key={id} class="tab" aria-pressed={id === at} onClick={() => { app.sound('click'); onPick(id); }}><span class="btn-t">{name}</span></button>
      ))}
      <Prompt nav="tabRight" />
    </nav>
  );
}
export function cycle<T extends string>(items: readonly (readonly [T, string])[], at: T, by: -1 | 1): T {
  const i = items.findIndex(([id]) => id === at);
  return items[(i + by + items.length) % items.length]?.[0] ?? at;
}

export function Portrait({ kind, id, class: cls = '', alt = '' }: { kind: 'hero' | 'cover' | 'enemy'; id: string; class?: string; alt?: string }) {
  return <img class={`portrait ${cls}`} src={useApp().portrait(kind, id)} alt={alt} draggable={false} />;
}

/** Punched holes: filled up to `n`. */
export const Pips = ({ n, of, next = false }: { n: number; of: number; next?: boolean }) => (
  <span class="pips" aria-label={`${n} of ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} class={i < n ? 'on' : next && i === n ? 'next' : ''} />)}</span>
);

export const Meter = ({ have, need, class: cls = '' }: { have: number; need: number; class?: string }) => (
  <span class={`meter ${cls}`}><i style={{ transform: `scaleX(${need > 0 ? Math.min(1, have / need) : 0})` }} /></span>
);

/** Powers and gear carried tonight, as small tiles. */
export function Build({ powers, gear, slots }: { powers: readonly { id: PowerId; level: number; evolved: boolean }[]; gear: readonly { id: GearId; level: number }[]; slots?: number }) {
  return (
    <div class="build">
      <div class="build-row">
        {powers.map((p) => (
          <span key={p.id} class={`tile ${p.evolved ? 'evo' : ''}`} title={p.evolved ? POWERS[p.id].evo.name : POWERS[p.id].name}>
            <Power id={p.id} evolved={p.evolved} s={2} />
            <b class={p.level >= POWER_MAX && !p.evolved ? 'full' : ''}>{p.evolved ? <Ui name="star" s={0.7} /> : p.level}</b>
          </span>
        ))}
        {slots !== undefined && Array.from({ length: Math.max(0, slots - powers.length) }, (_, i) => <span key={i} class="tile none" />)}
      </div>
      <div class="build-row">
        {gear.map((g) => (
          <span key={g.id} class="tile gear" title={GEAR[g.id].name}><Gear id={g.id} s={1.5} /><b class={g.level >= GEAR[g.id].max ? 'full' : ''}>{g.level}</b></span>
        ))}
      </div>
    </div>
  );
}

/** Runs a number up from zero. Ends at once for anyone who prefers less movement, or when `skip` is set. */
export function Count({ to, ms = 700, skip = false, text }: { to: number; ms?: number; skip?: boolean; text: (n: number) => string }) {
  const el = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const e = el.current;
    if (!e) return;
    if (skip || matchMedia('(prefers-reduced-motion: reduce)').matches) { e.textContent = text(to); return; }
    const t0 = performance.now();
    let id = 0;
    const tick = (now: number): void => {
      const k = Math.min(1, Math.max(0, now - t0) / ms);
      e.textContent = text(to * (1 - (1 - k) ** 3));
      if (k < 1) id = requestAnimationFrame(tick);
    };
    tick(t0);
    return () => cancelAnimationFrame(id);
  }, [to, ms, skip]);
  return <span ref={el} />;
}

/** True once `ms` have passed. Choices ignore input until then, so mashing a key in a fight cannot pick for you. */
export function useSettled(ms: number, key: unknown): () => boolean {
  const at = useRef(0);
  useLayoutEffect(() => { at.current = performance.now() + ms; }, [key]);
  return () => performance.now() >= at.current;
}

export function useDigits(pick: (i: number) => void): void {
  const latest = useRef(pick);
  latest.current = pick;
  useEffect(() => {
    const on = (e: KeyboardEvent): void => {
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (m && !e.repeat) latest.current(Number(m[1]) - 1);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);
}

/** A press that needs a second press. Forgets the first after a few seconds. */
export function useConfirm(): [boolean, () => void] {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  return [armed, () => setArmed(true)];
}
