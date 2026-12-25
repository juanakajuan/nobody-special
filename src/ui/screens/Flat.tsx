import { useState } from 'preact/hooks';
import { SHOP, SHOP_IDS, shopPrice, type ShopId } from '../../meta/shop';
import { ShopIcon } from '../icons';
import { Btn, Head, Ico, Pips, Ui, useConfirm } from '../bits';
import { Scope, useApp } from '../nav';
import { int } from '../words';
import { Room } from './Room';

/** "+4% damage" at level 3 reads "+12% damage". */
const atLevel = (text: string, n: number): string => text.replace(/[\d.]+/, (v) => String(Math.round(Number(v) * n * 100) / 100));

export function Flat({ onBack }: { onBack: () => void }) {
  const app = useApp();
  const p = app.profile.value;
  const [at, setAt] = useState<ShopId>('dumbbells');
  const [sure, arm] = useConfirm();
  const item = SHOP[at];
  const have = p.shop[at] ?? 0;
  const full = have >= item.max;
  const price = shopPrice(item, have);
  const spent = SHOP_IDS.reduce((sum, id) => sum + Array.from({ length: p.shop[id] ?? 0 }, (_, i) => shopPrice(SHOP[id], i)).reduce((a, b) => a + b, 0), 0);
  const pick = (id: ShopId): void => { app.sound('click'); setAt(id); };
  const buy = (): void => { app.sound(app.buy(at) ? 'buy' : 'deny'); };
  const refund = (): void => {
    if (!sure) { arm(); return; }
    app.refund();
  };
  return (
    <Scope class="page flat" label="Your flat" back={onBack} alt1={buy}>
      <Head title="Your flat" onBack={onBack}>
        <span class="purse"><Ui name="wages" s={1.4} />{int(p.wages)}</span>
      </Head>
      <div class="body flat-body">
        <figure class="photo"><Room owned={p.shop} at={at} onPick={pick} /></figure>
        <section class="advert sheet">
          <Ico s={3.6}><ShopIcon id={at} size={64} /></Ico>
          <div class="advert-t">
            <h2>{item.name}</h2>
            <Pips n={have} of={item.max} next />
          </div>
          <p class="advert-now">{have > 0 ? <>Now <b>{atLevel(item.text, have)}</b>. </> : 'Not bought yet. '}{full ? 'Nothing left to add.' : <>Next <b>{atLevel(item.text, have + 1)}</b>.</>}</p>
          <Btn kind="sign" onPress={buy} prompt="alt1" disabled={full || p.wages < price} sound="move">{full ? 'All yours' : `Buy for ${int(price)}`}</Btn>
        </section>
        <section class="classified">
          <h2><span>Classified</span><small>Permanent. Buyer collects.</small></h2>
          <div class="ads" data-scroll>
            {SHOP_IDS.map((id, i) => {
              const s = SHOP[id];
              const n = p.shop[id] ?? 0;
              const cost = shopPrice(s, n);
              const state = n >= s.max ? 'done' : p.wages >= cost ? 'can' : 'cannot';
              return (
                <button type="button" key={id} class="ad" data-first={i === 0 ? '' : undefined} aria-pressed={id === at} onClick={() => { if (id === at) buy(); else pick(id); }}
                  onFocus={() => setAt(id)}>
                  <Ico s={1.7}><ShopIcon id={id} size={32} /></Ico>
                  <span class="ad-t"><b>{s.name}</b><small>{s.text}</small></span>
                  <span class={`price ${state}`}>{state === 'done' ? <Ui name="check" s={1} /> : int(cost)}</span>
                </button>
              );
            })}
          </div>
          <footer>
            <Btn kind="quiet" onPress={refund} disabled={spent === 0} sound={sure ? 'buy' : 'click'}>{sure ? `Yes, sell the lot for ${int(spent)}` : 'Sell everything back'}</Btn>
          </footer>
        </section>
      </div>
    </Scope>
  );
}
