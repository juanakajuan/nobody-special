import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { ACTIONS, QUALITY, type Action, type Quality, type Settings as Values } from '../../meta/profile';
import { Btn, cycle, Head, Tabs, Ui, useConfirm } from '../bits';
import { Scope, setAdjuster, useApp } from '../nav';
import { keyName, percent } from '../words';

const TABS = [['sound', 'Sound'], ['picture', 'Picture'], ['controls', 'Controls'], ['comfort', 'Comfort'], ['save', 'Save data']] as const;
type Tab = (typeof TABS)[number][0];
type KeysOf<T> = { [K in keyof Values]: Values[K] extends T ? K : never }[keyof Values];
type NumKey = KeysOf<number>;
type FlagKey = KeysOf<boolean>;

function Row({ name, note, children }: { name: string; note?: string | undefined; children: ComponentChildren }) {
  return <div class="field"><div class="field-t"><b>{name}</b>{note && <small>{note}</small>}</div>{children}</div>;
}

function Slide({ k, name, note, min, max, step, text, late = false }: { /** Apply when let go, for a value that moves the slider itself. */ late?: boolean; k: NumKey; name: string; note?: string; min: number; max: number; step: number; text: (v: number) => string }) {
  const app = useApp();
  const [held, hold] = useState<number | null>(null);
  const v = held ?? app.profile.value.settings[k];
  const el = useRef<HTMLDivElement>(null);
  const snap = (raw: number): number => Math.round(Math.min(max, Math.max(min, Math.round(raw / step) * step)) * 1000) / 1000;
  const set = (raw: number): void => {
    const next = snap(raw);
    if (next === app.profile.value.settings[k]) return;
    app.setSettings({ [k]: next });
    app.sound('move');
  };
  useEffect(() => { if (el.current) setAdjuster(el.current, (by) => set(app.profile.value.settings[k] + by * step)); }, []);
  const drag = (e: PointerEvent): void => {
    const box = el.current?.querySelector('.rail')?.getBoundingClientRect();
    if (!box) return;
    const to = min + ((e.clientX - box.left) / box.width) * (max - min);
    if (late) hold(snap(to)); else set(to);
  };
  const drop = (): void => { if (held !== null) { set(held); hold(null); } };
  return (
    <Row name={name} note={note}>
      <div ref={el} class="slide" role="slider" tabIndex={0} aria-label={name} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={text(v)}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e); }} onPointerUp={drop} onPointerCancel={drop}>
        <span class="rail"><i style={{ width: `${((v - min) / (max - min)) * 100}%` }} /></span>
        <output>{text(v)}</output>
      </div>
    </Row>
  );
}

function Flag({ k, name, note }: { k: FlagKey; name: string; note?: string }) {
  const app = useApp();
  const on = app.profile.value.settings[k];
  return (
    <Row name={name} note={note}>
      <button type="button" class="flag" role="switch" aria-checked={on} aria-label={name} onClick={() => { app.sound('click'); app.setSettings({ [k]: !on }); }}>
        <span class={on ? 'on' : ''}>Yes</span><span class={on ? '' : 'on'}>No</span>
      </button>
    </Row>
  );
}

const QUALITY_WORDS: Readonly<Record<Quality, string>> = { auto: 'Automatic', low: 'Low', medium: 'Medium', high: 'High' };
const ACTION_WORDS: Readonly<Record<Action, string>> = { up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', mask: 'Mask on and off', pause: 'Pause' };

function Keys() {
  const app = useApp();
  const keys = app.profile.value.settings.keys;
  const [wait, setWait] = useState<Action | null>(null);
  useLayoutEffect(() => {
    if (!wait) return;
    // Capture first, so the key being bound does not also move the focus or close the screen.
    const on = (e: KeyboardEvent): void => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape' && wait !== 'pause') app.sound('back');
      else { app.rebind(wait, e.code); app.sound('confirm'); }
      setWait(null);
    };
    const off = (): void => setWait(null);
    addEventListener('keydown', on, true);
    addEventListener('pointerdown', off, true);
    return () => { removeEventListener('keydown', on, true); removeEventListener('pointerdown', off, true); };
  }, [wait]);
  return (
    <>
      {ACTIONS.map((a) => (
        <Row key={a} name={ACTION_WORDS[a]}>
          <button type="button" class={`rebind ${wait === a ? 'wait' : ''}`} onClick={() => { app.sound('click'); setWait(a); }}>
            {wait === a ? <span>Press a key</span> : keys[a].map((c) => <kbd key={c}>{keyName(c)}</kbd>)}
          </button>
        </Row>
      ))}
    </>
  );
}

