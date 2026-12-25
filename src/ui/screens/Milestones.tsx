import { useEffect, useState } from 'preact/hooks';
import { MILESTONE_IDS, MILESTONES, type MilestoneId, type Unlock } from '../../meta/milestones';
import type { Profile } from '../../meta/profile';
import { Btn, cycle, Gear, Head, Meter, Portrait, Power, Tabs, Ui } from '../bits';
import { Scope, useApp } from '../nav';
import { int, unlockKind, unlockName } from '../words';

const VIEWS = [['all', 'All'], ['open', 'To do'], ['done', 'Done']] as const;
type View = (typeof VIEWS)[number][0];

export function Prize({ unlock, s = 2.4 }: { unlock: Unlock; s?: number }) {
  switch (unlock.kind) {
    case 'hero': return <span class="mug" style={{ width: `${s}rem`, height: `${s}rem` }}><Portrait kind="hero" id={unlock.id} /></span>;
    case 'power': return <Power id={unlock.id} s={s} />;
    case 'gear': return <Gear id={unlock.id} s={s} />;
    case 'stage': return <Ui name="home" s={s * 0.8} />;
    case 'wages': return <Ui name="wages" s={s * 0.8} />;
  }
}

function Notice({ id, profile, first }: { id: MilestoneId; profile: Profile; first: boolean }) {
  const m = MILESTONES[id];
  const done = profile.milestones.includes(id);
  const fresh = profile.fresh.includes(id);
  const hidden = m.secret && !done;
  const [have, need] = m.progress?.(profile) ?? [0, 0];
  return (
    <article class={`notice ${done ? 'done' : ''}`} tabIndex={0} data-first={first ? '' : undefined}>
      <i class="pin" />
      {fresh && <span class="sticker">New</span>}
      <h3>{hidden ? 'Unsigned note' : m.name}</h3>
      <p>{hidden ? 'It is always a cat.' : m.text}</p>
      {!done && !hidden && need > 1 && <div class="progress"><Meter have={have} need={need} /><small>{int(have)} / {int(need)}</small></div>}
      <div class="reward">
        {done && <Prize unlock={m.unlock} />}
        <p><small>{unlockKind(m.unlock)}</small><b>{hidden || (!done && m.unlock.kind === 'hero') ? 'A new hire' : unlockName(m.unlock)}</b></p>
        {done && <span class="stamp">Done</span>}
      </div>
    </article>
  );
}

export function Milestones({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const [view, setView] = useState<View>('all');
  // The "new" stickers stay up while you read, and come off when you leave.
  useEffect(() => () => app.clearFresh(), []);
  const p = app.profile.value;
  const done = (id: MilestoneId): boolean => p.milestones.includes(id);
  const near = (id: MilestoneId): number => {
    const [have, need] = MILESTONES[id].progress?.(p) ?? [0, 1];
    return have / need;
  };
  const order = (id: MilestoneId): number => (p.fresh.includes(id) ? 3 : done(id) ? 0 : 1 + near(id));
  const list = MILESTONE_IDS.filter((id) => view === 'all' || (view === 'done') === done(id)).sort((a, b) => order(b) - order(a));
  return (
    <Scope class="page" label="Milestones" back={onBack} tab={(by) => { app.sound('click'); setView(cycle(VIEWS, view, by)); }}>
      <Head title="Milestones" note={`${p.milestones.length} of ${MILESTONE_IDS.length}`} onBack={onBack}><Tabs items={VIEWS} at={view} onPick={setView} /></Head>
      <div class="body board" data-scroll>
        <div class="notices">
          {list.map((id, i) => <Notice key={id} id={id} profile={p} first={i === 0} />)}
          {list.length === 0 && <article class="notice"><i class="pin" /><h3>Nothing here yet</h3><p>Finish a night and check again.</p><Btn onPress={onBack}>Back</Btn></article>}
        </div>
      </div>
    </Scope>
  );
}
