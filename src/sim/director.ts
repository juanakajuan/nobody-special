import type { WaveRow } from './data/stages';
import { STAGES } from './data/stages';
import { startBoss } from './bosses';
import { MAX_ENEMIES } from './pools';
import { STAGE_IDS, type EnemyId } from './types';
import { NIGHT, SPAWN_RX, SPAWN_RY, type World } from './world';

const ACT_ENDS = [300, 600] as const;

/** Decides what arrives and when. */
export function updateDirector(w: World, dt: number): void {
  const d = w.director;
  const m = w.clock / 60;
  const row = rowAt(w.stage.waves, m);
  const bossUp = w.bosses.length > 0;
  const late = w.endless ? 1 + (w.time - NIGHT) / 240 : 1;
  const alive = w.enemies.n;
  const cap = Math.min(MAX_ENEMIES - 40, 330 + (w.endless ? 80 : 0));

  // They were already on their way: the first fight starts within seconds.
  if (!d.opened) {
    d.opened = true;
    const n = Math.round(9 * w.rank.spawn);
    const from = w.rng.angle();
    for (let k = 0; k < n; k++) {
      const a = from + (k / n) * Math.PI * 2;
      const c = w.clamp(w.hero.x + Math.cos(a) * w.rng.range(8.5, 14), w.hero.y + Math.sin(a) * w.rng.range(7, 11), 0.8);
      w.spawnEnemy(row.mix[0]![0], c.x, c.y);
    }
  }

  if (alive < cap) {
    const under = alive < row.floor * w.rank.spawn;
    const rate = row.rate * w.rank.spawn * late * (bossUp ? 0.45 : 1) * (under ? 2.4 : 1) * (w.hero.identity === 'cover' ? 0.6 : 1);
    d.acc += dt * rate;
    while (d.acc >= 1) {
      d.acc--;
      spawnAtEdge(w, pickFrom(w, row));
    }
  }

  // A rush from one side, or a closing ring.
  if (w.time >= d.nextSwarm && !bossUp) {
    d.nextSwarm = w.time + w.rng.range(55, 80);
    const common = row.mix[0]![0];
    const n = Math.round((14 + m * 3.2) * w.rank.spawn);
    if (w.rng.chance(0.4) && m > 2.5) {
      w.emit({ t: 'wave', kind: 'ring', act: w.act });
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const x = w.hero.x + Math.cos(a) * 13;
        const y = w.hero.y + Math.sin(a) * 10.5;
        const c = w.clamp(x, y, 0.5);
        if (Math.hypot(c.x - x, c.y - y) < 3) w.spawnEnemy(common, c.x, c.y);
      }
    } else {
      w.emit({ t: 'wave', kind: 'swarm', act: w.act });
      d.swarmLeft = n;
      d.swarmAngle = w.stage.halfW === null ? (w.rng.chance(0.5) ? 0 : Math.PI) : w.stage.halfH === null ? (w.rng.chance(0.5) ? 1 : -1) * Math.PI / 2 : w.rng.angle();
      d.swarmType = common;
    }
  }
  if (d.swarmLeft > 0 && w.rng.chance(dt * 22)) {
    d.swarmLeft--;
    spawnAtEdge(w, d.swarmType, d.swarmAngle + w.rng.range(-0.3, 0.3));
  }

  if (w.time >= d.nextEnforcer && !bossUp) {
    d.nextEnforcer = w.time + w.rng.range(62, 85) / w.rank.elites;
    w.emit({ t: 'wave', kind: 'elite', act: w.act });
    if (w.rng.chance(0.5)) spawnAtEdge(w, 'enforcer');
    else {
      const i = spawnAtEdge(w, row.mix[Math.min(row.mix.length - 1, 1)]![0]);
      if (i >= 0) promote(w, i);
    }
    if (w.rank.elites > 1) spawnAtEdge(w, 'spotter');
    if (w.rng.chance(0.4)) spawnAtEdge(w, 'thief');
  }

  // Lieutenants at midnight-ish and three, the villain at dawn.
  const next = ACT_ENDS[d.bossesSent];
  if (next !== undefined && w.clock >= next) {
    const id = d.bossesSent === 0 ? w.stage.lieutenant : guest(w);
    d.bossesSent++;
    w.act = d.bossesSent;
    w.emit({ t: 'wave', kind: 'act', act: w.act });
    startBoss(w, id);
  }
  if (!d.finaleSent && w.clock >= NIGHT) {
    d.finaleSent = true;
    startBoss(w, w.stage.villain);
  }
  // Overtime for everyone: somebody new every minute and a half, and every third one is a villain.
  if (w.endless && w.time >= d.nextBoss && !bossUp) {
    d.nextBoss = w.time + 90;
    d.extraBosses++;
    startBoss(w, d.extraBosses % 3 === 0 ? STAGES[w.rng.pick(STAGE_IDS)].villain : guest(w));
  }
}