function SaveData() {
  const app = useApp();
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [sure, arm] = useConfirm();
  const box = useRef<HTMLTextAreaElement>(null);
  const take = async (): Promise<void> => {
    const code = app.exportSave();
    setText(code);
    try {
      await navigator.clipboard.writeText(code);
      setNote('Copied. Paste it somewhere safe.');
    } catch {
      box.current?.select();
      setNote('Select the text and copy it.');
    }
  };
  const bring = (): void => {
    const ok = app.importSave(text);
    app.sound(ok ? 'confirm' : 'deny');
    setNote(ok ? 'Save loaded.' : 'That is not a save code. Nothing was changed.');
  };
  const erase = (): void => {
    if (!sure) { arm(); return; }
    app.resetSave();
    setText('');
    setNote('Everything is gone. First day again.');
  };
  return (
    <>
      {!app.canSave.value && <p class="warn"><Ui name="warning" /> This browser will not keep saves. Export yours before you leave.</p>}
      <div class="field tallfield">
        <div class="field-t"><b>Save code</b><small>Your whole save as text. Use it to move to another device.</small></div>
        <textarea ref={box} rows={4} value={text} placeholder="Paste a save code here" spellcheck={false} onInput={(e) => setText(e.currentTarget.value)}
          onKeyDown={(e) => { if (e.code === 'Escape') e.currentTarget.blur(); e.stopPropagation(); }} />
        <div class="field-b"><Btn icon="export" onPress={() => void take()}>Export</Btn><Btn icon="import" onPress={bring} disabled={text.trim() === ''}>Import</Btn></div>
      </div>
      <Row name="Start again" note="Erases wages, milestones and records. Settings stay.">
        <Btn kind={sure ? 'bad' : 'plain'} onPress={erase} sound={sure ? 'stamp' : 'click'}>{sure ? 'Yes, erase it all' : 'Erase save'}</Btn>
      </Row>
      <p class="said" role="status">{note}</p>
    </>
  );
}

const whole = (v: number): string => `${Math.round(v)}%`;

export function Settings({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const s = app.profile.value.settings;
  const [tab, setTab] = useState<Tab>('sound');
  return (
    <Scope class="page" label="Settings" back={onBack} tab={(by) => { app.sound('click'); setTab(cycle(TABS, tab, by)); }}>
      <Head title="Settings" onBack={onBack} />
      <div class="body form">
        <Tabs items={TABS} at={tab} onPick={setTab} />
        <section class="sheet fields" data-scroll key={tab}>
          {tab === 'sound' && <>
            <Slide k="master" name="Overall volume" min={0} max={1} step={0.05} text={percent} />
            <Slide k="music" name="Music" min={0} max={1} step={0.05} text={percent} />
            <Slide k="sfx" name="Sound effects" min={0} max={1} step={0.05} text={percent} />
            <Flag k="muteHidden" name="Mute in the background" note="When the game's tab is hidden." />
          </>}
          {tab === 'picture' && <>
            <Row name="Quality">
              <div class="choice" role="group" aria-label="Quality">{QUALITY.map((q) => <button type="button" key={q} aria-pressed={s.quality === q} onClick={() => { app.sound('click'); app.setSettings({ quality: q }); }}><span>{QUALITY_WORDS[q]}</span></button>)}</div>
            </Row>
            <Slide k="resolution" name="Resolution" note="Lower it if the game stutters." min={50} max={100} step={5} text={whole} />
            <Flag k="damageNumbers" name="Damage numbers" />
            <Flag k="showFps" name="Show frame rate" />
            <Row name="Full screen"><Btn icon="fullscreen" onPress={() => app.toggleFullscreen()}>Switch</Btn></Row>
          </>}
          {tab === 'controls' && <>
            <Keys />
            <Flag k="leftHanded" name="Left-handed touch" note="Puts the mask button on the left." />
            <Flag k="vibration" name="Vibration" />
          </>}
          {tab === 'comfort' && <>
            <Slide late k="uiScale" name="Text and button size" min={0.85} max={1.3} step={0.05} text={percent} />
            <Slide k="shake" name="Screen shake" min={0} max={1} step={0.1} text={percent} />
            <Flag k="reduceFlashes" name="Fewer flashes" />
            <Flag k="highContrast" name="Bright rings on danger" note="Outlines enemy shots and warnings." />
            <Slide k="assistDamage" name="Damage you take" note="For an easier night. Nothing is locked if you use it." min={0.4} max={1} step={0.1} text={percent} />
            <Slide k="assistSpeed" name="Game speed" min={0.6} max={1} step={0.05} text={percent} />
          </>}
          {tab === 'save' && <SaveData />}
        </section>
      </div>
    </Scope>
  );
}
