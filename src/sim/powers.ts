import { HIT_MEMORY, ShotMode } from './pools';
import { hitHero } from './enemies';
import { POWER_IDS, SHOT_KINDS, ZONE_KINDS, type PowerId, type ShotKind } from './types';
import { dist2, type OwnedPower, type World } from './world';

const SEED = SHOT_KINDS.indexOf('seed');
const PLANET = SHOT_KINDS.indexOf('planet');
const TAU = Math.PI * 2;

/** How close an enemy must be before an aimed power fires. 0 means its own area. */
const REACH: Partial<Record<PowerId, number>> = {
  arcflash: 0, quiet: 0, coldsnap: 0, haymaker: 0, claws: 0, heatvision: 0, clothesline: 0, heartbeat: 0,
  slipstream: 9, stopsign: 10, creepers: 9, cartoss: 10, fallingstar: 10, discs: 11, junkyard: 9, extra: 7, umbrella: 12,
};

export function updatePowers(w: World, dt: number): void {
  const masked = w.hero.identity === 'masked';
  const haste = w.hasteNow();
  for (const p of w.powers) {
    p.a += dt;
    if (!masked) continue;
    if (p.id === 'orbit' && p.evolved) { keepOrbit(w, p); continue; }
    if (p.id === 'substitute' && p.evolved) { keepFaculty(w, p); continue; }
    if (p.id === 'sidekick') { updateDrones(w, p, dt, haste); continue; }
    if (p.id === 'longshadow' && Math.hypot(w.hero.vx, w.hero.vy) < 0.8) { p.timer = Math.min(p.timer, 0.1); if (w.rng.chance(1 - dt * 1.2)) continue; }
    p.timer -= dt * haste;
    if (p.timer <= 0) {
      // Aimed powers wait for something to aim at instead of wasting the shot.
      const reach = REACH[p.id];
      if (reach !== undefined && w.countNear(w.hero.x, w.hero.y, reach === 0 ? p.params.area * w.stats.area + 0.5 : reach) === 0) { p.timer = 0.08; continue; }
      p.timer += Math.max(0.1, p.params.cd);
      if (p.timer < 0) p.timer = 0;
      castPower(w, p, false);
    }
  }
  if (!masked) {
    // Out of costume, nothing you own gives you away.
    for (let i = 0; i < w.shots.n; i++) if (w.shots.kind[i] === PLANET && w.shots.mode[i] === ShotMode.Orbit) w.shots.dead[i] = 1;
    for (const a of w.allies) if (a.kind === 'drone' || (a.kind === 'substitute' && a.life === Infinity)) a.life = 0;
  }
  while (w.queue.length > 0 && w.queue[0]!.at <= w.time) {
    const q = w.queue.shift()!;
    if (masked) castPower(w, q.power, q.ambush);
  }
}

const aimAt = (w: World, r: number, from: { x: number; y: number } = w.hero): { i: number; angle: number } => {
  const i = w.nearest(from.x, from.y, r);
  return i >= 0 ? { i, angle: Math.atan2(w.enemies.y[i]! - from.y, w.enemies.x[i]! - from.x) } : { i, angle: w.hero.aim };
};

function someoneAhead(w: World, angle: number, r: number): boolean {
  const f = w.query(w.hero.x, w.hero.y, r);
  for (let k = 0; k < f.n; k++) {
    const i = f.at[k]!;
    if (Math.cos(Math.atan2(w.enemies.y[i]! - w.hero.y, w.enemies.x[i]! - w.hero.x) - angle) > 0.86) return true;
  }
  return false;
}

/** A random enemy on screen, preferring ones with company. */
function crowdSpot(w: World, r: number, tries: number, radius: number): { x: number; y: number } {
  const f = w.query(w.hero.x, w.hero.y, r);
  let bx = w.hero.x + Math.cos(w.hero.aim) * 4;
  let by = w.hero.y + Math.sin(w.hero.aim) * 4;
  let best = 0;
  if (f.n === 0) return { x: bx, y: by };
  const picks: number[] = [];
  for (let k = 0; k < tries; k++) picks.push(f.at[w.rng.int(f.n)]!);
  for (const i of picks) {
    const n = w.countNear(w.enemies.x[i]!, w.enemies.y[i]!, radius);
    if (n > best) { best = n; bx = w.enemies.x[i]!; by = w.enemies.y[i]!; }
  }
  return { x: bx, y: by };
}

function shoot(w: World, p: OwnedPower, kind: ShotKind, x: number, y: number, angle: number, o: { speed?: number; radius?: number; dmg?: number; life?: number; pierce?: number; mode?: ShotMode; knock?: number; ambush: boolean; scale?: number; spin?: number }): number {
  const q = p.params;
  const s = w.stats;
  const speed = (o.speed ?? q.speed) * s.shotSpeed;
  const i = w.addShot(kind, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, o.radius ?? q.area * s.area, o.dmg ?? q.dmg, o.life ?? q.dur, p.id);
  if (i < 0) return i;
  const t = w.shots;
  t.pierce[i] = o.pierce ?? q.pierce;
  t.mode[i] = o.mode ?? ShotMode.Straight;
  t.knock[i] = o.knock ?? q.knock;
  t.ambush[i] = o.ambush ? 1 : 0;
  t.evolved[i] = p.evolved ? 1 : 0;
  t.scale[i] = o.scale ?? 1;
  t.spin[i] = o.spin ?? 0;
  return i;
}

