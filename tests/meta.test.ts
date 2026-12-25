import { describe, expect, it } from 'vitest';
import { MILESTONE_IDS, MILESTONES, START_GEAR, START_HEROES, START_POWERS, unlocked, unlockHint, type Unlock } from '../src/meta/milestones';
import { exportCode, importCode, masteryAt, masteryLevel, newProfile, parseProfile } from '../src/meta/profile';
import { dailyConfig, recordRun, runConfig, topRank } from '../src/meta/record';
import { SHOP, SHOP_IDS, shopMods, shopPrice } from '../src/meta/shop';
import { GEAR_IDS, HERO_IDS, POWER_IDS, STAGE_IDS } from '../src/sim/types';
import { World } from '../src/sim/world';

describe('unlocks', () => {
  it('make everything reachable, exactly once', () => {
    const all = { ...newProfile(), milestones: [...MILESTONE_IDS] };
    const check = (got: readonly string[], want: readonly string[]): void => { expect([...got].sort()).toEqual([...want].sort()); };
    check(unlocked(all, 'hero', START_HEROES), HERO_IDS);
    check(unlocked(all, 'power', START_POWERS), POWER_IDS);
    check(unlocked(all, 'gear', START_GEAR), GEAR_IDS);
    check(unlocked(all, 'stage', ['lantern']), STAGE_IDS);
  });
  it('have a hint for every locked thing', () => {
    for (const m of MILESTONE_IDS) { const u: Unlock = MILESTONES[m].unlock; if ('id' in u) expect(unlockHint(u.kind, u.id)).toBe(m); }
  });
});

describe('saves', () => {
  it('round-trip through a code', () => {
    const p = newProfile();
    p.wages = 1234; p.cats = 2; p.mastery.cat = 900; p.beaten.pier = 4; p.settings.master = 0.3;
    expect(importCode(exportCode(p))).toEqual(p);
  });
  it('keep the dates of past nights', () => {
    const p = newProfile();
    const now = Date.UTC(2026, 11, 25, 12);
    recordRun(p, new World(runConfig(p, 'courier', 'lantern', 0, 1)), false, 0, now);
    expect(importCode(exportCode(p))?.history[0]?.at).toBe(now);
  });
  it('survive nonsense', () => {
    for (const bad of [null, 3, 'x', [], {}, { settings: 5, shop: { dumbbells: 1e9, nope: 2 }, wages: -5, history: [1, {}, null], seen: [], beaten: { lantern: 'x' }, daily: { bad: 1 } }]) {
      const p = parseProfile(bad);
      expect(p.wages).toBeGreaterThanOrEqual(0);
      expect(p.shop.dumbbells ?? 0).toBeLessThanOrEqual(SHOP.dumbbells.max);
      expect(p.settings.keys.mask.length).toBeGreaterThan(0);
    }
    expect(importCode('not a save')).toBeNull();
    expect(importCode(btoa('{"a":1}'))).toBeNull();
  });
});

describe('a finished run', () => {
  it('pays wages, records the win and opens the next district', () => {
    const p = newProfile();
    const w = new World(runConfig(p, 'courier', 'lantern', 0, 1));
    w.tally.wages = 120.4; w.tally.kills = 600; w.time = 910;
    const r = recordRun(p, w, true, 1, Date.UTC(2026, 11, 25, 12));
    expect(r.wages).toBe(120);
    expect(p.wages).toBeGreaterThanOrEqual(120);
    expect(r.milestones).toContain('dawn1');
    expect(r.milestones).toContain('p_heat');
    expect(unlocked(p, 'stage', ['lantern'])).toContain('interchange');
    expect(topRank(p, 'lantern')).toBe(1);
    expect(p.history).toHaveLength(1);
    expect(recordRun(p, w, true, 0, 0).milestones).not.toContain('dawn1');
  });
  it('counts a daily shift for the day it began, and an early clean spell even after a later hit', () => {
    const p = newProfile();
    const start = Date.UTC(2026, 0, 2, 12);
    const w = new World(dailyConfig(start));
    w.time = 600; w.tally.taken = 9; w.tally.firstHurt = 400;
    expect(recordRun(p, w, false, 0, start).milestones).toContain('untouched');
    recordRun(p, w, false, 0, start + 864e5);
    expect(Object.keys(p.daily)).toHaveLength(1);
  });
  it('does not let the daily shift unlock ranks', () => {
    const p = newProfile();
    const w = new World(dailyConfig(Date.UTC(2026, 0, 2, 12)));
    recordRun(p, w, true, 0, Date.UTC(2026, 0, 2, 12));
    expect(Object.keys(p.beaten)).toHaveLength(0);
    expect(Object.keys(p.daily)).toHaveLength(1);
  });
});

describe('shop and mastery', () => {
  it('sum into stats and get dearer', () => {
    expect(shopMods({ dumbbells: 2, mattress: 1 })).toEqual({ damage: 0.08, maxHp: 10 });
    for (const id of SHOP_IDS) expect(shopPrice(SHOP[id], 1)).toBeGreaterThan(shopPrice(SHOP[id], 0));
  });
  it('mastery levels match their thresholds', () => {
    for (let l = 1; l <= 10; l++) { expect(masteryLevel(masteryAt(l))).toBe(l); expect(masteryLevel(masteryAt(l) - 1)).toBe(l - 1); }
  });
});
