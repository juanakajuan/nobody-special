import { describe, expect, it } from 'vitest';
import { play } from '../tools/bot';
import { FAVOUR_IDS } from '../src/sim/data/favours';
import { GEAR } from '../src/sim/data/gear';
import { levelText, paramsAt, POWER_MAX, POWERS } from '../src/sim/data/powers';
import { spawnAtEdge } from '../src/sim/director';
import { rankMods } from '../src/sim/data/ranks';
import { CELL, PROPS, propsInCell, STAGES, type PropPlacement } from '../src/sim/data/stages';
import { ENEMY_IDS, GEAR_IDS, HERO_IDS, POWER_IDS, STAGE_IDS, type PowerId } from '../src/sim/types';
import { clockText, STEP, World, type RunConfig } from '../src/sim/world';

const cfg = (o: Partial<RunConfig> = {}): RunConfig => ({ hero: 'courier', stage: 'lantern', seed: 5, rank: 0, meta: {}, powers: POWER_IDS, gear: GEAR_IDS, daily: false, ...o });
const idle = { mx: 0, my: 0, mask: false };
const run = (w: World, seconds: number, input = idle): void => {
  for (let i = 0; i < seconds / STEP; i++) {
    if (w.phase === 'draft') w.choose(0);
    else if (w.phase === 'favour') w.chooseFavour(0);
    else if (w.phase === 'chest') w.closeChest();
    w.step(input);
    w.events.length = 0;
  }
};

describe('a night', () => {
  it('is the same every time for the same seed and inputs', () => {
    const a = play({ hero: 'nurse', stage: 'towers', seed: 11 }, { mask: true, skill: 0.8 }, 200);
    const b = play({ hero: 'nurse', stage: 'towers', seed: 11 }, { mask: true, skill: 0.8 }, 200);
    expect({ ...a, msPerStep: 0 }).toEqual({ ...b, msPerStep: 0 });
  });
  it('ends in a loss if you stand still', () => {
    const w = new World(cfg());
    run(w, 400);
    expect(w.phase).toBe('lost');
  });
  it('is won when the villain falls at dawn, and can go on after', () => {
    const w = new World(cfg({ meta: { maxHp: 1e7, damage: 400 } }));
    for (let i = 0; i < 20 * 60 * 60 && w.phase !== 'won'; i++) {
      if (w.phase === 'draft') w.choose(0);
      else if (w.phase === 'favour') w.chooseFavour(0);
      else if (w.phase === 'chest') w.closeChest();
      w.step(idle);
      w.events.length = 0;
    }
    expect(w.phase).toBe('won');
    expect(w.tally.bossKills).toBe(3);
    expect(clockText(w.clock)).toBe('6:00 am');
    w.goEndless();
    expect(w.atWin?.bossKills).toBe(3);
    run(w, 200);
    expect(w.clock).toBeGreaterThan(900);
    expect(w.tally.bossKills).toBeGreaterThanOrEqual(4);
  });
  it.each(HERO_IDS)('starts %s in every district without broken numbers', (hero) => {
    for (const stage of STAGE_IDS) {
      const r = play({ hero, stage, seed: 3 }, { mask: true, skill: 0.6 }, 90);
      expect(Number.isFinite(r.taken + r.kills + r.wages)).toBe(true);
    }
  });
});

describe('the mask', () => {
  const ready = (): World => {
    const w = new World(cfg({ hero: 'electrician' }));
    run(w, 3.1);
    return w;
  };
  it('hides you, banks shots, and goes off when you put it back on', () => {
    const w = ready();
    w.step({ ...idle, mask: true });
    expect(w.hero.identity).toBe('cover');
    run(w, 2.5);
    expect(w.hero.identity).toBe('cover');
    expect(w.powers[0]!.bank).toBeGreaterThan(1);
    w.step({ ...idle, mask: true });
    expect(w.hero.identity).toBe('masked');
    expect(w.tally.ambushes).toBe(1);
    expect(w.queue.length).toBeGreaterThan(0);
    expect(w.hero.coverCd).toBeGreaterThan(5);
  });
  it('blows your cover if you wait too long', () => {
    const w = ready();
    w.step({ ...idle, mask: true });
    run(w, 9);
    expect(w.hero.identity).toBe('masked');
    expect(w.tally.blown).toBe(1);
    expect(w.tally.ambushes).toBe(0);
  });
  it('makes the crowd go to where you vanished, not to you', () => {
    const w = new World(cfg({ hero: 'courier', powers: [], meta: { coverTime: 9, maxHp: 1000, damage: -1 } }));
    run(w, 3.2);
    w.step({ ...idle, mask: true });
    const from = { ...w.lastSeen };
    run(w, 7, { mx: 1, my: 0, mask: false });
    let sx = 0;
    for (let i = 0; i < w.enemies.n; i++) sx += Math.abs(w.enemies.x[i]! - from.x) < 5 ? 1 : 0;
    expect(w.hero.identity).toBe('cover');
    expect(sx).toBeGreaterThan(2);
  });
});