/** Fires one use of a power. In an ambush this is called once per banked shot. */
export function castPower(w: World, p: OwnedPower, ambush: boolean): void {
  const h = w.hero;
  const s = w.stats;
  const q = p.params;
  const n = q.count + s.amount;
  const area = q.area * s.area;
  const spread = ambush ? w.rng.range(-0.5, 0.5) : 0;
  p.casts++;
  let angle = h.aim;

  switch (p.id) {
    case 'slipstream': {
      const quick = Math.min(1.8, 0.75 + (Math.hypot(h.vx, h.vy) / 5.5) * 0.4);
      if (!ambush && !someoneAhead(w, angle, 8)) angle = aimAt(w, 10).angle;
      angle += spread;
      for (let k = 0; k < n; k++) {
        const a = p.evolved ? angle + (k / n) * TAU : angle + (k - (n - 1) / 2) * 0.32;
        shoot(w, p, 'afterimage', h.x, h.y, a, { radius: 0.75 * area, dmg: q.dmg * quick, life: q.dur * s.duration, ambush });
      }
      break;
    }
    case 'arcflash': {
      const used = new Set<number>();
      for (let k = 0; k < n; k++) {
        const first = k === 0 && !ambush ? w.nearest(h.x, h.y, area, used) : randomNear(w, h.x, h.y, area, used);
        if (first < 0) break;
        if (k === 0) angle = Math.atan2(w.enemies.y[first]! - h.y, w.enemies.x[first]! - h.x);
        chain(w, p, first, used, ambush);
      }
      if (used.size === 0) return;
      break;
    }
    case 'heartbeat': {
      const beats = q.count;
      for (let k = 0; k < beats; k++) {
        const r = area * (1 + k * 0.25);
        const hits = ring(w, p, r, q.dmg, q.knock, ambush);
        if (p.evolved) w.heal(Math.min(3, hits * 0.1), false);
        w.emit({ t: 'pulse', x: h.x, y: h.y, r, style: 'heart' });
      }
      break;
    }
    case 'stopsign': {
      const base = aimAt(w, 11).angle + spread;
      angle = base;
      for (let k = 0; k < n; k++) {
        const a = p.evolved ? base + (k / Math.max(4, n)) * TAU : base + (k - (n - 1) / 2) * 0.45;
        const i = shoot(w, p, 'stopsign', h.x, h.y, a, { mode: ShotMode.Boomerang, radius: area, life: q.dur * s.duration, scale: area / 0.75, spin: 16, ambush });
        if (i >= 0) w.shots.a[i] = a;
      }
      break;
    }
    case 'creepers':
      for (let k = 0; k < n; k++) {
        const c = crowdSpot(w, 9, 3, area);
        w.addZone('vines', c.x, c.y, area, q.dur * s.duration, q.dmg, 'creepers', p.evolved, ambush);
      }
      break;
    case 'cartoss':
      for (let k = 0; k < n; k++) {
        const c = crowdSpot(w, 10, 5, area);
        lob(w, p, 'car', c.x, c.y, area, q.dmg, 0.75 + k * 0.12, ambush, area / 2.2);
      }
      break;
    case 'fallingstar':
      for (let k = 0; k < n; k++) {
        const c = crowdSpot(w, 10, 1, area);
        const i = lob(w, p, 'star', c.x, c.y, area, q.dmg, 0.5 + k * 0.13, ambush, area / 1.5);
        if (i >= 0) { w.shots.b[i] = 1; w.shots.x[i] = w.shots.px[i] = c.x - 3.5; w.shots.y[i] = w.shots.py[i] = c.y - 1; w.shots.vx[i] = 3.5 / w.shots.life[i]!; w.shots.vy[i] = 1 / w.shots.life[i]!; }
      }
      break;
    case 'quiet': {
      angle = aimAt(w, area + 2).angle + spread;
      const arc = Math.min(TAU, q.dur) / 2;
      cone(w, p, angle, arc, area, q.dmg, q.knock, ambush, p.evolved ? 'finish' : 'none');
      w.emit({ t: 'cone', x: h.x, y: h.y, angle, r: area, arc, style: 'sound' });
      break;
    }
    case 'coldsnap': {
      angle = aimAt(w, area + 2).angle + spread;
      const arc = Math.min(Math.PI, 0.55 * (1 + (q.dur - 1) * 0.35));
      cone(w, p, angle, arc, area, q.dmg, 0.5, ambush, 'frost');
      w.emit({ t: 'cone', x: h.x, y: h.y, angle, r: area, arc, style: 'ice' });
      break;
    }
    case 'haymaker': {
      const big = p.evolved && p.casts % 3 === 0;
      const r = area * (big ? 1.7 : 1);
      angle = aimAt(w, r + 1.5).angle + spread;
      cone(w, p, angle, 0.75, r, q.dmg * (big ? 2.2 : 1), q.knock * (big ? 1.4 : 1), ambush, 'none');
      w.breakPropsNear(h.x + Math.cos(angle) * r * 0.6, h.y + Math.sin(angle) * r * 0.6, r * 0.5, q.dmg * w.might());
      for (let k = 0; k < Math.max(1, 1 + s.amount); k++) shoot(w, p, 'fist', h.x, h.y, angle + (k - s.amount / 2) * 0.5, { speed: 9, radius: 0.6 * area * 0.4, dmg: q.dmg * 0.35, life: 0.28, pierce: 99, scale: (r / 2.9) * 1.2, ambush });
      w.emit({ t: 'cone', x: h.x, y: h.y, angle, r, arc: 0.75, style: 'punch' });
      break;
    }
    case 'substitute': {
      const have = w.allies.filter((a) => a.kind === 'substitute').length;
      for (let k = 0; k < Math.min(n, 7 - have); k++) {
        const a = w.rng.angle();
        w.addAlly('substitute', h.x + Math.cos(a) * 1.3, h.y + Math.sin(a) * 1.3, p.evolved ? Infinity : q.dur * s.duration, q.dmg, area, q.knock);
      }
      if (ambush) ring(w, p, area * 1.4, q.dmg, q.knock, true);
      break;
    }
    case 'orbit': {
      if (ambush && p.casts % 2 === 0 && w.shots.n < 600) {
        // Banked orbits are flung outwards instead of stacking up.
        for (let k = 0; k < 3; k++) shoot(w, p, 'planet', h.x, h.y, w.rng.angle(), { speed: 10, radius: 0.42 * s.area, life: 0.9, pierce: 6, ambush: true, scale: s.area });
      } else if (!p.evolved) launchOrbit(w, p, n, area, 1, q.dur * s.duration, ambush);
      break;
    }
    case 'claws': swipe(w, p, n, area, ambush, 0); break;
    case 'heatvision': {
      const base = aimAt(w, area).angle + (ambush ? w.rng.angle() : 0);
      angle = base;
      const beams = Math.min(6, n);
      if (w.beams.length < 10) {
        for (let k = 0; k < beams; k++) {
          const dir = w.rng.chance(0.5) ? 1 : -1;
          const life = q.dur * s.duration;
          w.beams.push({ x: h.x, y: h.y, angle: base + (k / beams) * TAU - (dir * q.speed * life) / 2, len: area, width: 0.32 * s.area, t: 0, life, evolved: p.evolved, tick: 0, dmg: q.dmg, spin: dir * q.speed, ambush });
        }
      }
      break;
    }
    case 'discs': {
      const f = w.query(h.x, h.y, 11);
      const list: number[] = [];
      for (let k = 0; k < f.n; k++) list.push(f.at[k]!);
      list.sort((a, b) => dist2(w.enemies.x[a]!, w.enemies.y[a]!, h.x, h.y) - dist2(w.enemies.x[b]!, w.enemies.y[b]!, h.x, h.y));
      for (let k = 0; k < n; k++) {
        const t = list.length ? list[ambush ? w.rng.int(list.length) : k % list.length]! : -1;
        const a = t >= 0 ? Math.atan2(w.enemies.y[t]! - h.y, w.enemies.x[t]! - h.x) + (k >= list.length ? w.rng.range(-0.3, 0.3) : 0) : h.aim + (k - (n - 1) / 2) * 0.25;
        if (k === 0) angle = a;
        shoot(w, p, 'disc', h.x, h.y, a, { mode: p.evolved ? ShotMode.Homing : ShotMode.Straight, life: q.dur * s.duration, spin: 24, ambush });
      }
      break;
    }
    case 'clothesline': {
      angle = p.evolved ? w.rng.angle() : aimAt(w, area).angle + spread;
      const lines = q.count + s.amount;
      for (let k = 0; k < lines; k++) hookLine(w, p, angle + (k / lines) * TAU, area, ambush);
      break;
    }
    case 'forcefield': {
      const r = area * (ambush ? 1.6 : 1);
      ring(w, p, r, q.dmg * (ambush ? 3 : 1), ambush ? 8 : q.knock, ambush);
      if (ambush) w.emit({ t: 'pulse', x: h.x, y: h.y, r, style: 'generic' });
      break;
    }
    case 'sidekick':
      volley(w, p, h, 2, ambush);
      break;
    case 'longshadow': {
      const a = ambush ? w.rng.angle() : 0;
      const d = ambush ? w.rng.range(1, 3.5) : 0;
      for (let k = 0; k < 1 + (p.casts % 2 === 0 ? s.amount : 0); k++) {
        w.addZone('shadow', h.x + Math.cos(a + k * 2) * (d + k * 1.2), h.y + Math.sin(a + k * 2) * (d + k * 1.2), area, q.dur * s.duration, q.dmg, 'longshadow', p.evolved, ambush);
      }
      break;
    }
    case 'junkyard':
      for (let k = 0; k < n; k++) {
        const c = crowdSpot(w, 9, 6, area);
        const z = w.addZone('vortex', c.x, c.y, area, q.dur, q.dmg, 'junkyard', p.evolved, ambush);
        if (z >= 0) w.zones.len[z] = q.pierce;
      }
      break;
    case 'extra': {
      angle = aimAt(w, 8).angle + spread;
      const fan = Math.min(p.evolved ? 2.6 : 1.5, n * 0.16);
      for (let k = 0; k < n; k++) shoot(w, p, 'newspaper', h.x, h.y, angle + (n === 1 ? 0 : (k / (n - 1) - 0.5) * fan), { speed: q.speed * w.rng.range(0.9, 1.1), radius: 0.35 * s.area, life: q.dur * s.duration, spin: 14, ambush });
      break;
    }
    case 'umbrella':
      for (let k = 0; k < n; k++) shoot(w, p, 'umbrella', h.x, h.y, w.rng.angle(), { mode: ShotMode.Bounce, radius: area, life: q.dur * s.duration, spin: 9, scale: area / 0.65, ambush });
      angle = w.rng.angle();
      break;
  }
  w.emit({ t: 'cast', power: p.id, x: h.x, y: h.y, angle, evolved: p.evolved, ambush });
}

