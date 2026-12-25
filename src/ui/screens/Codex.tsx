import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Profile } from '../../meta/profile';
import { heroesOpen } from '../../meta/record';
import { ENEMIES, type Behaviour } from '../../sim/data/enemies';
import { FAVOUR_IDS, FAVOURS, type FavourId } from '../../sim/data/favours';
import { GEAR } from '../../sim/data/gear';
import { HEROES } from '../../sim/data/heroes';
import { levelText, POWERS, POWER_MAX } from '../../sim/data/powers';
import { STAGES } from '../../sim/data/stages';
import { ENEMY_IDS, GEAR_IDS, HERO_IDS, POWER_IDS, STAGE_IDS, type EnemyId, type GearId, type HeroId, type PowerId } from '../../sim/types';
import { FavourIcon } from '../icons';
import { cycle, Gear, Head, Ico, Portrait, Power, Tabs, Ui } from '../bits';
import { Scope, useApp } from '../nav';
import { howTo, int, plain } from '../words';

const TABS = [['powers', 'Powers'], ['gear', 'Gear'], ['favours', 'Favours'], ['villains', 'Villains'], ['heroes', 'Staff']] as const;
type Tab = (typeof TABS)[number][0];

/** Blacked out, the way a council releases a document. */
const Redacted = ({ w }: { w: number }) => <span class="redacted" style={{ width: `${w}rem` }} aria-label="Unknown" />;
const Facts = ({ rows }: { rows: readonly (readonly [string, ComponentChildren])[] }) => (
  <dl class="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
);

function PowerFile({ id, p }: { id: PowerId; p: Profile }) {
  const d = POWERS[id];
  if (!p.seen.powers.includes(id)) return <Unknown hint="Take it during a night to open this file." />;
  const evolved = p.seen.evolved.includes(id);
  return (
    <>
      <header><Power id={id} s={5.2} /><div><h2>{d.name}</h2><p class="kind">{d.kind}</p><p>{d.text}</p></div></header>
      <ol class="grades">
        {Array.from({ length: POWER_MAX }, (_, i) => <li key={i}><b>{i + 1}</b><span>{i === 0 ? `${d.base.dmg} damage${d.kind === 'Ally' || d.base.cd < 0.5 ? '' : `, every ${d.base.cd} seconds`}` : plain(levelText(d, i + 1))}</span></li>)}
      </ol>
      <div class="promotion">
        <span class="sum"><Power id={id} s={2.6} /><i>+</i><Gear id={d.evo.gear} s={2.4} /><i>=</i>{evolved ? <Power id={id} evolved s={3.2} /> : <span class="tile none big"><Ui name="lock" s={1.4} /></span>}</span>
        <p><b>{evolved ? d.evo.name : <Redacted w={9} />}</b><span>{evolved ? d.evo.text : `Reach level ${POWER_MAX}, carry ${GEAR[d.evo.gear].name}, then open a chest.`}</span></p>
      </div>
    </>
  );
}

function GearFile({ id, p }: { id: GearId; p: Profile }) {
  if (!p.seen.gear.includes(id)) return <Unknown hint="Take it during a night to open this file." />;
  const d = GEAR[id];
  const pairs = POWER_IDS.filter((o) => POWERS[o].evo.gear === id);
  return (
    <>
      <header><Gear id={id} s={5.2} /><div><h2>{d.name}</h2><p class="kind">{d.max} levels</p><p>{d.text} per level.</p></div></header>
      <h3>Evolves</h3>
      <ul class="pairs">
        {pairs.map((o) => <li key={o}><Power id={o} evolved={p.seen.evolved.includes(o)} s={3} /><p><b>{p.seen.powers.includes(o) ? POWERS[o].name : <Redacted w={7} />}</b><span>{p.seen.evolved.includes(o) ? `into ${POWERS[o].evo.name}` : 'into something better'}</span></p></li>)}
        {pairs.length === 0 && <li><p>Nothing. Still useful.</p></li>}
      </ul>
    </>
  );
}

