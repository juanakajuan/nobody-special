import type { App } from '../../app/api';
import { CALLS } from '../../sim/data/calls';
import { ENEMIES } from '../../sim/data/enemies';
import { STAGES } from '../../sim/data/stages';
import type { CallId, EnemyId } from '../../sim/types';
import { NIGHT, type World } from '../../sim/world';
import { int, keyName, nightTime } from '../words';
import { form, view } from '../viewport';

/** Parts of the display that change shape, not just numbers. Setting these re-renders, so only do it on change. */
export interface HudShape { bosses: (ids: readonly EnemyId[]) => void; call: (id: CallId | null) => void }
export const BOSS_BARS = 3;

type Line = { text: string; tone: 'plain' | 'good' | 'loud' };

/** Writes to a node only when the value is new. */
const once = <T>(write: (v: T) => void): ((v: T) => void) => {
  let was: T | undefined;
  return (v) => { if (v !== was) { was = v; write(v); } };
};
const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Reads the world once a frame and touches the page only where something moved. Returns a function that stops it. */
export function runHud(app: App, w: World, root: HTMLElement, shape: HudShape): () => void {
  const find = (name: string): HTMLElement => {
    const e = root.querySelector<HTMLElement>(`[data-h="${name}"]`);
    if (!e) throw new Error(`HUD part missing: ${name}`);
    return e;
  };
  const text = (name: string): ((v: string) => void) => { const e = find(name); return once((v) => { e.textContent = v; }); };
  /** Bars move in steps of half a percent. Finer than that nobody can see. */
  const bar = (name: string): ((v: number) => void) => {
    const e = find(name);
    const set = once<number>((v) => { e.style.transform = `scaleX(${v / 200})`; });
    return (v) => set(Math.round(Math.min(1, Math.max(0, v)) * 200));
  };
  const flag = (name: string, attr: string): ((v: string) => void) => { const e = find(name); return once((v) => { e.setAttribute(attr, v); }); };
  const pop = (name: string, frames: Keyframe[], ms: number): (() => void) => { const e = find(name); return () => { if (!still()) e.animate(frames, { duration: ms, easing: 'ease-out' }); }; };

  const h = w.hero;
  const clock = text('clock'); const half = text('half'); const night = bar('night'); const nightAt = find('night-at');
  const nightMove = once<number>((v) => { nightAt.style.transform = `translateX(${v / 4}%)`; });
  const boss1 = flag('mark0', 'data-past'); const boss2 = flag('mark1', 'data-past');
  const hp = bar('hp'); const hpGhost = bar('hp-ghost'); const hpText = text('hp-text'); const hpState = flag('health', 'data-low'); const lives = text('lives'); const livesShown = flag('lives-box', 'data-n');
  const xp = bar('xp'); const level = text('level'); const kills = text('kills'); const wages = text('wages');
  const mask = flag('mask', 'data-state'); const maskHot = flag('mask', 'data-hot'); const maskFill = bar('mask-fill'); const maskWord = text('mask-word'); const maskNote = text('mask-note');
  const suspicion = bar('suspicion'); const bank = text('bank'); const bankWord = text('bank-word');
  const callLeft = text('call-left'); const callBar = bar('call-bar'); const callOn = flag('call', 'data-on'); const callHurry = flag('call', 'data-hurry');
  const arrow = find('arrow'); const arrowTurn = find('arrow-turn'); const arrowFar = text('arrow-far'); const arrowShown = flag('arrow', 'data-on'); const arrowBelow = flag('arrow', 'data-below');
  const bossBars = Array.from({ length: BOSS_BARS }, (_, i) => bar(`boss${i}`));
  const hint = text('hint'); const hintOn = flag('hint-box', 'data-on');
  const toast = find('toast'); const toastText = text('toast'); const toastTone = flag('toast', 'data-tone');
  const receipt = find('receipt'); const receiptText = text('receipt');
  const levelPop = pop('level-box', [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 320);
  const hurtPop = pop('health', [{ transform: 'translateX(-0.35rem)' }, { transform: 'translateX(0.25rem)' }, { transform: 'none' }], 170);
  const readyPop = pop('mask', [{ transform: 'scale(1)' }, { transform: 'scale(1.14) rotate(-3deg)' }, { transform: 'scale(0.97)' }, { transform: 'scale(1)' }], 420);
  const flipPop = pop('mask', [{ transform: 'scaleX(0.05)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], 240);
  const bankPop = pop('bank', [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 130);

  const lines: Line[] = [];
  let lineEnds = 0;
  const say = (t: string, tone: Line['tone'] = 'plain'): void => { lines.push({ text: t, tone }); };
  const showLine = (now: number): void => {
    if (now < lineEnds) return;
    const l = lines.shift();
    if (!l) return;
    toastText(l.text); toastTone(l.tone);
    const ms = 1900 + l.text.length * 32;
    lineEnds = now + ms * (lines.length > 0 ? 0.75 : 1);
    const off = still() ? 'none' : 'translateY(-0.9rem) rotate(-1.5deg)';
    toast.animate([{ opacity: 0, transform: off }, { opacity: 1, transform: 'none', offset: 0.06 }, { opacity: 1, transform: 'none', offset: 0.92 }, { opacity: 0, transform: 'none' }], { duration: ms, easing: 'ease-out' });
  };

  let bossKey = '\n';
  let bossUids: number[] = [];
  let callId: CallId | null = null;
  shape.call(null);
  let known = { hp: h.hp, level: h.level, identity: h.identity, ready: h.coverCd <= 0, banked: 0, blown: w.tally.blown, bosses: new Map<number, EnemyId>(), bossKills: w.tally.bossKills, won: w.tally.callsWon, revived: w.tally.usedRevive, ambushT: w.ambushT, endless: w.endless };
  if (w.time < 1) say(`9 pm. ${STAGES[w.cfg.stage].name}.`);

  const bosses = (): void => {
    let key = '';
    for (const b of w.bosses) key += `${b.uid} `;
    if (key !== bossKey) {
      bossKey = key;
      const at = nightTime(w.clock, 30);
      for (const b of w.bosses) {
        if (known.bosses.has(b.uid)) continue;
        const name = ENEMIES[b.id].name;
        const hour = `${at.time.split(':')[0] ?? ''} ${at.half}`;
        say(w.endless ? `${name} is back for more.` : w.clock >= NIGHT ? `6 am. ${name} wants a word.` : at.time.startsWith('12') ? `Midnight. ${name} is on site.` : `${hour}. ${name} has turned up.`, 'loud');
      }
      const now = new Map(w.bosses.map((b) => [b.uid, b.id]));
      for (const [uid, id] of known.bosses) if (!now.has(uid) && w.tally.bossKills > known.bossKills) say(`${ENEMIES[id].name} has gone home.`, 'good');
      known.bossKills = w.tally.bossKills;
      known.bosses = now;
      bossUids = w.bosses.slice(0, BOSS_BARS).map((b) => b.uid);
      shape.bosses(w.bosses.slice(0, BOSS_BARS).map((b) => b.id));
    }
    for (let k = 0; k < bossUids.length; k++) {
      for (let i = 0; i < w.enemies.n; i++) if (w.enemies.uid[i] === bossUids[k]) { bossBars[k]?.((w.enemies.hp[i] ?? 0) / (w.enemies.maxHp[i] || 1)); break; }
    }
  };

  const call = (): void => {
    const c = w.call;
    if ((c?.id ?? null) !== callId) {
      if (callId) {
        const won = w.tally.callsWon > known.won;
        say(won ? CALLS[callId].won : CALLS[callId].lost, won ? 'good' : 'plain');
      }
      known.won = w.tally.callsWon;
      callId = c?.id ?? null;
      shape.call(callId);
    }
    callOn(c ? 'yes' : 'no');
    if (!c) { arrowShown('no'); return; }
    callLeft(String(Math.max(0, Math.ceil(c.left))));
    callHurry(c.left < 12 ? 'yes' : 'no');
    callBar(c.progress);
    // The camera looks down at 48 degrees, so distance up the screen is shortened by about a quarter.
    const dx = c.x - h.x;
    const dy = (c.y - h.y) * 0.74;
    const tall = form.value === 'tall';
    const flat = form.value === 'short';
    const seeY = tall ? 10 : 7;
    const seeX = Math.min(15, (tall ? 11 : 7.5) * (view.w / view.h));
    const away = Math.abs(dx) > seeX || Math.abs(dy) > seeY;
    arrowShown(away ? 'yes' : 'no');
    if (!away) return;
    arrowFar(`${Math.round(Math.hypot(dx, c.y - h.y))} m`);
    const hw = view.w / 2 - view.px * 3.2;
    // Clear of the clock and the notices above, and of the mask below.
    const top = Math.max(view.px * 5, view.h / 2 - view.px * (tall ? 19 : flat ? 6.6 : 12.5));
    const low = view.h / 2 - view.px * (tall ? 11 : flat ? 7.4 : 10.5);
    const k = Math.min(hw / Math.max(0.01, Math.abs(dx)), (dy < 0 ? top : low) / Math.max(0.01, Math.abs(dy)));
    arrow.style.transform = `translate(${(dx * k).toFixed(1)}px, ${(dy * k).toFixed(1)}px)`;
    arrowBelow(dy * k > view.px * 2 ? 'yes' : 'no');
    arrowTurn.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
  };

  const cover = (): void => {
    if (h.identity !== known.identity) { known.identity = h.identity; known.banked = 0; flipPop(); }
    if (h.identity === 'cover') {
      let n = 0;
      for (const p of w.powers) n += Math.floor(p.bank);
      mask('cover');
      maskHot(h.watched ? 'seen' : h.suspicion > 0.7 ? 'yes' : 'no');
      maskWord('Mask on');
      maskNote(h.watched ? 'A Spotter sees you' : 'Suspicion');
      suspicion(h.suspicion);
      if (n !== known.banked) { known.banked = n; bankPop(); }
      bank(String(n)); bankWord(n === 1 ? 'shot' : 'shots');
      return;
    }
    maskHot('no');
    const ready = h.coverCd <= 0 && h.stagger <= 0;
    if (ready && !known.ready) readyPop();
    known.ready = ready;
    mask(ready ? 'ready' : h.stagger > 0 ? 'blown' : 'wait');
    maskWord(ready ? 'Mask off' : h.stagger > 0 ? 'Cover blown' : 'Recharging');
    maskNote(ready ? 'Go into cover' : `Ready in ${Math.ceil(h.coverCd)} s`);
    maskFill(ready ? 1 : 1 - h.coverCd / Math.max(0.1, h.coverCdMax));
  };

  // The mask is worth explaining once there is somebody to hide from.
  let crowded = false;
  const hints = (): void => {
    const t = app.profile.value.tutorial;
    const keys = app.profile.value.settings.keys;
    const dev = app.device.value;
    const press = dev === 'touch' ? 'tap the badge' : `press ${dev === 'gamepad' ? 'A' : keyName(keys.mask[0] ?? 'Space')}`;
    let s = '';
    if (!t.moved && h.walked < 5) {
      s = dev === 'touch' ? `Drag on the ${app.profile.value.settings.leftHanded ? 'right' : 'left'} side to walk. Powers fire by themselves.`
        : `${dev === 'gamepad' ? 'Left stick' : (['up', 'left', 'down', 'right'] as const).map((a) => keyName(keys[a][0] ?? '')).join(' ')} to walk. Powers fire by themselves.`;
    } else if (!t.masked && w.tally.coverTime === 0) {
      crowded ||= w.time > 12 && (w.time > 75 || w.countNear(h.x, h.y, 6) >= 5);
      if (h.coverCd <= 0 && crowded) s = `Crowded? ${press.charAt(0).toUpperCase()}${press.slice(1)} to take the mask off. They will lose you.`;
    } else if (!t.revealed && w.tally.ambushes === 0) {
      if (h.identity === 'cover') s = `Walk into the crowd, then ${press} again. Everything goes off at once.`;
      else if (w.tally.blown > 0) s = 'That was too long. Mask up before suspicion fills.';
    }
    if (s) hint(s);
    hintOn(s ? 'yes' : 'no');
  };

  let id = 0;
  const frame = (now: number): void => {
    id = requestAnimationFrame(frame);
    const at = nightTime(w.clock, 5);
    clock(at.time); half(at.half);
    const k = Math.min(1, w.clock / NIGHT);
    night(k); nightMove(Math.round(k * 400));
    boss1(w.clock >= 300 ? 'yes' : 'no'); boss2(w.clock >= 600 ? 'yes' : 'no');

    hp(h.hp / w.stats.maxHp); hpGhost(h.hp / w.stats.maxHp);
    hpText(`${Math.ceil(h.hp)} / ${Math.round(w.stats.maxHp)}`);
    hpState(h.hp < w.stats.maxHp * 0.3 ? 'yes' : 'no');
    if (h.hp < known.hp - 0.5) hurtPop();
    known.hp = h.hp;
    lives(`+${w.revives}`); livesShown(String(w.revives));
    xp(h.xp / h.xpNext);
    level(String(h.level));
    if (h.level !== known.level) { known.level = h.level; levelPop(); }
    kills(int(w.tally.kills)); wages(int(w.tally.wages));

    cover(); bosses(); call(); hints();
    if (w.tally.blown !== known.blown) { known.blown = w.tally.blown; say('Cover blown.', 'loud'); }
    if (w.tally.usedRevive !== known.revived) { known.revived = w.tally.usedRevive; say('Back on your feet.', 'good'); }
    if (w.endless !== known.endless) { known.endless = w.endless; say('Overtime. Nobody asked you to.', 'loud'); }
    if (known.ambushT > 0 && w.ambushT <= 0 && w.ambushDealt >= 1) {
      receiptText(`Ambush ${int(w.ambushDealt)}`);
      receipt.animate([{ opacity: 0, transform: still() ? 'none' : 'translateY(1.2rem)' }, { opacity: 1, transform: 'none', offset: 0.1 }, { opacity: 1, transform: 'none', offset: 0.85 }, { opacity: 0, transform: 'none' }], { duration: 2400, easing: 'ease-out' });
    }
    known.ambushT = w.ambushT;
    showLine(now);
  };
  id = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(id);
}