function randomNear(w: World, x: number, y: number, r: number, skip: ReadonlySet<number>): number {
  const f = w.query(x, y, r);
  if (f.n === 0) return -1;
  for (let k = 0; k < 6; k++) {
    const i = f.at[w.rng.int(f.n)]!;
    if (!skip.has(w.enemies.uid[i]!)) return i;
  }
  return w.nearest(x, y, r, skip);
}

function chain(w: World, p: OwnedPower, first: number, used: Set<number>, ambush: boolean): void {
  const e = w.enemies;
  const pts = [w.hero.x, w.hero.y];
  let i = first;
  let dmg = p.params.dmg;
  for (let k = 0; k <= p.params.pierce && i >= 0; k++) {
    const x = e.x[i]!;
    const y = e.y[i]!;
    used.add(e.uid[i]!);
    pts.push(x, y);
    w.hurtEnemy(i, dmg, 'arcflash', { angle: Math.atan2(y - pts[pts.length - 3]!, x - pts[pts.length - 4]!), knock: 1, ambush });
    w.stunEnemy(i, 0.12);
    if (p.evolved && k % 3 === 0 && w.zones.n < 80) w.addZone('shockpool', x, y, 1.5 * w.stats.area, p.params.dur * w.stats.duration, p.params.dmg * 0.2, 'arcflash', true, ambush);
    dmg *= 0.92;
    i = w.nearest(x, y, 4.2 * Math.sqrt(w.stats.area), used);
  }
  w.emit({ t: 'chain', points: pts, evolved: p.evolved });
}

