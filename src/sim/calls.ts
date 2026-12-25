import { CALLS } from './data/calls';
import { CALL_IDS, type CallId } from './types';
import { dist2, type Ally, type World } from './world';

export interface CallState {
  readonly id: CallId;
  x: number;
  y: number;
  /** Seconds left. */
  left: number;
  /** 0 to 1. */
  progress: number;
  readonly zone: number;
  readonly allies: readonly number[];
  /** Set while you are doing the right thing in the right place. */
  active: boolean;
}

export function updateCalls(w: World, dt: number): void {
  const c = w.call;
  if (!c) {
    if (w.time >= w.nextCall && w.bosses.length === 0 && (w.clock < 850 || w.endless)) start(w);
    return;
  }
  const h = w.hero;
  const zi = zoneIndex(w, c.zone);
  if (zi >= 0) { w.zones.t[zi] = 0; w.zones.progress[zi] = c.progress; }
  c.left -= dt;
  const d2 = dist2(h.x, h.y, c.x, c.y);
  const cover = h.identity === 'cover';
  c.active = false;
  switch (c.id) {
    case 'bomb':
      if (d2 < 3 * 3) { c.progress += dt / 6; c.active = true; }
      break;
    case 'generator':
      // Fighting nearby charges it; so does just standing there, slowly.
      if (d2 < 5.5 * 5.5) { c.progress += dt / 15; c.active = true; }
      break;
    case 'errand':
      if (d2 < 2.2 * 2.2 && cover) { c.progress = 1; c.active = true; }
      break;
    case 'cattree':
      if (d2 < 2.8 * 2.8 && cover) { c.progress += dt / 3.2; c.active = true; }
      break;
    case 'rescue': {
      let safe = 0;
      const folk = w.allies.filter((a) => c.allies.includes(a.uid));
      for (const a of folk) {
        if (a.safe) {
          safe++;
          a.x += a.vx * dt; a.y += a.vy * dt; a.walked += 5 * dt;
          a.face = Math.atan2(a.vy, a.vx);
          continue;
        }
        if (dist2(a.x, a.y, h.x, h.y) < 2.6 * 2.6) {
          a.hp += dt / 1.7;
          c.active = true;
          if (a.hp >= 1) {
            a.safe = true;
            const out = Math.atan2(a.y - h.y, a.x - h.x) + w.rng.range(-0.6, 0.6);
            a.vx = Math.cos(out) * 5.5; a.vy = Math.sin(out) * 5.5;
            w.heal(4);
          }
        }
      }
      c.progress = folk.length ? safe / folk.length : 1;
      break;
    }
    case 'getaway': {
      const van = w.allies.find((a) => c.allies.includes(a.uid));
      if (!van) { c.progress = 1; break; }
      driveVan(w, van, dt);
      c.x = van.x; c.y = van.y;
      c.progress = 1 - van.hp / van.maxHp;
      c.active = dist2(h.x, h.y, van.x, van.y) < 8 * 8;
      break;
    }
  }
  if (c.progress >= 1) finish(w, c, true);
  else if (c.left <= 0) finish(w, c, false);
}

/** The van circles wide of you. Being close to it, masked, does the damage. */
function driveVan(w: World, v: Ally, dt: number): void {
  const h = w.hero;
  const a = Math.atan2(v.y - h.y, v.x - h.x);
  const want = a + 0.9;
  let tx = h.x + Math.cos(want) * 8.5;
  let ty = h.y + Math.sin(want) * 6.5;
  const c = w.clamp(tx, ty, 2);
  tx = c.x; ty = c.y;
  const d = Math.hypot(tx - v.x, ty - v.y) || 1;
  const sp = 5.4;
  v.vx += (((tx - v.x) / d) * sp - v.vx) * dt * 3;
  v.vy += (((ty - v.y) / d) * sp - v.vy) * dt * 3;
  v.x += v.vx * dt; v.y += v.vy * dt;
  v.face = Math.atan2(v.vy, v.vx);
  v.walked += Math.hypot(v.vx, v.vy) * dt;
  v.timer -= dt;
  if (h.identity === 'masked' && v.timer <= 0) {
    // Every power that is landing hits nearby counts. Approximated from distance so aim never feels unfair.
    const gap = Math.hypot(v.x - h.x, v.y - h.y);
    if (gap < 9) {
      v.timer = 0.3;
      const dmg = (6 + w.hero.level * 1.1) * w.might() * (gap < 5 ? 1.7 : 1);
      v.hp -= dmg;
      w.emit({ t: 'hit', x: v.x, y: v.y, dmg, crit: false, enemy: 'tailgater', source: 'call' });
    }
  }
}

