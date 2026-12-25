import { ENEMIES } from './data/enemies';
import { EState } from './pools';
import { ENEMY_IDS } from './types';
import { outOfSight } from './director';
import { dist2, turn, type World } from './world';

const DECOY_RANGE = 14;

/** Moves and acts every ordinary enemy. Bosses share the movement here but choose moves in bosses.ts. */
export function updateEnemies(w: World, dt: number): void {
  const e = w.enemies;
  const h = w.hero;
  const far = Math.max(30, Math.hypot(w.sight.x, w.sight.up) + 4);
  const hidden = h.identity === 'cover';
  const decoy = w.allies.find((a) => a.kind === 'decoy');
  h.watched = false;
  const odd = Math.round(w.time * 60) & 1;

  for (let i = 0; i < e.n; i++) {
    if (e.dead[i]) continue;
    const def = ENEMIES[ENEMY_IDS[e.type[i]!]!];
    const b = def.behaviour;
    e.px[i] = e.x[i]!; e.py[i] = e.y[i]!;
    e.age[i]! += dt;
    if (e.flash[i] !== 0) {
      const f = e.flash[i]! - dt * 7;
      e.flash[i] = f < -0.7 ? 0 : f;
    }
    if (e.burnT[i]! > 0) {
      e.burnT[i]! -= dt;
      w.hurtEnemy(i, e.burnDps[i]! * dt, 'burn', { quiet: true, raw: true });
      if (e.dead[i]) continue;
    }

    // Shove first: it applies even to frozen enemies.
    const kx = e.kx[i]!;
    const ky = e.ky[i]!;
    let x = e.x[i]!;
    let y = e.y[i]!;
    if (kx !== 0 || ky !== 0) {
      x += kx * dt; y += ky * dt;
      const drag = Math.exp(-dt * 6.5);
      e.kx[i] = Math.abs(kx) < 0.05 ? 0 : kx * drag;
      e.ky[i] = Math.abs(ky) < 0.05 ? 0 : ky * drag;
    }
    if (e.thrown[i]! > 0) {
      e.thrown[i]! -= dt;
      const domino = w.has('domino');
      if (domino || Math.hypot(kx, ky) > 9) bowl(w, i, domino);
    }

    if (e.age[i]! < 0.45) { e.x[i] = x; e.y[i] = y; continue; }
    if (e.slowT[i]! > 0) { e.slowT[i]! -= dt; if (e.slowT[i]! <= 0) e.slow[i] = 0; }
    if (e.rally[i]! > 0) e.rally[i]! -= dt;
    if (e.freezeT[i]! > 0 || e.stunT[i]! > 0) {
      e.freezeT[i] = Math.max(0, e.freezeT[i]! - dt);
      e.stunT[i] = Math.max(0, e.stunT[i]! - dt);
      settle(w, i, x, y);
      continue;
    }

    // Who am I chasing? In cover, the place you vanished from.
    let gx = h.x;
    let gy = h.y;
    let hunting = true;
    if (decoy && dist2(x, y, decoy.x, decoy.y) < DECOY_RANGE * DECOY_RANGE) { gx = decoy.x; gy = decoy.y; hunting = false; }
    else if (hidden && b.kind !== 'spot') {
      const u = e.uid[i]!;
      const a = u * 2.399 + w.time * 0.35;
      const r = 0.6 + (u % 7) * 0.42;
      gx = w.lastSeen.x + Math.cos(a) * r;
      gy = w.lastSeen.y + Math.sin(a) * r;
      hunting = false;
    }
    const dx = gx - x;
    const dy = gy - y;
    const d = Math.hypot(dx, dy) || 0.001;
    let ux = dx / d;
    let uy = dy / d;
    let speed = e.speed[i]! * (1 - e.slow[i]!) * (e.rally[i]! > 0 ? 1.4 : 1);
    if (!hunting && !decoy) speed *= d < 1 ? 0.25 : 0.72;
    let faceTo = Math.atan2(dy, dx);
    let move = true;
    e.timer[i]! -= dt;

    switch (b.kind) {
      case 'chase': case 'boss': break;
      case 'charge':
        if (e.state[i] === EState.Walk) {
          if (hunting && d < b.range && e.timer[i]! <= 0) {
            e.state[i] = EState.Windup; e.timer[i] = b.windup;
            e.tx[i] = ux; e.ty[i] = uy;
          }
        } else if (e.state[i] === EState.Windup) {
          move = false; faceTo = Math.atan2(e.ty[i]!, e.tx[i]!);
          if (e.timer[i]! <= 0) { e.state[i] = EState.Act; e.timer[i] = b.time; }
        } else if (e.state[i] === EState.Act) {
          ux = e.tx[i]!; uy = e.ty[i]!; speed = b.speed * (1 - e.slow[i]!); faceTo = Math.atan2(uy, ux);
          if (e.timer[i]! <= 0) { e.state[i] = EState.Rest; e.timer[i] = b.rest; }
        } else {
          speed *= 0.2;
          if (e.timer[i]! <= 0) { e.state[i] = EState.Walk; e.timer[i] = w.rng.range(0.3, 1.4); }
        }
        break;
      case 'shoot':
        if (e.state[i] === EState.Windup) {
          move = false;
          if (e.timer[i]! <= 0) {
            e.state[i] = EState.Walk;
            e.timer[i] = b.every * w.rng.range(0.85, 1.2);
            if (hunting) {
              for (let k = 0; k < b.count; k++) {
                const off = b.count === 1 ? 0 : (k / (b.count - 1) - 0.5) * b.spread * 2;
                w.enemyShot(b.shot, x, y, faceTo + off, b.shotSpeed, e.dmg[i]!);
              }
              w.emit({ t: 'enemyShot', x, y, shot: b.shot });
            }
          }
        } else if (hunting && d < b.range) {
          if (e.timer[i]! <= 0 && d < b.range * 0.95) { e.state[i] = EState.Windup; e.timer[i] = 0.42; }
          if (d < b.range * 0.55) { ux = -ux; uy = -uy; speed *= 0.6; }
          else { const s = e.uid[i]! % 2 ? 1 : -1; const t = ux; ux = -uy * s; uy = t * s; speed *= 0.5; }
        }
        break;
      case 'leap':
        if (e.state[i] === EState.Walk) {
          if (hunting && d < b.range && e.timer[i]! <= 0) {
            e.state[i] = EState.Windup; e.timer[i] = 0.55;
            const c = w.clamp(gx, gy, 1);
            e.tx[i] = c.x; e.ty[i] = c.y;
            const z = w.addZone('w_circle', c.x, c.y, b.radius * e.scale[i]!, 0.55 + b.air, 0);
            if (z >= 0) w.zones.uid[z] = e.uid[i]!;
          }
        } else if (e.state[i] === EState.Windup) {
          move = false;
          if (e.timer[i]! <= 0) { e.state[i] = EState.Air; e.timer[i] = b.air; }
        } else if (e.state[i] === EState.Air) {
          const left = Math.max(0.0001, e.timer[i]!);
          const f = Math.min(1, dt / left);
          x += (e.tx[i]! - x) * f; y += (e.ty[i]! - y) * f;
          const t = 1 - e.timer[i]! / b.air;
          e.z[i] = Math.sin(Math.min(1, t) * Math.PI) * 3.4;
          move = false;
          if (e.timer[i]! <= 0) {
            e.z[i] = 0; e.state[i] = EState.Rest; e.timer[i] = 0.7;
            const r = b.radius * e.scale[i]!;
            w.emit({ t: 'land', x, y, r, shot: 'e_brick' });
            if (dist2(x, y, h.x, h.y) < (r + 0.3) * (r + 0.3)) hitHero(w, e.dmg[i]!);
          }
        } else {
          move = false;
          if (e.timer[i]! <= 0) { e.state[i] = EState.Walk; e.timer[i] = b.every * w.rng.range(0.8, 1.25); }
        }
        break;
      case 'fuse':
        if (e.state[i] === EState.Walk) {
          if (hunting && d < b.range) { e.state[i] = EState.Windup; e.timer[i] = b.fuse; }
        } else {
          speed *= 0.35;
          e.flash[i] = Math.max(e.flash[i]!, Math.sin(e.timer[i]! * 30) > 0 ? 0.9 : 0);
          if (e.timer[i]! <= 0) {
            const r = b.radius;
            w.blasts.push({ x, y, r, dmg: 30 + w.minutes * 6, src: 'prop', delay: 0, knock: 9, freeze: 0, ambush: false });
            if (dist2(x, y, h.x, h.y) < (r + 0.3) * (r + 0.3)) hitHero(w, e.dmg[i]!);
            e.dead[i] = 1;
            continue;
          }
        }
        break;
      case 'fly': {
        const s = Math.sin(w.time * 3 + e.uid[i]!) * b.weave * 0.45;
        const t = ux;
        ux += -uy * s; uy += t * s;
        const l = Math.hypot(ux, uy) || 1;
        ux /= l; uy /= l;
        break;
      }
      case 'spot': {
        // Watches from a distance, sweeping a torch. Cover does not fool it.
        const sees = d < b.range && Math.abs(angleTo(e.face[i]!, Math.atan2(h.y - y, h.x - x))) < b.arc;
        if (hidden) {
          faceTo = e.face[i]! + (sees ? Math.sign(angleTo(e.face[i]!, Math.atan2(dy, dx))) * 0.1 : Math.sin(w.time * 0.9 + e.uid[i]!) * 0.9);
          if (sees) {
            if (!h.watched && h.suspicion < 0.3 && e.timer[i]! <= 0) { w.emit({ t: 'spotted', x, y }); e.timer[i] = 1.5; }
            h.watched = true;
          }
          speed *= 0.4;
        } else if (d < 5.5) { ux = -ux; uy = -uy; }
        else if (d < 7.5) move = false;
        break;
      }
      case 'steal': {
        const p = w.pickups;
        if (e.state[i] === EState.Flee) {
          ux = -ux; uy = -uy;
          if (dist2(x, y, h.x, h.y) > 28 * 28) { e.dead[i] = 1; continue; }
        } else {
          let best = -1;
          let bd = 81;
          for (let k = 0; k < p.n; k++) {
            if (p.kind[k]! > 4 || p.pulled[k]) continue;
            const q = dist2(p.x[k]!, p.y[k]!, x, y);
            if (q < bd) { bd = q; best = k; }
          }
          if (best >= 0) {
            const l = Math.sqrt(bd) || 1;
            ux = (p.x[best]! - x) / l; uy = (p.y[best]! - y) / l;
            if (bd < 0.6) {
              p.dead[best] = 1;
              e.tx[i]! += 1;
              if (e.tx[i]! >= 12) e.state[i] = EState.Flee;
            }
          } else if (d < 6) { ux = -ux; uy = -uy; }
          if (e.age[i]! > 22) e.state[i] = EState.Flee;
        }
        faceTo = Math.atan2(uy, ux);
        break;
      }
      case 'rally':
        if (e.timer[i]! <= 0) {
          e.timer[i] = 0.5;
          const f = w.query(x, y, b.radius);
          for (let k = 0; k < f.n; k++) if (f.at[k] !== i) e.rally[f.at[k]!] = 0.7;
        }
        if (d < 5) speed *= 0.45;
        break;
      case 'spin':
        if (e.tx[i] === 0 && e.ty[i] === 0) { e.tx[i] = ux; e.ty[i] = uy; }
        if (e.timer[i]! <= 0) { e.timer[i] = 3; e.tx[i] = ux; e.ty[i] = uy; }
        ux = e.tx[i]!; uy = e.ty[i]!;
        speed = b.speed * (1 - e.slow[i]!);
        faceTo = e.face[i]! + dt * 40;
        break;
    }

    // Separation, half the crowd per step.
    if ((i & 1) === odd && def.behaviour.kind !== 'fly') {
      let sx = 0;
      let sy = 0;
      let seen = 0;
      for (let j = w.bucket(x, y); j >= 0 && seen < 7; j = w.after(j)) {
        if (j === i || j >= e.n) continue;
        const ox = x - e.x[j]!;
        const oy = y - e.y[j]!;
        const rr = e.radius[i]! + e.radius[j]!;
        const q = ox * ox + oy * oy;
        if (q >= rr * rr || q < 1e-6) continue;
        const l = Math.sqrt(q);
        const push = (rr - l) / l;
        sx += ox * push; sy += oy * push;
        seen++;
      }
      const give = 0.42 * (1 - def.heft * 0.75);
      x += sx * give; y += sy * give;
    }

    if (move) { x += ux * speed * dt; y += uy * speed * dt; }
    if (b.kind === 'spin') e.face[i] = faceTo;
    else e.face[i] = turn(e.face[i]!, faceTo, dt * (def.boss ? 4 : 9));

    if (b.kind === 'fly' || e.state[i] === EState.Air) {
      const c = w.clamp(x, y, e.radius[i]!);
      e.x[i] = c.x; e.y[i] = c.y;
    } else {
      const c = w.collide(x, y, Math.min(0.7, e.radius[i]!));
      if (c.hit) {
        if (b.kind === 'spin') {
          if (c.nx) e.tx[i] = Math.abs(e.tx[i]!) * c.nx;
          if (c.ny) e.ty[i] = Math.abs(e.ty[i]!) * c.ny;
        } else if (move) {
          // Slide along whatever is in the way instead of pressing into it.
          const side = e.uid[i]! % 2 ? 1 : -1;
          if (c.nx) c.y += (Math.abs(uy) > 0.35 ? Math.sign(uy) : side) * speed * dt * 0.8;
          if (c.ny) c.x += (Math.abs(ux) > 0.35 ? Math.sign(ux) : side) * speed * dt * 0.8;
        }
        if (def.boss || e.state[i] === EState.Act) w.breakPropsNear(x, y, e.radius[i]! + 0.4, 400 * dt);
      }
      e.x[i] = c.x; e.y[i] = c.y;
    }
    e.walked[i]! += Math.hypot(e.x[i]! - e.px[i]!, e.y[i]! - e.py[i]!);

    // Touch. In cover people only bump into you.
    if (!hidden && e.z[i]! < 0.6 && b.kind !== 'steal' && b.kind !== 'fuse') {
      const rr = e.radius[i]! * 0.9 + 0.36;
      if (dist2(e.x[i]!, e.y[i]!, h.x, h.y) < rr * rr) w.hurtHero(e.dmg[i]!);
    }
    // Left far behind: come back around the front instead of trailing forever.
    if (!def.boss && b.kind !== 'steal' && dist2(e.x[i]!, e.y[i]!, h.x, h.y) > far * far) recycle(w, i);
  }
}

