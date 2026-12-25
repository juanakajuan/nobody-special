import { ENEMIES } from './data/enemies';
import { EState } from './pools';
import { ENEMY_IDS, type EnemyId, type ShotKind } from './types';
import { hitHero } from './enemies';
import { dist2, hpCurve, PUDDLE_LIFE, SPAWN_RX, type World } from './world';

/** One attack. Bosses are lists of these with different numbers, so each fight reads differently. */
type Move =
  | { m: 'dash'; name: string; times: number; windup: number; speed: number; reach: number }
  | { m: 'slam'; name: string; times: number; r: number; air: number; shots?: ShotKind }
  | { m: 'fan'; name: string; shot: ShotKind; count: number; spread: number; volleys: number; speed: number }
  | { m: 'ring'; name: string; shot: ShotKind; count: number; volleys: number; speed: number; gap: number }
  | { m: 'spiral'; name: string; shot: ShotKind; time: number; arms: number; speed: number; turn: number }
  | { m: 'summon'; name: string; what: EnemyId; count: number }
  | { m: 'rain'; name: string; r: number; count: number; every: number; delay: number; leaves?: 'h_fire' | 'h_glue' }
  | { m: 'lanes'; name: string; count: number; gap: number; width: number; delay: number; vertical?: boolean; waves: number }
  | { m: 'cross'; name: string; arms: number; len: number; width: number; delay: number; waves: number; turn: number }
  | { m: 'sweep'; name: string; r: number; arc: number; delay: number; times: number }
  | { m: 'shockring'; name: string; waves: number; band: number; step: number; delay: number };

interface BossDef {
  /** Seconds between moves, per phase. */
  readonly rest: readonly [number, number, number];
  /** Moves for each third of its health. */
  readonly phases: readonly [readonly Move[], readonly Move[], readonly Move[]];
}