describe('powers', () => {
  it.each(POWER_IDS)('%s hurts enemies, plain and evolved, and from an ambush', (id: PowerId) => {
    for (const evolved of [false, true]) {
      const w = new World(cfg({ powers: [id], gear: [], meta: { maxHp: 1e6 } }));
      w.powers.length = 0;
      w.addPower(id);
      const o = w.powers[0]!;
      if (evolved) { o.level = POWER_MAX; w.evolve(o); }
      const spin = { mx: 1, my: 0, mask: false };
      for (let i = 0; i < 25 / STEP; i++) {
        spin.mx = Math.cos(i / 90); spin.my = Math.sin(i / 90);
        if (w.phase === 'draft') w.choose(0);
        else if (w.phase === 'chest') w.closeChest();
        else if (w.phase === 'favour') w.chooseFavour(0);
        w.step({ ...spin, mask: i === 600 || i === 780 });
        w.events.length = 0;
      }
      expect(o.dealt, `${id} evolved=${evolved}`).toBeGreaterThan(100);
    }
  });
  it('describes every upgrade, and no upgrade is empty', () => {
    for (const id of POWER_IDS) {
      expect(POWERS[id].levels).toHaveLength(POWER_MAX - 1);
      for (let l = 2; l <= POWER_MAX; l++) expect(levelText(POWERS[id], l).length, `${id} ${l}`).toBeGreaterThan(5);
      const q = paramsAt(POWERS[id], POWER_MAX, true);
      expect(q.cd).toBeGreaterThan(0.05);
      expect(q.dmg).toBeGreaterThan(paramsAt(POWERS[id], 1, false).dmg);
    }
  });
});

describe('choices', () => {
  it('always offers at least two cards, with no repeats, and pays out instead once everything is maxed', () => {
    let paid = false;
    const w = new World(cfg({ meta: { maxHp: 1e9, luck: 3 } }));
    for (let n = 0; n < 140; n++) {
      w.gainXp(w.hero.xpNext + 1);
      for (let i = 0; i < 400 && w.phase !== 'draft'; i++) { if (w.phase === 'chest') w.closeChest(); if (w.phase === 'favour') w.chooseFavour(0); w.step(idle); w.events.length = 0; }
      if (w.phase !== 'draft') { paid = true; break; }
      expect(w.draft.length).toBeGreaterThanOrEqual(2);
      const ids = w.draft.filter((c) => 'id' in c).map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
      w.choose(0);
    }
    expect(paid).toBe(true);
    expect(w.gear.every((g) => g.level === GEAR[g.id].max) && w.powers.every((p) => p.level === POWER_MAX)).toBe(true);
    expect(w.powers.length).toBeLessThanOrEqual(w.maxPowers);
    for (const g of w.gear) expect(g.level).toBeLessThanOrEqual(GEAR[g.id].max);
  });
  it('banishes a card for good', () => {
    const w = new World(cfg({ meta: { banishes: 5 } }));
    w.gainXp(w.hero.xpNext + 1);
    w.step(idle);
    const c = w.draft[0]!;
    expect('id' in c).toBe(true);
    if (!('id' in c)) return;
    expect(w.banish(0)).toBe(true);
    for (let k = 0; k < 40; k++) { w.rerolls = 1; w.reroll(); expect(w.draft.some((d) => 'id' in d && d.id === c.id)).toBe(false); }
  });
  it('banishes further levels of something already owned', () => {
    const w = new World(cfg({ meta: { banishes: 5 } }));
    w.banished.add('riposte');
    const own = w.powers[0]!.id;
    w.banished.add(own);
    for (let k = 0; k < 30; k++) {
      w.gainXp(w.hero.xpNext + 1);
      for (let i = 0; i < 400 && w.phase !== 'draft'; i++) { if (w.phase === 'chest') w.closeChest(); if (w.phase === 'favour') w.chooseFavour(0); w.step(idle); w.events.length = 0; }
      if (w.phase !== 'draft') break;
      expect(w.draft.some((d) => 'id' in d && d.id === own)).toBe(false);
      w.choose(0);
    }
  });
  it('survives every favour at once', () => {
    const w = new World(cfg({ meta: { maxHp: 1e6 } }));
    for (const f of FAVOUR_IDS) w.addFavour(f);
    run(w, 90, { mx: 0.6, my: 0.2, mask: false });
    expect(w.tally.kills).toBeGreaterThan(20);
    expect(Number.isFinite(w.hero.hp)).toBe(true);
  });
});

