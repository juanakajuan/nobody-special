import { GEAR_IDS, POWER_IDS, SHOT_KINDS, ZONE_KINDS, type HeroId, type StageId, type StatMods } from '../src/sim/types';
import { POWERS } from '../src/sim/data/powers';
import { World, type Input, type RunConfig } from '../src/sim/world';

/** Plays roughly like a decent person: keeps moving, avoids crowds and shots, collects, uses the mask. */
export interface BotOptions { mask: boolean; skill: number }

export function think(w: World, o: BotOptions, mem: { a: number; t: number; x: number; y: number }): Input {
  const h = w.hero;
  const e = w.enemies;
  if (mem.t-- > 0) return { mx: mem.x, my: mem.y, mask: maskNow(w, o) };
  mem.t = Math.round(11 - o.skill * 7);
  let best = -Infinity;
  const near = w.query(h.x, h.y, 7);
  const crowd: number[] = [];
  for (let q = 0; q < Math.min(near.n, 60); q++) crowd.push(near.at[q]!);
  const speed = h.def.speed * w.stats.moveSpeed;
  const cover = h.identity === 'cover';
  for (let k = 0; k < 17; k++) {
    const a = (k / 16) * Math.PI * 2;
    const dx = k === 16 ? 0 : Math.cos(a);
    const dy = k === 16 ? 0 : Math.sin(a);
    let score = k === 16 ? -0.6 : 0;
    const keep = Math.cos(a - mem.a);
    score += keep * 0.35;
    for (const [d, wt] of [[1.2, 1], [2.8, 0.6], [5, 0.25]] as const) {
      const x = h.x + dx * d;
      const y = h.y + dy * d;
      const c = w.clamp(x, y, 1.2);
      if (c.x !== x || c.y !== y) score -= 2.5 * wt;
      else if (d < 4 && w.collide(x, y, 0.5).hit) score -= 2 * wt;
      for (let i = 0; i < w.shots.n; i++) {
        if (!w.shots.hostile[i]) continue;
        const sx = w.shots.x[i]! + w.shots.vx[i]! * d * 0.18;
        const sy = w.shots.y[i]! + w.shots.vy[i]! * d * 0.18;
        if ((sx - x) ** 2 + (sy - y) ** 2 < 1.4) score -= 3 * wt;
      }
      for (let i = 0; i < w.zones.n; i++) {
        const kind = ZONE_KINDS[w.zones.kind[i]!]!;
        if (kind === 'w_circle' || kind === 'h_fire' || kind === 'h_glue' || kind === 'w_ring') { if ((w.zones.x[i]! - x) ** 2 + (w.zones.y[i]! - y) ** 2 < (w.zones.r[i]! + 0.5) ** 2) score -= 3.5 * wt; }
        if (kind === 'w_line') {
          const rx = x - w.zones.x[i]!; const ry = y - w.zones.y[i]!; const c2 = Math.cos(w.zones.angle[i]!); const s2 = Math.sin(w.zones.angle[i]!);
          const al = rx * c2 + ry * s2;
          if (al > 0 && al < w.zones.len[i]! && Math.abs(-rx * s2 + ry * c2) < w.zones.r[i]! + 0.6) score -= 3.5 * wt;
        }
      }
    }
    if (!cover) {
      // Walk this way for 1.4 s with everyone chasing, and see how close they get.
      for (const i of crowd) {
        let ex = e.x[i]!; let ey = e.y[i]!;
        const reach = e.radius[i]! * 0.9 + 0.36;
        const st = e.state[i]!;
        const dashing = st === 1 || st === 2;
        let worst = 9;
        let when = 0;
        for (let t = 0.12; t <= 1.45; t += 0.19) {
          const hx = h.x + dx * speed * t; const hy = h.y + dy * speed * t;
          const l = Math.hypot(hx - ex, hy - ey) || 1;
          const v = (dashing ? 11 : e.speed[i]!) * 0.19;
          if (dashing) { ex += e.tx[i]! * v; ey += e.ty[i]! * v; } else { ex += ((hx - ex) / l) * v; ey += ((hy - ey) / l) * v; }
          const gap = Math.hypot(hx - ex, hy - ey) - reach;
          if (gap < worst) { worst = gap; when = t; }
        }
        score -= worst < 0.15 ? 7 - when * 3 : 0.5 / (worst + 0.35);
      }
    }
    const pull = (x: number, y: number, k2: number): void => { const l = Math.hypot(x - h.x, y - h.y) || 1; score += (((x - h.x) * dx + (y - h.y) * dy) / l) * k2; };
    let bx = 0; let by = 0; let bn = 0;
    for (let i = 0; i < w.pickups.n; i += 1) {
      const d = Math.hypot(w.pickups.x[i]! - h.x, w.pickups.y[i]! - h.y);
      if (d < 9) { const g = (w.pickups.kind[i]! >= 5 ? 6 : 1) / (1 + d); bx += (w.pickups.x[i]! - h.x) * g; by += (w.pickups.y[i]! - h.y) * g; bn += g; }
    }
    if (bn > 0) pull(h.x + bx, h.y + by, 1.1);
    if (w.call && w.bosses.length === 0) pull(w.call.x, w.call.y, 1.0);
    if (cover) {
      // Walk back to the pack.
      pull(w.lastSeen.x + Math.cos(mem.a) * 0.5, w.lastSeen.y, Math.hypot(w.lastSeen.x - h.x, w.lastSeen.y - h.y) > 3 ? 1.6 : -0.4);
    }
    if (score > best) { best = score; mem.x = dx; mem.y = dy; if (k !== 16) mem.a = a; }
  }
  return { mx: mem.x, my: mem.y, mask: maskNow(w, o) };
}
function maskNow(w: World, o: BotOptions): boolean {
  const h = w.hero;
  if (!o.mask) return false;
  if (h.identity === 'cover') {
    const near = w.countNear(h.x, h.y, 4);
    return h.suspicion > 0.86 || (h.coverT > 2.2 && near >= 6 && h.suspicion > 0.55);
  }
  return h.coverCd <= 0 && w.countNear(h.x, h.y, 5) >= 7 && w.rng.next() < 0.05;
}