const BOSSES: Partial<Record<EnemyId, BossDef>> = {
  superintendent: {
    rest: [2.2, 1.7, 1.3],
    phases: [
      [{ m: 'sweep', name: 'Plunger', r: 4.8, arc: 0.95, delay: 0.75, times: 1 }, { m: 'fan', name: 'Loose keys', shot: 'e_key', count: 5, spread: 0.6, volleys: 2, speed: 6.5 }, { m: 'summon', name: 'Work order', what: 'mover', count: 5 }],
      [{ m: 'sweep', name: 'Plunger', r: 5.2, arc: 1.05, delay: 0.65, times: 2 }, { m: 'rain', name: 'Leaky ceiling', r: 1.7, count: 9, every: 0.18, delay: 0.95, leaves: 'h_glue' }, { m: 'fan', name: 'Loose keys', shot: 'e_key', count: 7, spread: 0.8, volleys: 2, speed: 7 }],
      [{ m: 'slam', name: 'Drop in', times: 2, r: 3, air: 0.85 }, { m: 'rain', name: 'Leaky ceiling', r: 1.8, count: 13, every: 0.14, delay: 0.9, leaves: 'h_glue' }, { m: 'sweep', name: 'Plunger', r: 5.4, arc: 1.1, delay: 0.6, times: 3 }],
    ],
  },
  landlord: {
    rest: [2.0, 1.5, 1.1],
    phases: [
      [{ m: 'slam', name: 'Foundations', times: 2, r: 3.6, air: 0.95, shots: 'e_brick' }, { m: 'fan', name: 'Master keys', shot: 'e_key', count: 9, spread: 0.9, volleys: 3, speed: 6.6 }, { m: 'summon', name: 'Eviction', what: 'bailiff', count: 14 }],
      [{ m: 'lanes', name: 'Rent is due', count: 5, gap: 4.4, width: 1.05, delay: 1.05, waves: 2 }, { m: 'slam', name: 'Foundations', times: 3, r: 3.6, air: 0.85, shots: 'e_brick' }, { m: 'dash', name: 'Final notice', times: 2, windup: 0.75, speed: 19, reach: 15 }, { m: 'summon', name: 'Clear the flat', what: 'sofa', count: 5 }],
      [{ m: 'shockring', name: 'Demolition', waves: 4, band: 2.2, step: 2.6, delay: 0.8 }, { m: 'lanes', name: 'Rent is due', count: 6, gap: 3.7, width: 1.05, delay: 0.95, waves: 3 }, { m: 'rain', name: 'Falling plaster', r: 1.9, count: 18, every: 0.12, delay: 0.9 }, { m: 'dash', name: 'Final notice', times: 3, windup: 0.6, speed: 21, reach: 16 }],
    ],
  },
  roadrage: {
    rest: [1.7, 1.3, 1.0],
    phases: [
      [{ m: 'dash', name: 'Overtake', times: 2, windup: 0.8, speed: 20, reach: 17 }, { m: 'ring', name: 'Horn', shot: 'e_tyre', count: 12, volleys: 1, speed: 5.6, gap: 0.5 }],
      [{ m: 'dash', name: 'Overtake', times: 3, windup: 0.65, speed: 22, reach: 18 }, { m: 'summon', name: 'Pile-up', what: 'tailgater', count: 5 }, { m: 'rain', name: 'Oil spill', r: 2, count: 7, every: 0.2, delay: 0.9, leaves: 'h_glue' }],
      [{ m: 'dash', name: 'Overtake', times: 5, windup: 0.5, speed: 24, reach: 18 }, { m: 'ring', name: 'Horn', shot: 'e_tyre', count: 16, volleys: 3, speed: 6.2, gap: 0.45 }],
    ],
  },
  gridlock: {
    rest: [2.0, 1.5, 1.1],
    phases: [
      [{ m: 'lanes', name: 'Rush hour', count: 4, gap: 5, width: 1.35, delay: 1.15, waves: 2 }, { m: 'fan', name: 'Red light', shot: 'e_light', count: 9, spread: 1.0, volleys: 2, speed: 5.6 }, { m: 'summon', name: 'Cone zone', what: 'cone', count: 14 }],
      [{ m: 'cross', name: 'Four-way', arms: 4, len: 17, width: 1.1, delay: 1.0, waves: 3, turn: 0.4 }, { m: 'lanes', name: 'Rush hour', count: 5, gap: 4.2, width: 1.3, delay: 1.0, waves: 2, vertical: true }, { m: 'slam', name: 'Multi-storey', times: 2, r: 4, air: 1.0, shots: 'e_tyre' }],
      [{ m: 'cross', name: 'Roundabout', arms: 5, len: 18, width: 1.05, delay: 0.85, waves: 5, turn: 0.25 }, { m: 'spiral', name: 'Signal failure', shot: 'e_light', time: 3.2, arms: 3, speed: 5.4, turn: 2.0 }, { m: 'lanes', name: 'Rush hour', count: 6, gap: 3.8, width: 1.25, delay: 0.95, waves: 3 }, { m: 'summon', name: 'Tailback', what: 'tailgater', count: 7 }],
    ],
  },
  hr: {
    rest: [1.8, 1.4, 1.1],
    phases: [
      [{ m: 'fan', name: 'Paperwork', shot: 'e_paper', count: 7, spread: 0.7, volleys: 3, speed: 7 }, { m: 'cross', name: 'Restructure', arms: 4, len: 11, width: 0.9, delay: 0.9, waves: 2, turn: 0.78 }],
      [{ m: 'summon', name: 'New starters', what: 'intern', count: 11 }, { m: 'spiral', name: 'Policy update', shot: 'e_paper', time: 2.4, arms: 2, speed: 5.8, turn: 2.6 }, { m: 'cross', name: 'Restructure', arms: 6, len: 12, width: 0.8, delay: 0.85, waves: 2, turn: 0.52 }],
      [{ m: 'dash', name: 'Exit interview', times: 3, windup: 0.6, speed: 19, reach: 14 }, { m: 'spiral', name: 'Policy update', shot: 'e_paper', time: 3, arms: 3, speed: 6, turn: 2.2 }, { m: 'fan', name: 'Paperwork', shot: 'e_paper', count: 9, spread: 0.9, volleys: 4, speed: 7.4 }],
    ],
  },
  auditor: {
    rest: [1.9, 1.4, 1.05],
    phases: [
      [{ m: 'lanes', name: 'Columns', count: 5, gap: 4, width: 0.95, delay: 1.0, waves: 2, vertical: true }, { m: 'fan', name: 'Receipts', shot: 'e_paper', count: 11, spread: 1.1, volleys: 3, speed: 6.6 }, { m: 'summon', name: 'Night shift', what: 'suit', count: 7 }],
      [{ m: 'shockring', name: 'Red ink', waves: 4, band: 2.0, step: 2.5, delay: 0.85 }, { m: 'lanes', name: 'Rows', count: 5, gap: 3.6, width: 0.95, delay: 0.9, waves: 3 }, { m: 'spiral', name: 'Line items', shot: 'e_staple', time: 2.8, arms: 3, speed: 6, turn: 1.7 }],
      [{ m: 'cross', name: 'Write-off', arms: 6, len: 16, width: 0.9, delay: 0.8, waves: 4, turn: 0.26 }, { m: 'rain', name: 'Discrepancies', r: 1.7, count: 22, every: 0.1, delay: 0.85 }, { m: 'spiral', name: 'Line items', shot: 'e_staple', time: 3.4, arms: 4, speed: 6.2, turn: 1.5 }, { m: 'dash', name: 'Clawback', times: 3, windup: 0.6, speed: 20, reach: 15 }],
    ],
  },
  carousel: {
    rest: [1.7, 1.3, 1.0],
    phases: [
      [{ m: 'spiral', name: 'Round and round', shot: 'e_ball', time: 2.8, arms: 2, speed: 5, turn: 2.2 }, { m: 'dash', name: 'Off the rails', times: 1, windup: 0.9, speed: 17, reach: 14 }],
      [{ m: 'spiral', name: 'Round and round', shot: 'e_ball', time: 3.2, arms: 3, speed: 5.2, turn: -2 }, { m: 'shockring', name: 'Grand finale', waves: 3, band: 2, step: 2.6, delay: 0.85 }, { m: 'summon', name: 'Next group', what: 'mascot', count: 8 }],
      [{ m: 'spiral', name: 'Too fast', shot: 'e_ball', time: 3.8, arms: 4, speed: 5.4, turn: 1.8 }, { m: 'dash', name: 'Off the rails', times: 4, windup: 0.6, speed: 20, reach: 15 }],
    ],
  },
  harold: {
    rest: [1.9, 1.4, 1.05],
    phases: [
      [{ m: 'slam', name: 'Big hug', times: 2, r: 3.8, air: 1.0, shots: 'e_prize' }, { m: 'ring', name: 'Prizes for all', shot: 'e_prize', count: 14, volleys: 2, speed: 5.4, gap: 0.6 }, { m: 'summon', name: 'Best friends', what: 'balloon', count: 10 }],
      [{ m: 'rain', name: 'Fireworks', r: 2, count: 16, every: 0.14, delay: 0.95, leaves: 'h_fire' }, { m: 'dash', name: 'Tag', times: 3, windup: 0.7, speed: 20, reach: 15 }, { m: 'spiral', name: 'Sing-along', shot: 'e_ball', time: 3, arms: 3, speed: 5.4, turn: 2.1 }],
      [{ m: 'slam', name: 'Group hug', times: 4, r: 3.8, air: 0.75, shots: 'e_prize' }, { m: 'shockring', name: 'Encore', waves: 5, band: 2, step: 2.4, delay: 0.75 }, { m: 'rain', name: 'Fireworks', r: 2, count: 24, every: 0.1, delay: 0.9, leaves: 'h_fire' }, { m: 'spiral', name: 'Sing-along', shot: 'e_ball', time: 3.6, arms: 4, speed: 5.6, turn: 1.7 }],
    ],
  },
};