function FavourFile({ id, p }: { id: FavourId; p: Profile }) {
  if (!p.seen.favours.includes(id)) return <Unknown hint="Finish an emergency or beat a boss, and somebody will owe you one." />;
  const d = FAVOURS[id];
  return <header><Ico s={5.2}><FavourIcon id={id} size={64} /></Ico><div><h2>{d.name}</h2><p class="kind">From {d.from}</p><p>{d.text}</p></div></header>;
}

const HABITS: Readonly<Record<Behaviour['kind'], string>> = {
  chase: 'Walks straight at you.', charge: 'Stops, lines up, then runs in a straight line.', shoot: 'Keeps its distance and shoots.', leap: 'Jumps to where you were standing.',
  fuse: 'Runs up and explodes.', fly: 'Flies over everything.', spot: 'Sees through your cover.', steal: 'Grabs dropped pickups and runs.', rally: 'Speeds up everyone near it.',
  spin: 'Bounces off everything.', boss: 'Several attacks. All of them are marked on the ground first.',
};
function EnemyFile({ id, p }: { id: EnemyId; p: Profile }) {
  const n = p.seen.enemies[id] ?? 0;
  if (n === 0) return <Unknown hint="Beat one to open this file." photo={<Portrait kind="enemy" id={id} />} />;
  const d = ENEMIES[id];
  const home = STAGE_IDS.find((s) => STAGES[s].villain === id || STAGES[s].lieutenant === id || STAGES[s].waves.some((w) => w.mix.some(([e]) => e === id)));
  return (
    <>
      <header><figure class="mugshot"><Portrait kind="enemy" id={id} alt={d.name} /></figure><div><h2>{d.name}</h2><p class="kind">{home && id !== 'spotter' && id !== 'bomber' ? STAGES[home].name : 'Everywhere'}</p><p class="hand">{d.blurb}</p></div></header>
      <Facts rows={[['Health', int(d.hp)], ['Hits for', d.dmg], ['Speed', d.speed.toFixed(1)], ['Beaten', int(n)]]} />
      <p>{HABITS[d.behaviour.kind]}{d.shield ? ' Its front is armoured. Hit it from behind.' : ''}</p>
    </>
  );
}

function HeroFile({ id, p }: { id: HeroId; p: Profile }) {
  if (!heroesOpen(p).includes(id)) return <Unknown hint={howTo('hero', id)} photo={<Portrait kind="hero" id={id} />} />;
  const d = HEROES[id];
  return (
    <>
      <header class="pair"><figure class="mugshot" style={{ background: d.color }}><Portrait kind="hero" id={id} alt={d.alias} /></figure><figure class="mugshot"><Portrait kind="cover" id={id} alt={d.name} /></figure>
        <div><h2>{d.alias}</h2><p class="kind">{d.name}. {d.job}</p><p class="hand">{d.blurb}</p></div></header>
      <Facts rows={[['Health', d.maxHp], ['Speed', (d.speed * (1 + (d.mods.moveSpeed ?? 0))).toFixed(1)], ['Won', p.winners.includes(id) ? 'Yes' : 'Not yet']]} />
      <ul class="pairs">
        <li><Power id={d.start} s={3} /><p><b>{POWERS[d.start].name}</b><span>Starting power</span></p></li>
        <li><Ui name="star" s={2} /><p><b>{d.trait}</b><span>{d.growth.text}</span></p></li>
        <li><Ui name="civilian" s={2} /><p><b>{d.coverName}</b><span>{d.coverText}</span></p></li>
      </ul>
    </>
  );
}

const Unknown = ({ hint, photo }: { hint: string; photo?: ComponentChildren }) => (
  <div class="unknown">{photo && <figure class="mugshot">{photo}</figure>}<h2><Redacted w={11} /></h2><p><Redacted w={16} /></p><p><Redacted w={12} /></p><p class="hint">{hint}</p></div>
);

