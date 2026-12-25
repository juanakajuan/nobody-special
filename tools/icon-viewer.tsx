/**
 * Contact sheet for the icon set. /icons.html shows everything at 96, 48 and 32 px on navy and on paper.
 * Options: ?set=powers|gear|favours|shop|calls|ui|logo|app  &only=thermos,kettle  &zoom=2
 */
import { render, type JSX } from 'preact';
import { FAVOUR_IDS } from '../src/sim/data/favours';
import { SHOP_IDS } from '../src/meta/shop';
import { CALL_IDS, GEAR_IDS, POWER_IDS } from '../src/sim/types';
import { CallIcon, FavourIcon, GearIcon, Logo, PowerIcon, ShopIcon, UI_ICONS, UiIcon } from '../src/ui/icons';
import { AppIcon } from '../src/ui/icons/app-icon';

const query = new URLSearchParams(location.search);
const only = query.get('only')?.split(',');
const pick = query.get('set');
const zoom = Number(query.get('zoom') ?? 1);

interface Item { readonly name: string; readonly draw: (size: number) => JSX.Element }
const sets: Readonly<Record<string, readonly Item[]>> = {
  powers: POWER_IDS.flatMap((id) => [
    { name: id, draw: (size: number) => <PowerIcon id={id} size={size} /> },
    { name: `${id} +`, draw: (size: number) => <PowerIcon id={id} evolved size={size} /> },
  ]),
  gear: GEAR_IDS.map((id) => ({ name: id, draw: (size) => <GearIcon id={id} size={size} /> })),
  favours: FAVOUR_IDS.map((id) => ({ name: id, draw: (size) => <FavourIcon id={id} size={size} /> })),
  shop: SHOP_IDS.map((id) => ({ name: id, draw: (size) => <ShopIcon id={id} size={size} /> })),
  calls: CALL_IDS.map((id) => ({ name: id, draw: (size) => <CallIcon id={id} size={size} /> })),
  ui: UI_ICONS.map((name) => ({ name, draw: (size) => <UiIcon name={name} size={size} /> })),
};

const NAVY = { background: '#1c1a33', color: '#f7efe0' };
const PAPER = { background: '#f7efe0', color: '#1c1a33' };
const row = { display: 'flex', alignItems: 'center', gap: '6px', padding: '5px' };

const Cell = ({ item }: { item: Item }): JSX.Element => (
  <figure style={{ margin: 0 }}>
    {[NAVY, PAPER].map((tone) => (
      <div key={tone.background} style={{ ...tone, ...row }}>
        {item.draw(96 * zoom)}
        <div style={{ display: 'grid', gap: '6px', justifyItems: 'center' }}>{item.draw(48)}{item.draw(32)}</div>
      </div>
    ))}
    <figcaption style={{ font: '11px monospace', color: '#fff', padding: '1px 5px 0' }}>{item.name}</figcaption>
  </figure>
);

const Sheet = (): JSX.Element => (
  <main style={{ padding: '8px' }}>
    {Object.entries(sets).filter(([name]) => !pick || pick === name).map(([name, items]) => (
      <section key={name} style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '10px' }}>
        {items.filter((i) => !only || only.includes(i.name.replace(' +', ''))).map((item) => <Cell key={item.name} item={item} />)}
      </section>
    ))}
    {!pick || pick === 'logo' ? (
      <section style={{ display: 'flex', alignItems: 'center', gap: '24px', ...NAVY, padding: '16px' }}><Logo width={700} /><Logo width={360} /><Logo width={220} /></section>
    ) : null}
    {!pick || pick === 'app' ? (
      <section id="app-icons" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', background: '#888' }}>
        <AppIcon size={256} /><AppIcon size={256} bleed /><AppIcon size={64} /><AppIcon size={32} /><AppIcon size={16} />
      </section>
    ) : null}
  </main>
);

document.body.style.cssText = 'margin:0;background:#56506e';
const host = document.getElementById('app');
if (host) render(<Sheet />, host);
requestAnimationFrame(() => { document.title = 'ready'; });