export interface BossBrain {
  readonly uid: number;
  readonly id: EnemyId;
  move: Move | null;
  /** Seconds until the next move, or the next beat inside one. */
  t: number;
  beat: number;
  last: string;
  angle: number;
  phase: 0 | 1 | 2;
  /** Follow-up work inside a move. */
  step: 'idle' | 'aim' | 'go' | 'air' | 'loop';
  elapsed: number;
}

export function startBoss(w: World, id: EnemyId): void {
  const def = ENEMIES[id];
  const h = w.hero;
  const side = w.rng.chance(0.5) ? 1 : -1;
  const wide = w.stage.halfW === null || w.stage.halfW > 25;
  const c = wide ? w.clamp(h.x + side * (SPAWN_RX - 6), h.y, 2.5) : w.clamp(h.x, h.y + side * 11, 2.5);
  // Room to fight: the ordinary crowd thins out.
  const e = w.enemies;
  if (def.boss === 'finale') for (let i = 0; i < e.n; i++) if (!e.elite[i] && w.rng.chance(0.75) && !ENEMIES[ENEMY_IDS[e.type[i]!]!].boss) e.dead[i] = 1;
  const guest = def.boss === 'lieutenant' && w.director.bossesSent > 1;
  const m = w.minutes;
  // Boss health is tuned on its own curve, so cancel the ordinary one.
  const want = (def.boss === 'finale' ? 5.2 : guest ? 6 : 1) * (1 + Math.max(0, m - 15.5) * 0.08) * w.rank.bossHp;
  const i = w.spawnEnemy(id, c.x, c.y, { hpMult: want / hpCurve(m) });
  if (i < 0) return;
  e.scale[i] = 1;
  // The later fights are long, so each blow is a little lighter.
  if (def.boss === 'finale' || guest) e.dmg[i]! *= 0.8;
  w.bosses.push({ uid: e.uid[i]!, id, move: null, t: 2.2, beat: 0, last: '', angle: 0, phase: 0, step: 'idle', elapsed: 0 });
  w.breakPropsNear(c.x, c.y, 3, 1e5);
  w.emit({ t: 'bossIn', enemy: id, x: c.x, y: c.y });
}

