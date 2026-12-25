import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { GEAR } from '../../sim/data/gear';
import { levelText, POWERS, POWER_MAX } from '../../sim/data/powers';
import type { DraftCard } from '../../sim/draft';
import { GEAR_SLOTS, type World } from '../../sim/world';
import { Btn, Build, Gear, Pips, Power, Prompt, Ui, useDigits, useSettled } from '../bits';
import { focusFirst, Scope, useApp } from '../nav';
import { form } from '../viewport';
import { int, plain } from '../words';

const FOOD = 'Leftovers';

/** What this card would combine with, in one line. */
function Pairing({ card, w }: { card: DraftCard; w: World }) {
  if (card.type === 'power') {
    const evo = POWERS[card.id].evo;
    const own = w.gear.some((g) => g.id === evo.gear);
    return <p class={`pairing ${own ? 'have' : ''}`}><Gear id={evo.gear} s={1.7} /><span>{own ? 'Evolves with your' : 'Evolves with'} <b>{GEAR[evo.gear].name}</b></span></p>;
  }
  if (card.type !== 'gear') return null;
  const mine = w.powers.filter((p) => !p.evolved && POWERS[p.id].evo.gear === card.id);
  if (mine.length === 0) return null;
  return <p class="pairing have">{mine.map((p) => <Power key={p.id} id={p.id} s={1.7} />)}<span>Evolves your <b>{mine.map((p) => POWERS[p.id].name).join(', ')}</b></span></p>;
}

function face(card: DraftCard, w: World): { name: string; tag: string; text: string; level: number; of: number } {
  switch (card.type) {
    case 'power': { const d = POWERS[card.id]; return { name: d.name, tag: d.kind, text: card.level === 1 ? d.text : plain(levelText(d, card.level)), level: card.level, of: POWER_MAX }; }
    case 'gear': { const d = GEAR[card.id]; return { name: d.name, tag: 'Gear', text: d.text, level: card.level, of: d.max }; }
    case 'cash': return { name: 'Petty cash', tag: 'Cash', text: `+${int(card.amount * w.wageRate())} wages`, level: 0, of: 0 };
    case 'food': return { name: FOOD, tag: 'Food', text: `Heals ${card.amount} health`, level: 0, of: 0 };
  }
}

export function Draft({ world: w }: { world: World }) {
  const app = useApp();
  const [round, setRound] = useState(0);
  const [ban, setBan] = useState(false);
  const [aim, setAim] = useState(0);
  const settled = useSettled(round === 0 ? 420 : 260, round);
  const cards = useRef<HTMLDivElement>(null);
  const [struck, setStruck] = useState(0);
  useLayoutEffect(() => { focusFirst(); }, [round]);
  useLayoutEffect(() => { if (struck > 0) cards.current?.querySelectorAll('button')[aim]?.focus({ preventScroll: true }); }, [struck]);
  const next = (): void => { setRound(round + 1); setBan(false); app.touched(); };
  const pick = (i: number): void => {
    const c = w.draft[i];
    if (!c || !settled()) return;
    if (ban) { strike(i); return; }
    app.sound('card');
    w.choose(i);
    next();
  };
  const strike = (i: number): void => {
    if (w.banish(i)) { app.sound('stamp'); setAim(i); setBan(false); setStruck(struck + 1); app.touched(); } else app.sound('deny');
  };
  const reroll = (): void => {
    if (!settled()) return;
    if (w.reroll()) { app.sound('reroll'); next(); } else app.sound('deny');
  };
  const skip = (): void => {
    if (!settled()) return;
    if (w.skip()) { app.sound('confirm'); next(); } else app.sound('deny');
  };
  const canBan = w.banishes > 0 && w.draft.some((c) => c.type === 'power' || c.type === 'gear');
  useDigits(pick);
  const at = w.hero.level - w.pendingLevels;
  return (
    <Scope class={`over draft of${w.draft.length}`} label="Level up" alt1={reroll} alt2={() => { if (ban) strike(aim); else if (canBan) { app.sound('click'); setBan(true); } }} back={() => { if (ban) { app.sound('back'); setBan(false); } }}>
      <header class="draft-head">
        <h1>{ban ? 'Banish which one?' : `Level ${at}`}</h1>
        <p>{ban ? 'It will not come back tonight.' : 'Pick one'}</p>
      </header>
      <div ref={cards} class={`cards n${w.draft.length} ${ban ? 'banning' : ''}`}>
        {w.draft.map((c, i) => {
          const f = face(c, w);
          const fresh = c.type === 'power' && c.level === 1;
          return (
            <div class="hang" key={`${round}-${'id' in c ? c.id : c.type}${i}`} style={{ '--i': i }}>
              <span class="strap" />
              <button type="button" class={`card ${c.type}`} data-first={i === 0 ? '' : undefined} onFocus={() => setAim(i)} onClick={() => pick(i)}>
                <span class="clip" />
                <span class="card-top"><kbd class="num">{i + 1}</kbd><span>{f.tag}</span></span>
                <span class="card-art">{c.type === 'power' ? <Power id={c.id} s={6.4} /> : c.type === 'gear' ? <Gear id={c.id} s={6.4} /> : <Ui name={c.type === 'cash' ? 'wages' : 'heart'} s={4.2} />}</span>
                <span class="card-main">
                  <h2>{f.name}</h2>
                  {f.of > 0 && <span class="card-level">{fresh || f.level === 1 ? <em>New</em> : <b>Level {f.level}</b>}<Pips n={f.level - 1} of={f.of} next /></span>}
                  <p class="card-text">{f.text}</p>
                </span>
                <Pairing card={c} w={w} />
                {ban && 'id' in c && <span class="ban-mark"><Ui name="ban" s={4} /></span>}
              </button>
            </div>
          );
        })}
      </div>
      <footer class="draft-foot">
        <span class="vital"><Ui name="heart" s={1.2} />{Math.ceil(w.hero.hp)} / {Math.round(w.stats.maxHp)}</span>
        {form.value !== 'short' && <Build powers={w.powers} gear={w.gear} slots={w.maxPowers} />}
        <div class="draft-btns">
          <Btn icon="dice" onPress={reroll} disabled={w.rerolls <= 0} prompt="alt1" sound="move">Reroll <b class="n">{w.rerolls}</b></Btn>
          <Btn icon="ban" onPress={() => setBan(!ban)} disabled={!canBan} prompt="alt2">{ban ? 'Keep all' : <>Banish <b class="n">{w.banishes}</b></>}</Btn>
          <Btn icon="skip" onPress={skip} disabled={w.skips <= 0} sound="move">Skip <b class="n">{w.skips}</b></Btn>
        </div>
      </footer>
      <span class="sr">{GEAR_SLOTS - w.gear.length} gear slots left<Prompt nav="ok" /></span>
    </Scope>
  );
}