export function Codex({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const p = app.profile.value;
  const [tab, setTab] = useState<Tab>('powers');
  const [at, setAt] = useState<Record<Tab, string>>({ powers: POWER_IDS.find((o) => p.seen.powers.includes(o)) ?? 'slipstream', gear: GEAR_IDS.find((o) => p.seen.gear.includes(o)) ?? 'gym', favours: FAVOUR_IDS.find((o) => p.seen.favours.includes(o)) ?? 'nightowl', villains: ENEMY_IDS.find((o) => p.seen.enemies[o]) ?? 'bailiff', heroes: 'courier' });
  const go = (t: Tab): void => setTab(t);
  const cell = <T extends string>(id: T, name: string, known: boolean, art: ComponentChildren) => (
    <button type="button" key={id} class={`entry ${known ? '' : 'unknown'}`} aria-pressed={at[tab] === id} data-first={at[tab] === id ? '' : undefined} aria-label={known ? name : 'Unknown'}
      onClick={() => { app.sound('click'); setAt({ ...at, [tab]: id }); }} onFocus={() => setAt((a) => ({ ...a, [tab]: id }))}>
      {art}<span>{known ? name : ''}</span>
    </button>
  );
  const pick = <T extends string>(ids: readonly T[]): T => ids.find((i) => i === at[tab]) ?? ids[0]!;
  const seen = { powers: [p.seen.powers.length, POWER_IDS.length], gear: [p.seen.gear.length, GEAR_IDS.length], favours: [p.seen.favours.length, FAVOUR_IDS.length], villains: [Object.values(p.seen.enemies).filter((n) => n > 0).length, ENEMY_IDS.length], heroes: [heroesOpen(p).length, HERO_IDS.length] }[tab];
  return (
    <Scope class="page" label="Codex" back={onBack} tab={(by) => { app.sound('click'); go(cycle(TABS, tab, by)); }}>
      <Head title="Codex" note={`${seen[0]} of ${seen[1]}`} onBack={onBack} />
      <div class="body folder">
        <Tabs items={TABS} at={tab} onPick={go} />
        <div class="folder-in">
          <div class={`entries ${tab}`} data-scroll key={tab}>
            {tab === 'powers' && POWER_IDS.map((id) => cell(id, POWERS[id].name, p.seen.powers.includes(id), <Power id={id} evolved={p.seen.evolved.includes(id)} s={2.8} />))}
            {tab === 'gear' && GEAR_IDS.map((id) => cell(id, GEAR[id].name, p.seen.gear.includes(id), <Gear id={id} s={2.8} />))}
            {tab === 'favours' && FAVOUR_IDS.map((id) => cell(id, FAVOURS[id].name, p.seen.favours.includes(id), <Ico s={2.8}><FavourIcon id={id} size={48} /></Ico>))}
            {tab === 'villains' && ENEMY_IDS.map((id) => cell(id, ENEMIES[id].name, (p.seen.enemies[id] ?? 0) > 0, <Ico s={4.6}><Portrait kind="enemy" id={id} /></Ico>))}
            {tab === 'heroes' && HERO_IDS.map((id) => cell(id, HEROES[id].alias, heroesOpen(p).includes(id), <Ico s={4.6}><Portrait kind="hero" id={id} /></Ico>))}
          </div>
          <article class="file sheet" data-scroll tabIndex={0} key={`${tab}${at[tab]}`}>
            <span class="staple" />
            {tab === 'powers' && <PowerFile id={pick(POWER_IDS)} p={p} />}
            {tab === 'gear' && <GearFile id={pick(GEAR_IDS)} p={p} />}
            {tab === 'favours' && <FavourFile id={pick(FAVOUR_IDS)} p={p} />}
            {tab === 'villains' && <EnemyFile id={pick(ENEMY_IDS)} p={p} />}
            {tab === 'heroes' && <HeroFile id={pick(HERO_IDS)} p={p} />}
          </article>
        </div>
      </div>
    </Scope>
  );
}