export function updateBosses(w: World, dt: number): void {
  const e = w.enemies;
  for (const b of w.bosses) {
    let i = -1;
    for (let k = 0; k < e.n; k++) if (e.uid[k] === b.uid) { i = k; break; }
    if (i < 0 || e.dead[i]) continue;
    const def = BOSSES[b.id];
    if (!def) continue;
    const hp = e.hp[i]! / e.maxHp[i]!;
    b.phase = hp > 0.66 ? 0 : hp > 0.33 ? 1 : 2;
    b.t -= dt;
    if (!b.move) {
      if (b.t <= 0) begin(w, b, def, i);
      continue;
    }
    run(w, b, def, i, dt);
  }
}

function begin(w: World, b: BossBrain, def: BossDef, i: number): void {
  const list = def.phases[b.phase].filter((m) => m.name !== b.last && !(m.m === 'summon' && w.enemies.n > 260));
  const move = w.rng.pick(list.length ? list : def.phases[b.phase]);
  b.move = move; b.last = move.name; b.beat = 0; b.elapsed = 0; b.step = 'aim'; b.t = 0.15;
  b.angle = Math.atan2(target(w).y - w.enemies.y[i]!, target(w).x - w.enemies.x[i]!);
  w.emit({ t: 'bossMove', enemy: b.id, move: move.name });
}
/** Bosses lose you in cover too. They keep swinging at where you were. */
const target = (w: World): { x: number; y: number } => (w.hero.identity === 'cover' ? w.lastSeen : w.hero);

