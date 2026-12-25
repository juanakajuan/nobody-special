import { useState } from 'preact/hooks';
import { HEROES } from '../../sim/data/heroes';
import { RANKS } from '../../sim/data/ranks';
import { STAGES } from '../../sim/data/stages';
import type { RunRecord } from '../../meta/profile';
import { Build, cycle, Head, Portrait, Tabs } from '../bits';
import { Scope, useApp } from '../nav';
import { form } from '../viewport';
import { brief, day, int, nightText, span } from '../words';

const VIEWS = [['nights', 'Nights'], ['totals', 'Totals'], ['daily', 'Daily shift']] as const;
type View = (typeof VIEWS)[number][0];

function Card({ r, first }: { r: RunRecord; first: boolean }) {
  return (
    <article class={`timecard ${r.won ? 'won' : ''}`} tabIndex={0} data-first={first ? '' : undefined}>
      <figure style={{ background: HEROES[r.hero].color }}><Portrait kind="hero" id={r.hero} /></figure>
      <div class="tc-who"><h3>{HEROES[r.hero].alias}</h3><p>{STAGES[r.stage].name}{r.rank > 0 ? `, ${RANKS[r.rank]?.name ?? ''}` : ''}</p><small>{r.daily ? 'Daily shift. ' : ''}{day(r.at)}</small></div>
      <div class="tc-out"><span class={r.won ? 'stamp ok' : 'stamp'}>{r.won ? 'Made it' : 'Sent home'}</span><b>{nightText(r.time)}</b></div>
      <dl><div><dt>Level</dt><dd>{r.level}</dd></div><div><dt>Beaten</dt><dd>{brief(r.kills)}</dd></div><div><dt>Wages</dt><dd>{int(r.wages)}</dd></div></dl>
      <Build powers={r.powers} gear={r.gear} />
    </article>
  );
}

export function Records({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const p = app.profile.value;
  const t = p.totals;
  const [view, setView] = useState<View>('nights');
  const desk = form.value === 'desk';
  const rows: readonly (readonly [string, string])[] = [
    ['Nights worked', int(t.runs)], ['Nights won', int(t.wins)], ['Time on shift', span(t.time)], ['Latest finish', t.longest > 0 ? nightText(t.longest) : 'None yet'], ['Enemies beaten', int(t.kills)], ['Bosses beaten', int(t.bosses)],
    ['Ambushes', int(t.ambushes)], ['Best ambush', `${int(t.bestAmbush)} damage`], ['Beaten in ambushes', int(t.ambushKills)], ['Cover blown', int(t.blown)], ['Time in cover', span(t.coverTime)],
    ['Emergencies finished', int(t.calls)], ['Powers evolved', int(t.evolutions)], ['Chests opened', int(t.chests)], ['Scenery smashed', int(t.props)], ['Wages earned', int(t.wages)],
  ];
  const daily = Object.entries(p.daily).sort(([a], [b]) => (a < b ? 1 : -1));
  const best = daily.reduce((m, [, d]) => Math.max(m, d.kills), 0);
  const nights = (
    <div class="nights" data-scroll>
      {p.history.map((r, i) => <Card key={r.at} r={r} first={i === 0} />)}
      {p.history.length === 0 && <article class="sheet empty"><h2>No nights yet</h2><p>Your time cards are kept here, good ones and bad ones.</p></article>}
    </div>
  );
  const totals = <section class="sheet ledger" data-scroll><h2>Totals</h2><dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>;
  const days = (
    <section class="sheet ledger" data-scroll><h2>Daily shift</h2>
      {daily.length === 0 ? <p>One night a day, the same for everyone. You have not worked one yet.</p>
        : <dl>{daily.map(([k, d]) => <div key={k} class={d.kills === best ? 'best' : ''}><dt>{day(Date.parse(`${k}T12:00`))}{d.won ? ', made it' : `, out at ${nightText(d.time)}`}</dt><dd>{int(d.kills)}</dd></div>)}</dl>}
    </section>
  );
  return (
    <Scope class="page" label="Records" back={onBack} tab={(by) => { if (!desk) { app.sound('click'); setView(cycle(VIEWS, view, by)); } }}>
      <Head title="Records" onBack={onBack}>{!desk && <Tabs items={VIEWS} at={view} onPick={setView} />}</Head>
      {desk ? <div class="body records">{nights}<div class="ledgers">{totals}{days}</div></div>
        : <div class="body records-one">{view === 'nights' ? nights : view === 'totals' ? totals : days}</div>}
    </Scope>
  );
}
