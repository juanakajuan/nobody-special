import { GEAR } from '../../sim/data/gear';
import { HEROES } from '../../sim/data/heroes';
import { FAVOURS } from '../../sim/data/favours';
import { POWERS } from '../../sim/data/powers';
import { RANKS } from '../../sim/data/ranks';
import { STAGES } from '../../sim/data/stages';
import type { StatId } from '../../sim/types';
import type { World } from '../../sim/world';
import { Btn, Gear, Pips, Power, useConfirm } from '../bits';
import { Scope, useApp } from '../nav';
import { brief, int, nightText, percent } from '../words';

const plus = (n: number): string => `${n >= 0 ? '+' : '-'}${percent(Math.abs(n))}`;
const STATS: readonly (readonly [StatId, string, (v: number) => string])[] = [
  ['damage', 'Damage', (v) => plus(v - 1)], ['haste', 'Haste', (v) => plus(v - 1)], ['area', 'Area', (v) => plus(v - 1)], ['duration', 'Duration', (v) => plus(v - 1)], ['shotSpeed', 'Shot speed', (v) => plus(v - 1)],
  ['amount', 'Projectiles', (v) => `+${v}`], ['crit', 'Critical chance', percent], ['critDamage', 'Critical damage', percent], ['maxHp', 'Max health', int], ['regen', 'Health per second', (v) => v.toFixed(1)],
  ['armor', 'Armour', int], ['moveSpeed', 'Move speed', (v) => plus(v - 1)], ['magnet', 'Pickup range', (v) => plus(v - 1)], ['xp', 'Experience', (v) => plus(v - 1)], ['luck', 'Luck', (v) => plus(v - 1)],
  ['ambush', 'Ambush damage', percent], ['coverTime', 'Time in cover', (v) => plus(v - 1)], ['coverRecharge', 'Cover recharge', (v) => plus(v - 1)], ['bank', 'Banked shots', int], ['wages', 'Wages', (v) => plus(v - 1)],
];

export function Pause({ world: w, onSettings }: { world: World; onSettings: () => void }) {
  const app = useApp();
  const [sure, arm] = useConfirm();
  const resume = (): void => { app.paused.value = false; };
  const quit = (): void => {
    if (!sure) { arm(); return; }
    app.paused.value = false;
    app.endRun();
  };
  return (
    <Scope class="over pause" label="Paused" back={() => { app.sound('back'); resume(); }}>
      <div class="clipboard">
        <span class="bulldog" />
        <section class="sheet pause-sheet">
          <header><h1>On a break</h1><p>{HEROES[w.cfg.hero].alias}, {STAGES[w.cfg.stage].name}. {RANKS[w.cfg.rank]?.name}. {nightText(w.clock)}, level {w.hero.level}.</p></header>
          <div class="pause-cols" data-scroll>
            <section class="pause-build">
              <h3>Powers <small>Damage done</small></h3>
              <ul>{w.powers.map((p) => { const d = POWERS[p.id]; return <li key={p.id} class={p.evolved ? 'evo' : ''}><Power id={p.id} evolved={p.evolved} s={2} /><b>{p.evolved ? d.evo.name : d.name}</b>{p.evolved ? <small>Evolved</small> : <Pips n={p.level} of={7} />}<output>{brief(p.dealt)}</output></li>; })}</ul>
              <h3>Gear</h3>
              {w.gear.length === 0 ? <p>None yet.</p> : <ul>{w.gear.map((g) => <li key={g.id}><Gear id={g.id} s={2} /><b>{GEAR[g.id].name}</b><Pips n={g.level} of={GEAR[g.id].max} /></li>)}</ul>}
              {w.favours.length > 0 && <><h3>Favours</h3><ul class="owed">{w.favours.map((f) => <li key={f}><p><b>{FAVOURS[f].name}</b> {FAVOURS[f].text}</p></li>)}</ul></>}
            </section>
            <section class="pause-stats"><h3>Stats</h3><dl>{STATS.map(([k, name, text]) => <div key={k}><dt>{name}</dt><dd>{text(w.stats[k])}</dd></div>)}</dl></section>
          </div>
        </section>
      </div>
      <nav class="pause-btns">
        <Btn kind="sign" first onPress={resume} prompt="back">Back to work</Btn>
        <Btn icon="settings" onPress={onSettings}>Settings</Btn>
        <Btn kind={sure ? 'bad' : 'plain'} onPress={quit} sound={sure ? 'stamp' : 'click'}>{sure ? 'Yes, go home' : 'End the night'}</Btn>
        {sure && <p class="pause-note">You keep the wages you have earned.</p>}
      </nav>
    </Scope>
  );
}