function run(w: World, b: BossBrain, def: BossDef, i: number, dt: number): void {
  const e = w.enemies;
  const m = b.move!;
  const x = e.x[i]!;
  const y = e.y[i]!;
  const g = target(w);
  const toHero = Math.atan2(g.y - y, g.x - x);
  const dmg = e.dmg[i]!;
  const end = (): void => { b.move = null; b.step = 'idle'; b.t = def.rest[b.phase] * w.rng.range(0.85, 1.15); e.z[i] = 0; };
  const hold = (): void => { e.x[i] = e.px[i]!; e.y[i] = e.py[i]!; e.stunT[i] = 0; };
  b.elapsed += dt;

  switch (m.m) {
    case 'dash':
      if (b.step === 'aim' && b.t <= 0) {
        b.angle = toHero; b.step = 'go'; b.t = m.windup;
        line(w, x, y, b.angle, m.reach, e.radius[i]! * 0.95, m.windup, 0);
      } else if (b.step === 'go') {
        hold(); e.face[i] = b.angle;
        if (b.t <= 0) { b.step = 'loop'; b.t = m.reach / m.speed; e.state[i] = EState.Act; }
      } else if (b.step === 'loop') {
        e.px[i] = x; e.py[i] = y;
        const c = w.clamp(e.px[i]! + Math.cos(b.angle) * m.speed * dt, e.py[i]! + Math.sin(b.angle) * m.speed * dt, e.radius[i]!);
        e.x[i] = c.x; e.y[i] = c.y; e.face[i] = b.angle;
        w.breakPropsNear(c.x, c.y, e.radius[i]! + 0.6, 1e5);
        const r = e.radius[i]! + 0.35;
        if (dist2(c.x, c.y, w.hero.x, w.hero.y) < r * r) hitHero(w, dmg * 1.15);
        if (b.t <= 0) {
          e.state[i] = EState.Walk;
          if (++b.beat >= m.times) end();
          else { b.step = 'aim'; b.t = 0.28; }
        }
      }
      break;
    case 'slam':
      if (b.step === 'aim' && b.t <= 0) {
        b.step = 'air'; b.t = m.air;
        const c = w.clamp(g.x, g.y, 1);
        e.tx[i] = c.x; e.ty[i] = c.y;
        const z = w.addZone('w_circle', c.x, c.y, m.r, m.air, 0);
        void z;
      } else if (b.step === 'air') {
        const f = Math.min(1, dt / Math.max(dt, b.t + dt));
        e.x[i] = e.px[i]! + (e.tx[i]! - e.px[i]!) * f; e.y[i] = e.py[i]! + (e.ty[i]! - e.py[i]!) * f;
        e.z[i] = Math.sin(Math.min(1, 1 - b.t / m.air) * Math.PI) * 6;
        e.state[i] = EState.Air;
        if (b.t <= 0) {
          e.z[i] = 0; e.state[i] = EState.Walk;
          const lx = e.x[i]!;
          const ly = e.y[i]!;
          w.emit({ t: 'land', x: lx, y: ly, r: m.r, shot: 'e_brick' });
          w.breakPropsNear(lx, ly, m.r, 1e5);
          if (dist2(lx, ly, w.hero.x, w.hero.y) < (m.r + 0.25) ** 2) hitHero(w, dmg * 1.2);
          if (m.shots) for (let k = 0; k < 10; k++) w.enemyShot(m.shots, lx, ly, (k / 10) * Math.PI * 2 + b.beat * 0.3, 6, dmg * 0.55, 0.34);
          if (++b.beat >= m.times) end();
          else { b.step = 'aim'; b.t = 0.45; }
        }
      }
      break;
    case 'fan':
      if (b.t <= 0) {
        for (let k = 0; k < m.count; k++) w.enemyShot(m.shot, x, y, toHero + (k / (m.count - 1) - 0.5) * 2 * m.spread + (b.beat % 2 ? m.spread / m.count : 0), m.speed, dmg * 0.55, 0.32);
        w.emit({ t: 'enemyShot', x, y, shot: m.shot });
        b.t = 0.5;
        if (++b.beat >= m.volleys) end();
      }
      break;
    case 'ring':
      if (b.t <= 0) {
        for (let k = 0; k < m.count; k++) w.enemyShot(m.shot, x, y, ((k + (b.beat % 2) * 0.5) / m.count) * Math.PI * 2, m.speed, dmg * 0.55, 0.34, 5);
        w.emit({ t: 'enemyShot', x, y, shot: m.shot });
        b.t = m.gap;
        if (++b.beat >= m.volleys) end();
      }
      break;
    case 'spiral':
      hold();
      if (b.t <= 0) {
        b.t = 0.13;
        for (let k = 0; k < m.arms; k++) w.enemyShot(m.shot, x, y, b.angle + (k / m.arms) * Math.PI * 2 + b.elapsed * m.turn, m.speed, dmg * 0.5, 0.32, 5);
        if (b.beat++ % 4 === 0) w.emit({ t: 'enemyShot', x, y, shot: m.shot });
        if (b.elapsed > m.time) end();
      }
      break;
    case 'summon':
      if (b.t <= 0) {
        for (let k = 0; k < m.count; k++) {
          const a = (k / m.count) * Math.PI * 2;
          w.spawnEnemy(m.what, x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.2);
        }
        end();
      }
      break;
    case 'rain':
      if (b.t <= 0) {
        b.t = m.every;
        const near = b.beat % 3 === 0 ? 0.8 : 6;
        const c = w.clamp(g.x + w.hero.vx * 0.35 + w.rng.range(-near, near), g.y + w.hero.vy * 0.35 + w.rng.range(-near, near) * 0.8, 1);
        w.addZone('w_circle', c.x, c.y, m.r, m.delay, dmg * 0.8);
        if (m.leaves) {
          const z = w.addZone(m.leaves, c.x, c.y, m.r * 0.85, m.delay + PUDDLE_LIFE, dmg * 0.4);
          if (z >= 0) w.zones.tick[z] = m.delay + 0.3;
        }
        if (++b.beat >= m.count) end();
      }
      break;
    case 'lanes':
      if (b.t <= 0) {
        const off = b.beat % 2 ? m.gap / 2 : 0;
        for (let k = 0; k < m.count; k++) {
          const o = (k - (m.count - 1) / 2) * m.gap + off;
          if (m.vertical) line(w, g.x + o, g.y - 16, Math.PI / 2, 32, m.width, m.delay, dmg);
          else line(w, g.x - 22, g.y + o, 0, 44, m.width, m.delay, dmg);
        }
        b.t = m.delay + 0.15;
        if (++b.beat >= m.waves) end();
      }
      break;
    case 'cross':
      hold();
      if (b.t <= 0) {
        for (let k = 0; k < m.arms; k++) line(w, x, y, b.angle + b.beat * m.turn + (k / m.arms) * Math.PI * 2, m.len, m.width, m.delay, dmg);
        b.t = m.delay * 0.7;
        if (++b.beat >= m.waves) end();
      }
      break;
    case 'sweep':
      if (b.t <= 0) {
        if (b.step === 'aim') {
          const z = w.addZone('w_cone', x, y, m.r, m.delay, dmg * 1.1);
          if (z >= 0) { w.zones.angle[z] = toHero; w.zones.len[z] = m.arc; }
          b.angle = toHero; b.step = 'go'; b.t = m.delay;
        } else {
          w.emit({ t: 'cone', x, y, angle: b.angle, r: m.r, arc: m.arc, style: 'punch' });
          b.step = 'aim'; b.t = 0.2;
          if (++b.beat >= m.times) end();
        }
      } else if (b.step === 'go') { hold(); e.face[i] = b.angle; }
      break;
    case 'shockring':
      hold();
      if (b.t <= 0) {
        const inner = 1.4 + b.beat * m.step;
        const z = w.addZone('w_ring', x, y, inner + m.band, m.delay, dmg);
        if (z >= 0) w.zones.len[z] = inner;
        b.t = m.delay * 0.62;
        if (++b.beat >= m.waves) end();
      }
      break;
  }
}

function line(w: World, x: number, y: number, angle: number, len: number, width: number, delay: number, dmg: number): void {
  const z = w.addZone('w_line', x, y, width, delay, dmg);
  if (z >= 0) { w.zones.angle[z] = angle; w.zones.len[z] = len; }
}
