import type { ComponentChildren } from 'preact';
import type { Screen } from '../../app/api';
import { dailyConfig, dayKey } from '../../meta/record';
import { HEROES } from '../../sim/data/heroes';
import { STAGES } from '../../sim/data/stages';
import { Logo, type UiIconName } from '../icons';
import { Ui } from '../bits';
import { Scope, useApp } from '../nav';
import { form } from '../viewport';
import { int } from '../words';

/** One line on the buzzer panel: a paper name slip and the button beside it. */
function Bell({ icon, name, note, size = '', first, tag, onPress }: { icon: UiIconName; name: string; note?: ComponentChildren; size?: string; first?: boolean; tag?: string; onPress: () => void }) {
  return (
    <button type="button" class={`bell ${size}`} data-first={first ? '' : undefined} onClick={onPress}>
      <span class="slip"><b>{name}</b>{note && <small>{note}</small>}</span>
      {tag && <span class="sticker">{tag}</span>}
      <span class="push"><Ui name={icon} s={1.3} /></span>
    </button>
  );
}

/** Coming back from a screen lands on the button that opened it. */
let lastBell = 'Play';

export function Title() {
  const app = useApp();
  const p = app.profile.value;
  const now = Date.now();
  const daily = dailyConfig(now);
  const best = p.daily[dayKey(now)];
  const go = (to: Screen) => () => { lastBell = to === 'select' ? 'Play' : to; app.sound('open'); app.screen.value = to; };
  return (
    <Scope class="title" label="Main menu">
      <div class="title-logo"><Logo width={form.value === 'desk' ? 520 : 320} /><p>Save the city. Clock in at nine.</p></div>
      <div class="panel">
        <span class="grille" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} />)}</span>
        <Bell size="big" first={lastBell === 'Play'} icon="play" name="Play" note="9 pm to 6 am" onPress={go('select')} />
        <Bell size="wide" icon="calendar" name="Daily shift" onPress={() => { app.sound('confirm'); app.startDaily(); }}
          note={<>{HEROES[daily.hero].alias}, {STAGES[daily.stage].name}.{best ? ` Best today ${int(best.kills)}.` : ' Same night for everyone.'}</>} />
        <Bell icon="home" name="Your flat" note={`${int(p.wages)} to spend`} first={lastBell === 'flat'} onPress={go('flat')} />
        <Bell icon="trophy" name="Milestones" note={`${p.milestones.length} done`} {...(p.fresh.length > 0 ? { tag: `${p.fresh.length} new` } : {})} first={lastBell === 'milestones'} onPress={go('milestones')} />
        <Bell icon="book" name="Codex" note="Who and what" first={lastBell === 'codex'} onPress={go('codex')} />
        <Bell icon="clock" name="Records" note={`${int(p.totals.runs)} ${p.totals.runs === 1 ? 'night' : 'nights'}`} first={lastBell === 'records'} onPress={go('records')} />
        <Bell size="low" icon="settings" name="Settings" first={lastBell === 'settings'} onPress={go('settings')} />
        <Bell size="low" icon="star" name="Credits" first={lastBell === 'credits'} onPress={go('credits')} />
      </div>
      {!app.canSave.value && <p class="nosave sheet"><Ui name="warning" /> This browser will not keep saves. Export yours from Settings before you leave.</p>}
    </Scope>
  );
}
