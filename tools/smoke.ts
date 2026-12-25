import { play } from './bot';
for (const [hero, stage] of [['courier', 'lantern'], ['electrician', 'interchange'], ['crossing', 'towers'], ['cat', 'pier']] as const) {
  for (const mask of [true, false]) {
    const r = play({ hero, stage, seed: 7 }, { mask, skill: 0.8 });
    console.log(hero, stage, mask ? 'mask' : 'nomask', r.won ? 'WON' : 'lost', (r.time / 60).toFixed(1), 'lv', r.level, 'k', r.kills, 'peak', r.peak, 'ms', r.msPerStep.toFixed(2), 'amb', r.ambushes, 'blown', r.blown, 'calls', r.calls, JSON.stringify(r.dealt));
  }
}