function ring(w: World, p: OwnedPower, r: number, dmg: number, knock: number, ambush: boolean): number {
  const h = w.hero;
  const f = w.query(h.x, h.y, r);
  for (let k = 0; k < f.n; k++) {
    const i = f.at[k]!;
    w.hurtEnemy(i, dmg, p.id, { angle: Math.atan2(w.enemies.y[i]! - h.y, w.enemies.x[i]! - h.x), knock, ambush });
  }
  if (p.id === 'heartbeat') w.breakPropsNear(h.x, h.y, r, dmg);
  return f.n;
}

function cone(w: World, p: OwnedPower, angle: number, arc: number, r: number, dmg: number, knock: number, ambush: boolean, effect: 'none' | 'frost' | 'finish'): void {
  const h = w.hero;
  const e = w.enemies;
  const f = w.query(h.x, h.y, r);
  for (let k = 0; k < f.n; k++) {
    const i = f.at[k]!;
    const a = Math.atan2(e.y[i]! - h.y, e.x[i]! - h.x);
    let d = Math.abs(a - angle) % TAU;
    if (d > Math.PI) d = TAU - d;
    const close = dist2(e.x[i]!, e.y[i]!, h.x, h.y) < 1.2;
    if (d > arc && !close) continue;
    if (effect === 'frost') {
      const t = p.params.dur * w.stats.duration;
      if (e.slowT[i]! > 0 && e.slow[i]! >= 0.4) w.freezeEnemy(i, t * 1.2);
      else w.slowEnemy(i, 0.5, t * 2);
    }
    const weak = effect === 'finish' && e.hp[i]! < e.maxHp[i]! * 0.18 && !e.elite[i];
    w.hurtEnemy(i, weak ? dmg * 6 : dmg, p.id, { angle: a, knock, ambush });
  }
}

