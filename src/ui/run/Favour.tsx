import { FAVOURS } from '../../sim/data/favours';
import type { World } from '../../sim/world';
import { FavourIcon } from '../icons';
import { Ico, useDigits, useSettled } from '../bits';
import { Scope, useApp } from '../nav';

const STOCK = ['ruled', 'napkin', 'receipt'] as const;

/** Handwritten IOUs on whatever paper was to hand. */
export function Favour({ world: w }: { world: World }) {
  const app = useApp();
  const settled = useSettled(420, w.favourOffer);
  const pick = (i: number): void => {
    if (!w.favourOffer[i] || !settled()) return;
    app.sound('stamp');
    w.chooseFavour(i);
    app.touched();
  };
  useDigits(pick);
  return (
    <Scope class="over favours-over" label="Favour">
      <header class="draft-head"><h1>Somebody owes you</h1><p>Keep one</p></header>
      <div class="ious">
        {w.favourOffer.map((id, i) => {
          const f = FAVOURS[id];
          return (
            <button type="button" key={id} class={`iou ${STOCK[i % 3] ?? 'ruled'}`} style={{ '--i': i }} data-first={i === 0 ? '' : undefined} onClick={() => pick(i)}>
              {i % 3 !== 2 && <span class="tape" />}
              <span class="iou-head"><Ico s={3.6}><FavourIcon id={id} size={64} /></Ico><span class="iou-word">IOU</span><kbd class="num">{i + 1}</kbd></span>
              <h2>{f.name}</h2>
              <p>{f.text}</p>
              <span class="from">from {f.from}</span>
            </button>
          );
        })}
      </div>
    </Scope>
  );
}