export interface Result { hero: HeroId; stage: StageId; won: boolean; time: number; level: number; kills: number; wages: number; calls: number; evolutions: number; blown: number; ambushes: number; taken: number; dealt: Record<string, number>; levelsAt: number[]; peak: number; mask: boolean; msPerStep: number; favours: string[] }

export function play(cfg: Partial<RunConfig> & { hero: HeroId; stage: StageId; seed: number }, o: BotOptions, limit = 1100): Result {
  const meta: StatMods = cfg.meta ?? {};
  const w = new World({ rank: 0, daily: false, powers: POWER_IDS, gear: GEAR_IDS, ...cfg, meta });
  const mem = { a: w.rng.angle(), t: 0, x: 0, y: 0 };
  const levelsAt: number[] = [];
  let peak = 0;
  let steps = 0;
  const t0 = performance.now();
  while (w.phase !== 'won' && w.phase !== 'lost' && w.time < limit) {
    if (w.phase === 'play') {
      w.step(think(w, o, mem));
      steps++;
      peak = Math.max(peak, w.enemies.n);
      if (Math.floor(w.time / 60) > levelsAt.length) levelsAt.push(w.hero.level);
      if (!Number.isFinite(w.hero.x) || !Number.isFinite(w.hero.hp)) throw new Error(`NaN at ${w.time}`);
    } else if (w.phase === 'draft') w.choose(pickCard(w));
    else if (w.phase === 'favour') w.chooseFavour(w.draftRng.int(w.favourOffer.length));
    else w.closeChest();
    w.events.length = 0;
  }
  const ms = (performance.now() - t0) / Math.max(1, steps);
  return {
    hero: cfg.hero, stage: cfg.stage, won: w.phase === 'won', time: w.time, level: w.hero.level, kills: w.tally.kills, wages: Math.round(w.tally.wages), calls: w.tally.callsWon,
    evolutions: w.tally.evolutions, blown: w.tally.blown, ambushes: w.tally.ambushes, taken: w.tally.taken, peak, mask: o.mask, msPerStep: ms, levelsAt, favours: [...w.favours],
    dealt: Object.fromEntries(w.powers.map((p) => [p.id + (p.evolved ? '*' : ''), Math.round(p.dealt)])),
  };
}

export function pickCard(w: World): number {
  let best = 0;
  let bs = -1;
  w.draft.forEach((c, i) => {
    let s = w.draftRng.next();
    if (c.type === 'power') s += c.level > 1 ? 1.4 : w.powers.length < 4 ? 1.3 : 0.6;
    if (c.type === 'gear') s += w.powers.some((p) => POWERS[p.id].evo.gear === c.id) && c.level === 1 ? 1.5 : 0.5;
    if (s > bs) { bs = s; best = i; }
  });
  return best;
}
export const shotKinds = SHOT_KINDS.length;