function swipe(w: World, p: OwnedPower, n: number, area: number, ambush: boolean, depth: number): void {
  const h = w.hero;
  const f = w.query(h.x, h.y, area);
  if (f.n === 0) return;
  for (let k = 0; k < n; k++) {
    const t = f.at[w.rng.int(f.n)]!;
    const x = w.enemies.x[t]!;
    const y = w.enemies.y[t]!;
    const angle = Math.atan2(y - h.y, x - h.x);
    const g = w.query(x, y, 0.8 * w.stats.area);
    let again = false;
    for (let j = 0; j < Math.min(g.n, 1 + p.params.pierce); j++) {
      const c = w.hurtEnemy(g.at[j]!, p.params.dmg, 'claws', { angle, knock: p.params.knock, crit: 0.15, ambush });
      again ||= c;
    }
    w.emit({ t: 'slash', x, y, angle: angle + w.rng.range(-0.7, 0.7), r: 0.9 * w.stats.area, style: 'claw' });
    if (p.evolved && again && depth < 3) swipe(w, p, 1, area, ambush, depth + 1);
  }
}

function lob(w: World, p: OwnedPower, kind: ShotKind, x: number, y: number, area: number, dmg: number, air: number, ambush: boolean, scale: number): number {
  const h = w.hero;
  const i = w.addShot(kind, h.x, h.y, (x - h.x) / air, (y - h.y) / air, area, dmg, air, p.id);
  if (i < 0) return i;
  const t = w.shots;
  t.mode[i] = ShotMode.Lob;
  t.knock[i] = p.params.knock;
  t.ambush[i] = ambush ? 1 : 0;
  t.evolved[i] = p.evolved ? 1 : 0;
  t.scale[i] = scale;
  t.spin[i] = 5;
  return i;
}

function hookLine(w: World, p: OwnedPower, angle: number, len: number, ambush: boolean): void {
  const h = w.hero;
  const life = p.params.dur;
  const i = w.addShot('hook', h.x, h.y, (Math.cos(angle) * len) / (life * 0.45), (Math.sin(angle) * len) / (life * 0.45), 0.55 * Math.sqrt(w.stats.area), p.params.dmg, life, 'clothesline');
  if (i < 0) return;
  const t = w.shots;
  t.mode[i] = ShotMode.Hook; t.pierce[i] = 99; t.knock[i] = p.params.knock; t.ambush[i] = ambush ? 1 : 0; t.evolved[i] = p.evolved ? 1 : 0;
  t.a[i] = angle; t.b[i] = len;
}

function launchOrbit(w: World, p: OwnedPower, n: number, r: number, dir: 1 | -1, life: number, ambush: boolean): void {
  const a0 = w.rng.angle();
  for (let k = 0; k < n; k++) {
    const i = shoot(w, p, 'planet', w.hero.x, w.hero.y, 0, { mode: ShotMode.Orbit, speed: 0, radius: 0.42 * w.stats.area, life, pierce: 9999, ambush, scale: w.stats.area });
    if (i >= 0) { w.shots.a[i] = a0 + (k / n) * TAU; w.shots.b[i] = r; w.shots.c[i] = dir * p.params.speed; }
  }
}
function keepOrbit(w: World, p: OwnedPower): void {
  let have = 0;
  const r = p.params.area * w.stats.area;
  for (let i = 0; i < w.shots.n; i++) {
    if (w.shots.kind[i] !== PLANET || w.shots.mode[i] !== ShotMode.Orbit || w.shots.dead[i]) continue;
    have++;
    // Keep up with area gained since the ring was launched.
    w.shots.b[i] = w.shots.c[i]! > 0 ? r : r * 1.75;
    w.shots.radius[i] = 0.42 * w.stats.area; w.shots.scale[i] = w.stats.area;
  }
  const inner = p.params.count + w.stats.amount;
  const outer = inner + 1;
  if (have === inner + outer) return;
  for (let i = 0; i < w.shots.n; i++) if (w.shots.kind[i] === PLANET && w.shots.mode[i] === ShotMode.Orbit) w.shots.dead[i] = 1;
  launchOrbit(w, p, inner, r, 1, 1e9, false);
  launchOrbit(w, p, outer, r * 1.75, -1, 1e9, false);
}
function keepFaculty(w: World, p: OwnedPower): void {
  const want = Math.min(8, p.params.count + w.stats.amount);
  const have = w.allies.filter((a) => a.kind === 'substitute');
  for (const a of have) { a.dmg = p.params.dmg; a.area = p.params.area * w.stats.area; a.life = Infinity; }
  if (have.length < want) w.addAlly('substitute', w.hero.x + w.rng.range(-1.5, 1.5), w.hero.y + w.rng.range(-1.5, 1.5), Infinity, p.params.dmg, p.params.area * w.stats.area, p.params.knock);
}