describe('a crowded street', () => {
  it('lets nobody appear on a tall screen', () => {
    const w = new World(cfg({ meta: { maxHp: 1e9 } }));
    w.sight = { x: 9.8, up: 28.5, down: 18.7 };
    run(w, 5);
    for (let k = 0; k < 200; k++) {
      const i = spawnAtEdge(w, 'bailiff');
      const dx = Math.abs(w.enemies.x[i]! - w.hero.x);
      const dy = w.enemies.y[i]! - w.hero.y;
      // The street itself ends 21 m out, so straight up it the kerb is as far as they can go.
      if (Math.abs(w.enemies.y[i]!) < 19.5) expect(dx > 9.8 || dy < -28 || dy > 18.7).toBe(true);
    }
  });
  it('never loses experience, and always has room for a boss', () => {
    const w = new World(cfg());
    for (let k = 0; k < 3000; k++) w.addPickup('xp1', (k % 60) - 30, Math.floor(k / 60) - 25, 2);
    w.addPickup('chest', 0, 0, 1);
    let sum = 0;
    for (let i = 0; i < w.pickups.n; i++) if (w.pickups.kind[i]! <= 2 && !w.pickups.dead[i]) sum += w.pickups.value[i]!;
    expect(sum).toBe(6000);
    while (w.spawnEnemy('bailiff', 10, 10) >= 0);
    expect(w.spawnEnemy(w.stage.villain, 12, 0)).toBeGreaterThanOrEqual(0);
  });
});

describe('ranks', () => {
  it('do what each line says on top of the ones before', () => {
    for (const [r, k, by] of [[1, 'hp', 1.25], [3, 'dmg', 1.25], [5, 'hp', 1.2], [5, 'bossHp', 1.4 / 1.2], [10, 'hp', 1.35], [10, 'dmg', 1.2]] as const) expect(rankMods(r)[k] / rankMods(r - 1)[k]).toBeCloseTo(by);
  });
});

describe('scenery', () => {
  it('stays inside the district and never blocks the start', () => {
    for (const id of STAGE_IDS) {
      const s = STAGES[id];
      const out: PropPlacement[] = [];
      for (let y = -6; y <= 6; y++) for (let x = -12; x <= 12; x++) propsInCell(s, 9, x, y, out);
      expect(out.length).toBeGreaterThan(10);
      for (const p of out) {
        const r = Math.max(PROPS[p.prop].w, PROPS[p.prop].d) / 2;
        if (s.halfW !== null) expect(Math.abs(p.x) + r).toBeLessThanOrEqual(s.halfW);
        if (s.halfH !== null) expect(Math.abs(p.y) + r).toBeLessThanOrEqual(s.halfH);
        expect(Math.hypot(p.x, p.y)).toBeGreaterThan(CELL / 3);
      }
    }
  });
  it('knows every enemy in every wave', () => {
    for (const id of STAGE_IDS) for (const r of STAGES[id].waves) for (const [e] of r.mix) expect(ENEMY_IDS).toContain(e);
  });
});
