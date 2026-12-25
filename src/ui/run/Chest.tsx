import { useEffect, useState } from 'preact/hooks';
import { GEAR } from '../../sim/data/gear';
import { levelText, POWERS } from '../../sim/data/powers';
import type { ChestPrize, ChestResult } from '../../sim/draft';
import type { PowerId } from '../../sim/types';
import { Btn, Count, Gear, Power, Ui } from '../bits';
import { Scope, useApp } from '../nav';
import { int, plain } from '../words';

type Loot = Exclude<ChestPrize, { type: 'evolve' }>;

function Ticket({ p, i }: { p: Loot; i: number }) {
  const [name, note] = p.type === 'power' ? [POWERS[p.id].name, plain(levelText(POWERS[p.id], p.level))] : p.type === 'gear' ? [GEAR[p.id].name, GEAR[p.id].text] : ['Petty cash', `+${int(p.amount)} wages`];
  return (
    <li class="ticket" style={{ '--i': i }}>
      <span class="ticket-art">{p.type === 'power' ? <Power id={p.id} s={3.2} /> : p.type === 'gear' ? <Gear id={p.id} s={3.2} /> : <Ui name="wages" s={2.4} />}</span>
      <span class="ticket-t"><b>{name}</b><small>{note}</small></span>
      {p.type !== 'cash' && <span class="ticket-n"><small>Level</small><b>{p.level}</b></span>}
    </li>
  );
}

/** Evolving is a promotion, with the certificate to prove it. */
function Certificate({ id }: { id: PowerId }) {
  const d = POWERS[id];
  return (
    <article class="cert">
      <span class="tape" />
      <p class="cert-top">Employee of the month</p>
      <div class="cert-art"><Power id={id} evolved s={9} /></div>
      <p class="cert-old"><s>{d.name}</s> is now</p>
      <h1>{d.evo.name}</h1>
      <p class="cert-text">{d.evo.text}</p>
      <span class="stamp">Promoted</span>
    </article>
  );
}

export function Chest({ chest }: { chest: ChestResult }) {
  const app = useApp();
  const evo = chest.prizes.find((p) => p.type === 'evolve');
  const loot = chest.prizes.filter((p): p is Loot => p.type !== 'evolve');
  const [step, setStep] = useState<'shut' | 'open' | 'done'>('shut');
  useEffect(() => {
    if (step === 'done') return;
    const t = setTimeout(() => setStep(step === 'shut' ? 'open' : 'done'), step === 'shut' ? 620 : 700 + loot.length * 170);
    if (step === 'open') app.sound(evo ? 'stamp' : 'open');
    return () => clearTimeout(t);
  }, [step]);
  const press = (): void => {
    if (step !== 'done') { setStep('done'); return; }
    app.sound('confirm');
    app.world.value?.closeChest();
    app.touched();
  };
  return (
    <Scope class={`over chest ${step} ${evo ? 'grand' : ''}`} label="Chest" ok={() => { press(); return true; }} back={press}>
      <div class="chest-tap" onClick={press} />
      {step !== 'shut' && evo && <svg class="rays" viewBox="-50 -50 100 100" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <path key={i} d="M0 0L70 -7.6V7.6Z" transform={`rotate(${(i * 360) / 14})`} />)}</svg>}
      {step === 'shut' || (!evo && loot.length < 3) ? (
        <div class="parcel" aria-hidden="true">
          <span class="flap l" /><span class="flap r" /><span class="carton"><span class="label"><b>Lost property</b><i /><i /><i /></span></span>
        </div>
      ) : null}
      {step !== 'shut' && (
        <div class="spill">
          {evo && <Certificate id={evo.id} />}
          <div class="spill-side">
            {!evo && <h1>{loot.length > 3 ? 'Somebody will miss this' : loot.length > 1 ? 'Finders keepers' : 'Lost property'}</h1>}
            {loot.length > 0 && <ul class="tickets">{loot.map((p, i) => <Ticket key={i} p={p} i={i} />)}</ul>}
            <p class="loot-cash"><Ui name="wages" s={1.5} /><Count to={chest.cash} skip={step === 'done'} ms={650} text={(n) => `+${int(n)}`} /></p>
            <Btn kind="sign" first onPress={press} sound="move">{step === 'done' ? 'Take it' : 'Skip'}</Btn>
          </div>
        </div>
      )}
    </Scope>
  );
}