function start(w: World): void {
  const id = w.rng.pick(CALL_IDS);
  const rate = w.has('neighbourhood') ? 0.6 : 1;
  w.nextCall = w.time + w.rng.range(95, 125) * rate;
  const h = w.hero;
  let x = h.x;
  let y = h.y;
  for (let k = 0; k < 14; k++) {
    const a = w.rng.angle();
    const r = w.rng.range(15, 21);
    const c = w.clamp(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, 3.5);
    x = c.x; y = c.y;
    if (dist2(x, y, h.x, h.y) > 120) break;
  }
  const free = w.collide(x, y, 1.6);
  x = free.x; y = free.y;
  const def = CALLS[id];
  const allies: number[] = [];
  let zone = -1;
  const put = (kind: 'o_bomb' | 'o_generator' | 'o_errand' | 'o_tree' | 'o_booth', r: number): void => {
    const z = w.addZone(kind, x, y, r, 1e9);
    if (z >= 0) zone = w.zones.uid[z]!;
  };
  if (id === 'bomb') put('o_bomb', 3);
  if (id === 'generator') put('o_generator', 5.5);
  if (id === 'errand') put('o_errand', 2.2);
  if (id === 'cattree') { put('o_tree', 2.8); allies.push(w.addAlly('treecat', x, y, Infinity, 0, 0, 0).uid); }
  if (id === 'rescue') {
    for (let k = 0; k < 4; k++) {
      const c = w.clamp(x + Math.cos(k * 1.6) * 2, y + Math.sin(k * 1.6) * 1.6, 1);
      const a = w.addAlly('civilian', c.x, c.y, Infinity, 0, 0, 0);
      a.hp = 0;
      allies.push(a.uid);
    }
    for (let k = 0; k < 6; k++) w.spawnEnemy(w.stage.waves[0]!.mix[0]![0], x + Math.cos(k) * 4, y + Math.sin(k) * 3.4);
  }
  if (id === 'getaway') {
    const hp = (170 + w.minutes * 95) * (0.6 + w.minutes * 0.05);
    allies.push(w.addAlly('van', x, y, Infinity, 0, 0, 0, hp).uid);
  }
  w.call = { id, x, y, left: def.time, progress: 0, zone, allies, active: false };
  w.emit({ t: 'call', phase: 'start', call: id, x, y });
}

function finish(w: World, c: CallState, won: boolean): void {
  const zi = zoneIndex(w, c.zone);
  if (zi >= 0) w.zones.dead[zi] = 1;
  for (let i = w.allies.length - 1; i >= 0; i--) if (c.allies.includes(w.allies[i]!.uid)) w.allies.splice(i, 1);
  w.call = null;
  w.emit({ t: 'call', phase: won ? 'won' : 'lost', call: c.id, x: c.x, y: c.y });
  if (!won) {
    w.tally.callsLost++;
    if (c.id === 'bomb') {
      w.emit({ t: 'blast', x: c.x, y: c.y, r: 9 });
      if (dist2(w.hero.x, w.hero.y, c.x, c.y) < 81) w.hurtHero(30);
    }
    return;
  }
  w.tally.callsWon++;
  const pay = w.has('neighbourhood') ? 2 : 1;
  const at = c.id === 'getaway' ? c : { x: (c.x + w.hero.x) / 2, y: (c.y + w.hero.y) / 2 };
  for (let k = 0; k < 5 * pay; k++) w.addPickup('coin', at.x + w.rng.range(-1.5, 1.5), at.y + w.rng.range(-1.5, 1.5), 3);
  if (c.id === 'rescue' || c.id === 'errand' || c.id === 'cattree') w.pendingFavours++;
  else {
    w.addPickup('chest', at.x, at.y, 1);
    w.heal(25);
    if (c.id === 'getaway') w.addPickup('cash', at.x + 1, at.y, 30 * pay);
  }
}

function zoneIndex(w: World, uid: number): number {
  if (uid < 0) return -1;
  for (let i = 0; i < w.zones.n; i++) if (w.zones.uid[i] === uid) return i;
  return -1;
}
