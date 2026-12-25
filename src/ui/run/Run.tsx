import { useState } from 'preact/hooks';
import { useApp } from '../nav';
import { Settings } from '../screens/Settings';
import { Chest } from './Chest';
import { Dawn } from './Dawn';
import { Draft } from './Draft';
import { Favour } from './Favour';
import { Hud } from './Hud';
import { Pause } from './Pause';
import { Payslip } from './Payslip';

/** One night. The street is always behind this; at most one sheet of paper lies on top of it. */
export function Run() {
  const app = useApp();
  const [settings, setSettings] = useState(false);
  void app.beat.value;
  const w = app.world.value;
  const out = app.outcome.value;
  if (out) return <Payslip key={out.world.cfg.seed} out={out} />;
  if (!w) return null;
  const paused = app.paused.value;
  return (
    <>
      <Hud world={w} away={w.phase !== 'play' || paused} />
      {w.phase === 'draft' && <Draft world={w} />}
      {w.phase === 'favour' && <Favour world={w} />}
      {w.phase === 'chest' && w.chest && <Chest key={w.tally.chests} chest={w.chest} />}
      {w.phase === 'won' && app.dawn.value && <Dawn world={w} />}
      {paused && <Pause world={w} onSettings={() => setSettings(true)} />}
      {paused && settings && <div class="over"><Settings onBack={() => setSettings(false)} /></div>}
    </>
  );
}