function settle(w: World, i: number, x: number, y: number): void {
  const c = w.collide(x, y, Math.min(0.7, w.enemies.radius[i]!));
  w.enemies.x[i] = c.x; w.enemies.y[i] = c.y;
}

/** A thrown enemy hurts what it runs into. */
function bowl(w: World, i: number, domino: boolean): void {
  const e = w.enemies;
  const f = w.query(e.x[i]!, e.y[i]!, 0.3);
  let hits = 0;
  for (let k = 0; k < f.n && hits < 2; k++) {
    const j = f.at[k]!;
    if (j === i || e.flash[j] !== 0) continue;
    hits++;
    w.hurtEnemy(j, (domino ? 16 : 9) + w.hero.level * 0.6, 'favour', { angle: Math.atan2(e.ky[i]!, e.kx[i]!), knock: 4 });
  }
}

function recycle(w: World, i: number): void {
  const e = w.enemies;
  const a = Math.atan2(w.hero.vy, w.hero.vx) + w.rng.range(-1.1, 1.1);
  const p = outOfSight(w, Math.cos(a) * 21, Math.sin(a) * 16);
  const c = w.clamp(w.hero.x + p.x, w.hero.y + p.y, 1);
  if (dist2(c.x, c.y, w.hero.x, w.hero.y) < 120) return;
  e.x[i] = e.px[i] = c.x;
  e.y[i] = e.py[i] = c.y;
  e.age[i] = 0;
  e.state[i] = EState.Walk;
}

/** Direct hits hurt in cover too, and make people look at you. */
export function hitHero(w: World, dmg: number): void {
  w.hurtHero(dmg);
  if (w.hero.identity === 'cover') w.hero.suspicion = Math.min(1, w.hero.suspicion + 0.25);
}

export function angleTo(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