function updateDrones(w: World, p: OwnedPower, dt: number, haste: number): void {
  const want = Math.min(9, p.params.count + w.stats.amount);
  const drones = w.allies.filter((a) => a.kind === 'drone');
  while (drones.length < want) drones.push(w.addAlly('drone', w.hero.x, w.hero.y, Infinity, 0, 0, 0));
  drones.forEach((d, k) => {
    const a = w.time * 0.9 + (k / drones.length) * TAU;
    const tx = w.hero.x + Math.cos(a) * 1.7;
    const ty = w.hero.y + Math.sin(a) * 1.4;
    const f = 1 - Math.exp(-dt * 9);
    d.x += (tx - d.x) * f; d.y += (ty - d.y) * f;
    d.z = 1.7 + Math.sin(w.time * 3 + k * 2) * 0.14;
    d.timer -= dt * haste;
    if (d.timer <= 0) {
      d.timer = p.params.cd * w.rng.range(0.9, 1.1);
      if (volley(w, p, d, p.evolved ? 3 : 1, false)) d.sinceAttack = 0;
    }
  });
}
function volley(w: World, p: OwnedPower, from: { x: number; y: number }, shots: number, ambush: boolean): boolean {
  const t = ambush ? randomNear(w, from.x, from.y, p.params.area, new Set()) : w.nearest(from.x, from.y, p.params.area);
  if (t < 0) return false;
  const a = Math.atan2(w.enemies.y[t]! - from.y, w.enemies.x[t]! - from.x);
  if ('face' in from) (from as { face: number }).face = a;
  for (let k = 0; k < shots; k++) shoot(w, p, 'drone_bolt', from.x, from.y, a + (k - (shots - 1) / 2) * 0.16, { radius: 0.24, life: p.params.dur, ambush });
  return true;
}

// ---- shots ---------------------------------------------------------------