export function rowAt(rows: readonly WaveRow[], m: number): WaveRow {
  let r = rows[0]!;
  for (const x of rows) if (x.from <= m) r = x;
  return r;
}
function pickFrom(w: World, row: WaveRow): EnemyId {
  const rare = w.rank.elites > 1;
  return w.rng.weighted(row.mix, ([id, k]) => (rare && id === 'spotter' ? k * 2 : k))[0];
}
function guest(w: World): EnemyId {
  const others = STAGE_IDS.filter((s) => s !== w.stage.id);
  return STAGES[w.rng.pick(others)].lieutenant;
}
function promote(w: World, i: number): void {
  const e = w.enemies;
  e.elite[i] = 1;
  e.scale[i] = 1.55;
  e.radius[i]! *= 1.45;
  e.hp[i]! *= 9; e.maxHp[i]! *= 9;
  e.dmg[i]! *= 1.4;
}

/** Pushes a point, relative to the hero, straight out until the player's screen no longer shows it. */
export function outOfSight(w: World, x: number, y: number): { x: number; y: number } {
  const s = w.sight;
  const k = Math.min((s.x + 1) / Math.max(0.01, Math.abs(x)), ((y < 0 ? s.up : s.down) + 1) / Math.max(0.01, Math.abs(y)));
  return s.x > 0 && k > 1 ? { x: x * k, y: y * k } : { x, y };
}

/** Just outside the camera, on ground that exists. */
export function spawnAtEdge(w: World, id: EnemyId, towards?: number): number {
  const h = w.hero;
  for (let k = 0; k < 8; k++) {
    // Lean towards where the hero is heading, so running in a straight line is not a free pass.
    const moving = Math.hypot(h.vx, h.vy) > 1 && w.rng.chance(0.3);
    const a = towards ?? (moving ? Math.atan2(h.vy, h.vx) + w.rng.range(-0.9, 0.9) : w.rng.angle());
    const p = outOfSight(w, Math.cos(a) * SPAWN_RX * w.rng.range(1, 1.12), Math.sin(a) * SPAWN_RY * w.rng.range(1, 1.12));
    const c = w.clamp(h.x + p.x, h.y + p.y, 0.8);
    const dx = (c.x - h.x) / SPAWN_RX;
    const dy = (c.y - h.y) / SPAWN_RY;
    if (dx * dx + dy * dy > 0.72) return w.spawnEnemy(id, c.x, c.y);
    if (towards !== undefined) towards += w.rng.range(-0.8, 0.8);
  }
  // Boxed in on every side we tried: use the long axis, which always has room.
  const side = w.rng.chance(0.5) ? 1 : -1;
  const c = w.stage.halfW === null || w.stage.halfW > 25 ? w.clamp(h.x + side * SPAWN_RX, h.y + w.rng.range(-8, 8), 0.8) : w.clamp(h.x + w.rng.range(-10, 10), h.y + side * SPAWN_RY, 0.8);
  return w.spawnEnemy(id, c.x, c.y);
}
