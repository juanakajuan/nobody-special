import { useState } from 'preact/hooks';
import { MASTERY_MAX, masteryAt, masteryLevel, type Profile } from '../../meta/profile';
import { heroesOpen, stagesOpen, topRank } from '../../meta/record';
import { ENEMIES } from '../../sim/data/enemies';
import { HEROES } from '../../sim/data/heroes';
import { POWERS } from '../../sim/data/powers';
import { RANKS, rankMods } from '../../sim/data/ranks';
import { STAGES } from '../../sim/data/stages';
import { HERO_IDS, STAGE_IDS, type HeroId, type StageId } from '../../sim/types';
import { Btn, cycle, Head, Meter, Portrait, Power, Prompt, Tabs, Ui } from '../bits';
import { Scope, useApp } from '../nav';
import { form } from '../viewport';
import { howTo, int, percent } from '../words';

const STEPS = [['who', 'Who'], ['where', 'Where and when']] as const;
type Step = (typeof STEPS)[number][0];

function Roster({ at, open, onPick }: { at: HeroId; open: readonly HeroId[]; onPick: (id: HeroId) => void }) {
  return (
    <div class="roster" role="group" aria-label="Heroes">
      {HERO_IDS.map((id) => {
        const ok = open.includes(id);
        return (
          <button type="button" key={id} class={`snap ${ok ? '' : 'locked'}`} aria-pressed={id === at} data-first={id === at ? '' : undefined} aria-label={ok ? HEROES[id].alias : 'Locked'}
            style={{ '--hue': HEROES[id].color }} onClick={() => onPick(id)}>
            <Portrait kind="hero" id={id} />
            {!ok && <Ui name="lock" s={1.1} />}
          </button>
        );
      })}
    </div>
  );
}

