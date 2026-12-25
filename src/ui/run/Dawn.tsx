import { ENEMIES } from '../../sim/data/enemies';
import { STAGES } from '../../sim/data/stages';
import type { World } from '../../sim/world';
import { Btn, Portrait, useSettled } from '../bits';
import { Scope, useApp } from '../nav';
import { int } from '../words';

const LAST_WORD: Readonly<Record<World['cfg']['stage'], string>> = {
  lantern: 'The rent is what it was. Tell the neighbours.', interchange: 'Traffic is moving. Slowly, but moving.', towers: 'Your accounts are in order. So are everyone else\'s.', pier: 'The rides have stopped. The music will take a minute.',
};

export function Dawn({ world: w }: { world: World }) {
  const app = useApp();
  const settled = useSettled(700, 0);
  const s = STAGES[w.cfg.stage];
  return (
    <Scope class="over dawn" label="Dawn" back={() => { if (settled()) app.endRun(); }}>
      <article class="dawn-sheet sheet">
        <span class="tape" />
        <figure><Portrait kind="enemy" id={s.villain} /><span class="stamp">Closed</span></figure>
        <div class="dawn-t">
          <p class="dawn-time">6:00 am</p>
          <h1>{ENEMIES[s.villain].name} has gone home</h1>
          <p class="hand">{LAST_WORD[s.id]}</p>
          <p>{int(w.tally.kills)} beaten. {int(w.tally.wages)} wages earned.</p>
          <div class="dawn-btns">
            <Btn kind="sign" first onPress={() => { if (settled()) app.endRun(); }} sound="stamp">Clock out</Btn>
            <Btn onPress={() => { if (settled()) app.keepGoing(); }} sound="confirm">Work a double</Btn>
          </div>
          <small>A double has no end. It gets harder until you fall, and the win still counts.</small>
        </div>
      </article>
    </Scope>
  );
}
