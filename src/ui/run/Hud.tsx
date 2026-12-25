import { useSignal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { CALLS } from '../../sim/data/calls';
import { ENEMIES } from '../../sim/data/enemies';
import { HEROES } from '../../sim/data/heroes';
import type { CallId, EnemyId } from '../../sim/types';
import type { World } from '../../sim/world';
import { CallIcon } from '../icons';
import { Build, Ico, Portrait, Ui } from '../bits';
import { useApp } from '../nav';
import { keyName } from '../words';
import { BOSS_BARS, runHud } from './loop';
import { Stick } from './Stick';

function Carried({ world }: { world: World }) {
  void useApp().beat.value;
  return <Build powers={world.powers} gear={world.gear} />;
}
function MaskKey() {
  const app = useApp();
  const d = app.device.value;
  return d === 'touch' ? null : <kbd>{d === 'gamepad' ? 'A' : keyName(app.profile.value.settings.keys.mask[0] ?? 'Space')}</kbd>;
}
function Fps() {
  const app = useApp();
  return app.profile.value.settings.showFps ? <span class="fps">{app.fps}</span> : null;
}

/** Laid out once per night. After that `runHud` writes straight to the nodes marked `data-h`. */
export function Hud({ world: w, away }: { world: World; /** Something is lying on top, so get out of the way. */ away: boolean }) {
  const app = useApp();
  const root = useRef<HTMLDivElement>(null);
  const bosses = useSignal<readonly EnemyId[]>([]);
  const call = useSignal<CallId | null>(null);
  useEffect(() => {
    if (!root.current) return;
    return runHud(app, w, root.current, { bosses: (v) => { bosses.value = v; }, call: (v) => { call.value = v; } });
  }, [w]);
  const settings = app.profile.value.settings;
  const c = call.value;
  const def = HEROES[w.cfg.hero];
  return (
    <div ref={root} class={`hud ${settings.leftHanded ? 'lefty' : ''} ${away ? 'away' : ''}`}>
      {app.device.value === 'touch' && <Stick world={w} left={!settings.leftHanded} />}
      <div class="xp"><i data-h="xp" /></div>
      <div class="hud-you">
        <div class="vitals">
          <span class="level" data-h="level-box"><small>Level</small><b data-h="level">1</b></span>
          <div class="health" data-h="health">
            <Ui name="heart" s={1.3} /><b data-h="hp-text" />
            <span class="health-bar"><i class="ghost" data-h="hp-ghost" /><i data-h="hp" /></span>
          </div>
        </div>
        <Carried world={w} />
      </div>
      <div class="hud-top">
        <div class="wallclock">
          <p><b data-h="clock" /><span data-h="half" /></p>
          <div class="night"><i data-h="night" /><span class="night-track" data-h="night-at"><em /></span>
            <span class="mark" data-h="mark0" style={{ left: '33.33%' }} /><span class="mark" data-h="mark1" style={{ left: '66.66%' }} /><span class="mark last" style={{ left: '100%' }} />
          </div>
        </div>
        <div class="bosses">
          {Array.from({ length: BOSS_BARS }, (_, i) => {
            const id = bosses.value[i];
            return <div key={i} class="boss" hidden={!id}><b>{id ? ENEMIES[id].name : ''}</b><span><i data-h={`boss${i}`} /></span></div>;
          })}
        </div>
        <div class="call" data-h="call">
          {c && <Ico s={2.4}><CallIcon id={c} size={48} /></Ico>}
          <p><b>{c ? CALLS[c].name : ''}</b><span>{c ? CALLS[c].how : ''}</span></p>
          <strong data-h="call-left" />
          <span class="call-bar"><i data-h="call-bar" /></span>
        </div>
        <p class="toast" data-h="toast" role="status" />
      </div>
      <div class="hud-pay">
        <button type="button" class="pausebtn" tabIndex={-1} aria-label="Pause" onClick={() => { app.sound('open'); app.paused.value = true; }}><Ui name="pause" s={1.4} /></button>
        <p><Ui name="kills" s={1.15} /><b data-h="kills" /></p>
        <p><Ui name="wages" s={1.15} /><b data-h="wages" /></p>
        <p class="lives" data-h="lives-box" data-n="0"><Ui name="heart" s={1.15} /><b data-h="lives" /></p>
        <Fps />
      </div>
      <div class="arrow" data-h="arrow"><span class="arrow-turn" data-h="arrow-turn"><i /></span><span class="arrow-face">{c && <Ico s={1.9}><CallIcon id={c} size={40} /></Ico>}</span><b data-h="arrow-far" /></div>
      <p class="hint-box" data-h="hint-box"><span data-h="hint" /></p>
      <div class="maskspot">
        <span class="till" data-h="receipt" />
        <button type="button" class="mask" data-h="mask" data-state="wait" tabIndex={-1} aria-label="Mask" onPointerDown={(e) => { e.preventDefault(); app.touchMask(); }}>
          <span class="mask-fill"><i data-h="mask-fill" /></span>
          <span class="mask-face"><Ui name="mask" s={3.2} /></span>
          <span class="mask-badge"><small>Hello, my name is</small><em>{def.name.split(' ')[0]}</em><Portrait kind="cover" id={def.id} /></span>
          <span class="mask-text"><b data-h="mask-word" /><small data-h="mask-note" /></span>
          <span class="mask-bank"><b data-h="bank" /><small data-h="bank-word" /></span>
          <span class="mask-suspicion"><i data-h="suspicion" /></span>
          <MaskKey />
        </button>
      </div>
    </div>
  );
}
