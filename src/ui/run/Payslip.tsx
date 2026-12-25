import type { RunOutcome } from '../../app/api';
import { masteryAt, masteryLevel, MASTERY_MAX } from '../../meta/profile';
import { MILESTONES } from '../../meta/milestones';
import { HEROES } from '../../sim/data/heroes';
import { POWERS } from '../../sim/data/powers';
import { RANKS } from '../../sim/data/ranks';
import { STAGES } from '../../sim/data/stages';
import { Btn, Count, Meter, Portrait, Power, useSettled } from '../bits';
import { Scope, useApp } from '../nav';
import { Prize } from '../screens/Milestones';
import { brief, int, nightText, span, unlockKind, unlockName } from '../words';

export function Payslip({ out }: { out: RunOutcome }) {
  const app = useApp();
  const settled = useSettled(600, 0);
  const { world: w, reward: r } = out;
  const t = w.tally;
  const def = HEROES[w.cfg.hero];
  const powers = [...w.powers].sort((a, b) => b.dealt - a.dealt);
  const top = Math.max(1, powers[0]?.dealt ?? 1);
  const xp = app.profile.value.mastery[w.cfg.hero] ?? 0;
  const grade = masteryLevel(xp);
  const from = masteryAt(grade);
  const safe = (f: () => void) => (): void => { if (settled()) f(); };
  const lines: readonly (readonly [string, string])[] = [
    ['Enemies beaten', int(t.kills)], ['Bosses beaten', int(t.bossKills)], ['Emergencies', `${t.callsWon} of ${t.callsWon + t.callsLost}`], ['Ambushes', int(t.ambushes)], ['Best ambush', int(t.bestAmbush)],
    ['Cover blown', int(t.blown)], ['Time in cover', span(t.coverTime)], ['Damage taken', int(t.taken)],
  ];
  return (
    <Scope class="over payday" label="Payslip" back={safe(() => app.leaveRun('title'))}>
      <div class="pay-cols" data-scroll>
        <section class="punchcard">
          <figure style={{ background: def.color }}><Portrait kind="cover" id={w.cfg.hero} /></figure>
          <div>
            <h1>{out.won ? 'You made it to morning' : out.wonOnce ? 'A very long night' : 'That is enough for tonight'}</h1>
            <p><b>{def.name}</b>. {STAGES[w.cfg.stage].name}, {RANKS[w.cfg.rank]?.name}{w.cfg.daily ? ', daily shift' : ''}</p>
          </div>
          <dl class="punches"><div><dt>In</dt><dd>9:00 pm</dd></div><div><dt>Out</dt><dd>{nightText(w.clock)}</dd></div><div><dt>Level</dt><dd>{w.hero.level}</dd></div></dl>
          <span class={`stamp ${out.wonOnce ? 'ok' : ''}`}>{out.wonOnce ? 'Full shift' : 'Left early'}</span>
        </section>
        <section class="payslip">
          <h2>Payslip</h2>
          <dl>{lines.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p class="net"><span>Net pay</span><b><Count to={r.wages} text={int} ms={900} /></b></p>
        </section>
        <section class="work">
          <h2>Who did the work</h2>
          <ul>{powers.map((p, i) => (
            <li key={p.id}><Power id={p.id} evolved={p.evolved} s={2.1} /><div><p><b>{p.evolved ? POWERS[p.id].evo.name : POWERS[p.id].name}</b><output>{brief(p.dealt)}</output></p><span class="dealt"><i style={{ width: `${(p.dealt / top) * 100}%`, '--i': i }} /></span></div></li>
          ))}</ul>
        </section>
        <section class="after">
          <div class="mastery"><b>Mastery {grade}{r.masteryTo > r.masteryFrom ? <span class="sticker">Up from {r.masteryFrom}</span> : null}</b><Meter have={grade >= MASTERY_MAX ? 1 : xp - from} need={grade >= MASTERY_MAX ? 1 : masteryAt(grade + 1) - from} /><small>+{int(r.masteryGained)} with {def.alias}</small></div>
          {r.rankCleared && w.cfg.rank < RANKS.length - 1 && <p class="open-rank"><b>{RANKS[w.cfg.rank + 1]?.name}</b> is open on {STAGES[w.cfg.stage].name}.</p>}
          {r.milestones.length > 0 && <ul class="fresh">{r.milestones.map((id) => { const m = MILESTONES[id]; return <li key={id}><Prize unlock={m.unlock} s={2.6} /><p><b>{m.name}</b><small>{unlockKind(m.unlock)}: {unlockName(m.unlock)}</small></p></li>; })}</ul>}
        </section>
      </div>
      <nav class="pay-btns">
        <Btn onPress={safe(() => app.leaveRun('title'))} icon="home" sound="back">Go home</Btn>
        <Btn onPress={safe(() => app.leaveRun('flat'))} icon="wages">Your flat</Btn>
        {!w.cfg.daily && <Btn onPress={safe(() => app.leaveRun('select'))} icon="mask">Change hero</Btn>}
        <Btn kind="sign" first onPress={safe(() => app.retry())} sound="stamp">Go again</Btn>
      </nav>
    </Scope>
  );
}