function Pass({ id, profile, open, plain, onFlip }: { id: HeroId; profile: Profile; open: boolean; plain: boolean; onFlip: () => void }) {
  const d = HEROES[id];
  const xp = profile.mastery[id] ?? 0;
  const level = masteryLevel(xp);
  const from = masteryAt(level);
  if (!open) {
    return (
      <section class="pass locked" style={{ '--hue': '#8f93a8' }}>
        <span class="slot" />
        <figure class="pass-photo"><Portrait kind="hero" id={id} /></figure>
        <div class="pass-text">
          <h2>Not hired yet</h2>
          <p class="how"><Ui name="lock" /> {howTo('hero', id)}</p>
        </div>
      </section>
    );
  }
  return (
    <section class="pass" data-scroll style={{ '--hue': d.color }}>
      <span class="slot" />
      <button type="button" class="pass-photo" onClick={onFlip} aria-label={plain ? 'Show costume' : 'Show day job'}>
        <Portrait key={`${id}${plain}`} kind={plain ? 'cover' : 'hero'} id={id} alt={plain ? d.name : d.alias} />
        <span class="flip"><Ui name={plain ? 'mask' : 'civilian'} s={1.1} /><span>{plain ? 'Costume' : 'Day job'}</span><Prompt nav="alt1" /></span>
      </button>
      <div class="pass-text">
        <h2>{plain ? d.name : d.alias}</h2>
        <p class="job">{plain ? d.job : `${d.name}, ${d.job.charAt(0).toLowerCase()}${d.job.slice(1)}`}</p>
        <p class="hand">{d.blurb}</p>
        <dl class="facts">
          <div><dt>Health</dt><dd>{d.maxHp + level * 3}</dd></div>
          <div><dt>Speed</dt><dd>{(d.speed * (1 + (d.mods.moveSpeed ?? 0))).toFixed(1)}</dd></div>
          <div><dt>Armour</dt><dd>{d.mods.armor ?? 0}</dd></div>
        </dl>
        <ul class="terms">
          <li><Power id={d.start} s={2.2} /><p><b>{POWERS[d.start].name}</b> {POWERS[d.start].text}</p></li>
          <li><Ui name="star" s={1.5} /><p><b>{d.trait}.</b> {d.growth.text}.</p></li>
          <li><Ui name="civilian" s={1.5} /><p><b>{d.coverName}</b> {d.coverText}</p></li>
        </ul>
        <div class="mastery">
          <b>Mastery {level}</b>
          <Meter have={level >= MASTERY_MAX ? 1 : xp - from} need={level >= MASTERY_MAX ? 1 : masteryAt(level + 1) - from} />
          <small>{level >= MASTERY_MAX ? 'Top grade' : `${int(masteryAt(level + 1) - xp)} to go`}. {level > 0 ? `+${level * 2}% damage, +${level * 3} health.` : 'Each grade: +2% damage, +3 health.'}</small>
        </div>
      </div>
    </section>
  );
}
function Districts({ profile, at, onPick }: { profile: Profile; at: StageId; onPick: (id: StageId) => void }) {
  const open = stagesOpen(profile);
  return (
    <div class="districts" role="group" aria-label="District">
      {STAGE_IDS.map((id) => {
        const s = STAGES[id];
        const ok = open.includes(id);
        const beaten = profile.beaten[id] ?? -1;
        return (
          <button type="button" key={id} class={`route ${ok ? '' : 'locked'}`} aria-pressed={id === at} onClick={() => onPick(id)}>
            <span class="tick">{ok ? id === at && <Ui name="check" s={1.1} /> : <Ui name="lock" s={1} />}</span>
            <span class="route-t"><b>{s.name}</b><small class={ok ? 'route-d' : ''}>{ok ? s.text : howTo('stage', id)}</small>
              {ok && <small class="route-v">{ENEMIES[s.villain].name}{s.wages > 1 ? `. Pays ${percent(s.wages - 1)} more` : ''}{beaten >= 0 ? `. Beaten: ${RANKS[beaten]?.name ?? ''}` : ''}</small>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Overtime({ top, at, stage, onPick }: { top: number; at: number; stage: StageId; onPick: (r: number) => void }) {
  return (
    <div class="overtime">
      <div class="boxes" role="group" aria-label="Overtime">
        {RANKS.map((r, i) => (
          <button type="button" key={r.name} class={i <= at ? 'box on' : 'box'} disabled={i > top} aria-pressed={i === at} aria-label={r.name} onClick={() => onPick(i)}><span>{i}</span></button>
        ))}
      </div>
      <div class="ot-name"><b>{RANKS[at]?.name}</b><span class="pay">Pay {percent(rankMods(at).wages)}</span></div>
      <ul class="rules">
        {RANKS.slice(at === 0 ? 0 : 1, at + 1).map((r) => <li key={r.name}>{r.text}</li>)}
      </ul>
      {top < RANKS.length - 1 && <small class="ot-hint">Win on {STAGES[stage].name} at {RANKS[top]?.name} to open the next one.</small>}
    </div>
  );
}

export function Select({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const p = app.profile.value;
  const s = app.selection.value;
  const [step, setStep] = useState<Step>('who');
  const [look, setLook] = useState<{ hero: HeroId; stage: StageId }>({ hero: s.hero, stage: s.stage });
  const [plain, setPlain] = useState(false);
  const flip = (): void => { app.sound('card'); setPlain(!plain); };
  const open = heroesOpen(p);
  const heroOk = open.includes(look.hero);
  const stageOk = stagesOpen(p).includes(look.stage);
  const top = topRank(p, s.stage);
  const rank = Math.min(s.rank, top);
  const small = form.value !== 'desk';
  const pickHero = (hero: HeroId): void => {
    setLook({ ...look, hero });
    if (open.includes(hero)) { app.sound('card'); app.selection.value = { ...s, hero }; } else app.sound('deny');
  };
  const pickStage = (stage: StageId): void => {
    setLook({ ...look, stage });
    if (stagesOpen(p).includes(stage)) { app.sound('click'); app.selection.value = { ...s, stage, rank: Math.min(s.rank, topRank(p, stage)) }; } else app.sound('deny');
  };
  const start = (): void => {
    if (!heroOk || !stageOk) return;
    app.selection.value = { ...s, rank };
    app.startRun();
  };
  return (
    <Scope class="page select" label="Tonight's shift" back={onBack} alt1={flip} alt2={start}
      tab={(by) => { if (small) { app.sound('click'); setStep(cycle(STEPS, step, by)); } }}>
      <Head title="Tonight's shift" onBack={onBack}>
        {small && <Tabs items={STEPS} at={step} onPick={setStep} />}
      </Head>
      <div class="body select-body">
        {(!small || step === 'who') && (
          <div class="who">
            <Roster at={look.hero} open={open} onPick={pickHero} />
            <Pass key={look.hero} id={look.hero} profile={p} open={heroOk} plain={plain} onFlip={flip} />
          </div>
        )}
        {(!small || step === 'where') && (
          <section class="sheet shift">
            <span class="staple" />
            <div class="shift-scroll" data-scroll>
              <h3>Where</h3>
              <Districts profile={p} at={look.stage} onPick={pickStage} />
              <h3>Overtime</h3>
              <Overtime top={top} at={rank} stage={s.stage} onPick={(r) => { app.sound('click'); app.selection.value = { ...s, rank: r }; }} />
            </div>
          </section>
        )}
        <div class="start">
          <p class="start-note"><b>{heroOk ? HEROES[look.hero].alias : 'Pick a hero'}</b><span>{STAGES[s.stage].name}, {RANKS[rank]?.name}</span></p>
          {small && step === 'who'
            ? <Btn kind="sign" onPress={() => setStep('where')} disabled={!heroOk}>Next</Btn>
            : <Btn kind="sign" sound="stamp" onPress={start} prompt="alt2" disabled={!heroOk || !stageOk}>Start shift</Btn>}
        </div>
      </div>
    </Scope>
  );
}