export function updateShots(w: World, dt: number): void {
  const s = w.shots;
  const e = w.enemies;
  const h = w.hero;
  for (let i = 0; i < s.n; i++) {
    if (s.dead[i]) continue;
    s.px[i] = s.x[i]!; s.py[i] = s.y[i]!; s.pz[i] = s.z[i]!;
    s.t[i]! += dt;
    s.rot[i]! += s.spin[i]! * dt;
    const t = s.t[i]!;
    if (t >= s.life[i]!) {
      s.dead[i] = 1;
      if (s.mode[i] === ShotMode.Lob) touchdown(w, i);
      continue;
    }
    if (s.kind[i] === SEED) { s.scale[i] = Math.min(1, t * 6); continue; }

    switch (s.mode[i] as ShotMode) {
      case ShotMode.Boomerang: {
        const k = t / s.life[i]!;
        const f = Math.cos(k * Math.PI);
        if (f < 0) {
          const dx = h.x - s.x[i]!;
          const dy = h.y - s.y[i]!;
          const d = Math.hypot(dx, dy) || 1;
          const sp = Math.hypot(s.vx[i]!, s.vy[i]!) * -f * 1.25;
          s.x[i]! += (dx / d) * sp * dt; s.y[i]! += (dy / d) * sp * dt;
          if (s.b[i] === 0) { s.b[i] = 1; s.forget(i); }
          if (d < 0.7) { s.dead[i] = 1; continue; }
        } else { s.x[i]! += s.vx[i]! * f * dt; s.y[i]! += s.vy[i]! * f * dt; }
        break;
      }
      case ShotMode.Orbit: {
        s.a[i]! += s.c[i]! * w.stats.shotSpeed * dt;
        const grow = Math.min(1, t * 4) * Math.min(1, (s.life[i]! - t) * 4);
        s.x[i] = h.x + Math.cos(s.a[i]!) * s.b[i]! * grow;
        s.y[i] = h.y + Math.sin(s.a[i]!) * s.b[i]! * grow;
        s.vx[i]! += dt; // clock for forgetting hits
        if (s.vx[i]! > 0.45) { s.vx[i] = 0; s.forget(i); }
        s.z[i] = 0.3;
        break;
      }
      case ShotMode.Lob: {
        const k = t / s.life[i]!;
        s.x[i]! += s.vx[i]! * dt; s.y[i]! += s.vy[i]! * dt;
        s.z[i] = s.b[i] === 1 ? (1 - k) * 13 : Math.sin(k * Math.PI) * 5.5 + (1 - k) * 1.4;
        continue; // harmless until it lands
      }
      case ShotMode.Homing: {
        const n = w.nearest(s.x[i]!, s.y[i]!, 7, seenBy(w, i));
        if (n >= 0) {
          const a = Math.atan2(e.y[n]! - s.y[i]!, e.x[n]! - s.x[i]!);
          const sp = Math.hypot(s.vx[i]!, s.vy[i]!);
          const f = 1 - Math.exp(-dt * 16);
          s.vx[i]! += (Math.cos(a) * sp - s.vx[i]!) * f; s.vy[i]! += (Math.sin(a) * sp - s.vy[i]!) * f;
        }
        s.x[i]! += s.vx[i]! * dt; s.y[i]! += s.vy[i]! * dt;
        break;
      }
      case ShotMode.Bounce: {
        s.x[i]! += s.vx[i]! * dt; s.y[i]! += s.vy[i]! * dt;
        s.a[i]! += dt;
        if (s.a[i]! > 0.6) { s.a[i] = 0; s.forget(i); }
        const ex = 13;
        const ey = 8.5;
        let b = false;
        if (Math.abs(s.x[i]! - h.x) > ex && Math.sign(s.vx[i]!) === Math.sign(s.x[i]! - h.x)) { s.vx[i]! *= -1; b = true; }
        if (Math.abs(s.y[i]! - h.y) > ey && Math.sign(s.vy[i]!) === Math.sign(s.y[i]! - h.y)) { s.vy[i]! *= -1; b = true; }
        const c = w.collide(s.x[i]!, s.y[i]!, 0.4);
        if (c.hit) {
          if (c.nx) s.vx[i] = Math.abs(s.vx[i]!) * c.nx;
          if (c.ny) s.vy[i] = Math.abs(s.vy[i]!) * c.ny;
          s.x[i] = c.x; s.y[i] = c.y; b = true;
        }
        if (b) {
          s.forget(i);
          if (s.evolved[i] && s.b[i]! < 6) { s.b[i]!++; s.vx[i]! *= 1.12; s.vy[i]! *= 1.12; }
        }
        break;
      }
      case ShotMode.Hook: {
        const k = t / s.life[i]!;
        const out = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55;
        s.x[i] = h.x + Math.cos(s.a[i]!) * s.b[i]! * out; s.y[i] = h.y + Math.sin(s.a[i]!) * s.b[i]! * out;
        s.rot[i] = s.a[i]!;
        break;
      }
      default:
        s.x[i]! += s.vx[i]! * dt; s.y[i]! += s.vy[i]! * dt;
    }

    const x = s.x[i]!;
    const y = s.y[i]!;
    if (s.hostile[i]) {
      const r = s.radius[i]! + 0.32;
      if (dist2(x, y, h.x, h.y) < r * r) { hitHero(w, s.dmg[i]!); s.dead[i] = 1; }
      else if (w.collide(x, y, 0.1).hit) s.dead[i] = 1;
      continue;
    }

    const f = w.query(x, y, s.radius[i]!);
    if (f.n > 0) {
      const power = POWER_IDS[s.power[i]!] as PowerId;
      const angle = s.mode[i] === ShotMode.Orbit ? Math.atan2(y - h.y, x - h.x) : s.mode[i] === ShotMode.Hook ? s.a[i]! : Math.atan2(s.vy[i]!, s.vx[i]!);
      for (let k = 0; k < f.n; k++) {
        const j = f.at[k]!;
        const uid = e.uid[j]!;
        if (e.dead[j] || s.remembers(i, uid)) continue;
        s.remember(i, uid);
        w.hurtEnemy(j, s.dmg[i]!, power, { angle, knock: s.knock[i]!, ambush: s.ambush[i] === 1 });
        if (power === 'stopsign' && s.evolved[i]) w.stunEnemy(j, 0.9);
        s.pierce[i]!--;
        if (s.pierce[i]! < 0) { s.dead[i] = 1; break; }
      }
    }
    if (power255(s.power[i]!) && !s.dead[i] && (s.mode[i] === ShotMode.Straight || s.mode[i] === ShotMode.Boomerang)) w.breakPropsNear(x, y, s.radius[i]! * 0.7, s.dmg[i]! * dt * 6);
  }
}
const power255 = (p: number): boolean => p !== 255;
const seen = new Set<number>();
function seenBy(w: World, i: number): ReadonlySet<number> {
  seen.clear();
  for (let k = 0; k < HIT_MEMORY; k++) { const u = w.shots.mem[i * HIT_MEMORY + k]!; if (u) seen.add(u); }
  return seen;
}

function touchdown(w: World, i: number): void {
  const s = w.shots;
  const x = s.x[i]!;
  const y = s.y[i]!;
  const r = s.radius[i]!;
  const kind = SHOT_KINDS[s.kind[i]!]!;
  const power = POWER_IDS[s.power[i]!]!;
  const f = w.query(x, y, r);
  for (let k = 0; k < f.n; k++) {
    const j = f.at[k]!;
    w.hurtEnemy(j, s.dmg[i]!, power, { angle: Math.atan2(w.enemies.y[j]! - y, w.enemies.x[j]! - x), knock: s.knock[i]!, ambush: s.ambush[i] === 1 });
    if (kind === 'star') w.burnEnemy(j, s.dmg[i]! * 0.15 * w.might(), 2);
  }
  w.breakPropsNear(x, y, r, s.dmg[i]!);
  w.emit({ t: 'land', x, y, r, shot: kind });
  if (s.evolved[i] && power === 'cartoss') w.addZone('fire', x, y, r * 0.85, 2.6 * w.stats.duration, s.dmg[i]! * 0.14, 'cartoss', true);
}

// ---- zones ---------------------------------------------------------------

export function updateZones(w: World, dt: number): void {
  const z = w.zones;
  const e = w.enemies;
  const h = w.hero;
  for (let i = 0; i < z.n; i++) {
    if (z.dead[i]) continue;
    z.t[i]! += dt;
    const done = z.t[i]! >= z.life[i]!;
    const kind = ZONE_KINDS[z.kind[i]!]!;
    const x = z.x[i]!;
    const y = z.y[i]!;
    const r = z.r[i]!;
    switch (kind) {
      case 'vines': case 'shadow': case 'fire': case 'shockpool': case 'frost': {
        z.tick[i]! -= dt;
        if (z.tick[i]! <= 0) {
          z.tick[i] = kind === 'shadow' ? 0.36 : 0.42;
          const power = POWER_IDS[z.power[i]!] as PowerId;
          const f = w.query(x, y, r);
          for (let k = 0; k < f.n; k++) {
            const j = f.at[k]!;
            w.hurtEnemy(j, z.dmg[i]!, power, { ambush: z.ambush[i] === 1 });
            if (kind === 'vines') w.slowEnemy(j, 0.5, 0.6);
            if (kind === 'shadow' && z.evolved[i]) w.slowEnemy(j, 0.8, 0.5);
            if (kind === 'fire') w.burnEnemy(j, z.dmg[i]!, 1);
            if (kind === 'shockpool') w.slowEnemy(j, 0.3, 0.5);
          }
        }
        break;
      }
      case 'vortex': {
        const f = w.query(x, y, r);
        for (let k = 0; k < f.n; k++) {
          const j = f.at[k]!;
          const dx = x - e.x[j]!;
          const dy = y - e.y[j]!;
          const d = Math.hypot(dx, dy) || 1;
          const pull = Math.min(d, 6.5 * dt * (e.elite[j] ? 0.4 : 1));
          if (w.bosses.length === 0 || e.radius[j]! < 1) { e.x[j]! += (dx / d) * pull; e.y[j]! += (dy / d) * pull; }
          w.slowEnemy(j, 0.6, 0.15);
        }
        if (done) {
          const g = w.query(x, y, r * 0.75);
          for (let k = 0; k < g.n; k++) w.hurtEnemy(g.at[k]!, z.dmg[i]!, 'junkyard', { angle: w.rng.angle(), knock: 5, ambush: z.ambush[i] === 1 });
          w.breakPropsNear(x, y, r * 0.75, z.dmg[i]!);
          w.emit({ t: 'pulse', x, y, r: r * 0.75, style: 'gravity' });
          for (let k = 0; k < z.len[i]!; k++) {
            const s = w.addShot('scrap', x, y, Math.cos((k / z.len[i]!) * TAU) * 13, Math.sin((k / z.len[i]!) * TAU) * 13, 0.4, z.dmg[i]! * 0.4, 0.6, 'junkyard');
            if (s >= 0) { w.shots.pierce[s] = 2; w.shots.spin[s] = 15; w.shots.knock[s] = 4; }
          }
        }
        break;
      }
      case 'h_fire':
        z.tick[i]! -= dt;
        if (z.tick[i]! <= 0 && dist2(x, y, h.x, h.y) < r * r) { z.tick[i] = 0.5; hitHero(w, z.dmg[i]!); }
        break;
      case 'w_circle': case 'w_line': case 'w_cone': case 'w_ring':
        if (done && z.dmg[i]! > 0) {
          if (inside(w, i, kind)) hitHero(w, z.dmg[i]!);
          if (kind === 'w_circle') w.emit({ t: 'blast', x, y, r });
        }
        break;
      default: break;
    }
    if (done) z.dead[i] = 1;
  }
}

function inside(w: World, i: number, kind: 'w_circle' | 'w_line' | 'w_cone' | 'w_ring'): boolean {
  const z = w.zones;
  const rx = w.hero.x - z.x[i]!;
  const ry = w.hero.y - z.y[i]!;
  const body = 0.25;
  const d = Math.hypot(rx, ry);
  if (kind === 'w_circle') return d < z.r[i]! + body;
  if (kind === 'w_ring') return d < z.r[i]! + body && d > z.len[i]! - body;
  const c = Math.cos(z.angle[i]!);
  const s = Math.sin(z.angle[i]!);
  if (kind === 'w_line') {
    const along = rx * c + ry * s;
    return along > -body && along < z.len[i]! + body && Math.abs(-rx * s + ry * c) < z.r[i]! + body;
  }
  let a = Math.abs(Math.atan2(ry, rx) - z.angle[i]!) % TAU;
  if (a > Math.PI) a = TAU - a;
  return d < z.r[i]! + body && a < z.len[i]!;
}
