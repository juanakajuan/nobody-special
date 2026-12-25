import { signal } from '@preact/signals';
import type { Action, Settings } from '../meta/profile';
import type { Input } from '../sim/world';
import type { Device, Nav } from './api';

const DEAD = 0.22;

/** Keyboard, gamepad and touch, folded into one movement vector, one button and menu navigation. */
export class InputHub {
  readonly device = signal<Device>(matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard');
  private readonly down = new Set<string>();
  private readonly listeners = new Set<(n: Nav) => void>();
  private maskQueued = false;
  private touch = { x: 0, y: 0 };
  private padWas: boolean[] = [];
  private padAxis = { x: 0, y: 0 };
  private repeat = 0;
  private padIndex = -1;
  /** Held since before the menu came up. Their repeats must not steer it. */
  private readonly held = new Set<string>();
  /** While set, the next key goes here instead of the game (for rebinding). */
  capture: ((code: string) => void) | null = null;

  constructor(private readonly keys: () => Settings['keys'], private readonly inRun: () => boolean, private readonly onPause: () => void) {
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => { this.down.delete(e.code); this.held.delete(e.code); });
    addEventListener('blur', () => this.release());
    addEventListener('pointerdown', (e) => { this.device.value = e.pointerType === 'mouse' ? 'keyboard' : 'touch'; }, { passive: true, capture: true });
  }
  /** Forget taps and the stick, but not keys still held: you keep walking after picking a card. */
  settle(): void {
    for (const k of this.down) this.held.add(k);
    this.touch = { x: 0, y: 0 };
    this.maskQueued = false;
  }
  release(): void {
    this.down.clear();
    this.held.clear();
    this.touch = { x: 0, y: 0 };
    this.maskQueued = false;
  }
  onNav(f: (n: Nav) => void): () => void {
    this.listeners.add(f);
    return () => { this.listeners.delete(f); };
  }
  private nav(n: Nav): void {
    for (const f of [...this.listeners]) f(n);
  }
  private is(a: Action, code: string): boolean {
    return this.keys()[a].includes(code);
  }

  private key(e: KeyboardEvent): void {
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (this.capture) {
      e.preventDefault();
      const f = this.capture;
      this.capture = null;
      f(e.code);
      return;
    }
    const typing = e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== 'range' && e.target.type !== 'checkbox');
    if (typing && e.code !== 'Escape') return;
    this.device.value = 'keyboard';
    this.down.add(e.code);
    if (this.inRun()) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat && this.is('mask', e.code)) this.maskQueued = true;
      if (!e.repeat && this.is('pause', e.code)) this.onPause();
      return;
    }
    const map: Partial<Record<string, Nav>> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'tabLeft', KeyE: 'tabRight', KeyR: 'alt1', KeyX: 'alt2',
    };
    const n = map[e.code] ?? (!e.repeat && this.is('pause', e.code) ? 'back' : undefined);
    if (!n || (e.repeat && this.held.has(e.code))) return;
    // A focused slider keeps its own left and right keys.
    if (e.target instanceof HTMLInputElement && e.target.type === 'range' && (n === 'left' || n === 'right') && e.code.startsWith('Arrow')) return;
    if (e.repeat && (n === 'ok' || n === 'back')) return;
    e.preventDefault();
    this.nav(n);
  }

  /** The pad in use: whichever was touched last, so a second one left plugged in does not get in the way. */
  private pad(): Gamepad | undefined {
    const all = (navigator.getGamepads?.() ?? []).filter((p): p is Gamepad => p !== null && p.connected);
    const now = all.find((p) => p.index === this.padIndex);
    const busy = (p: Gamepad): boolean => p.buttons.some((b) => b.pressed) || Math.hypot(p.axes[0] ?? 0, p.axes[1] ?? 0) > 0.5;
    if (now && busy(now)) return now;
    const other = all.find((p) => p !== now && busy(p));
    if (other) { this.padIndex = other.index; this.padWas = []; return other; }
    return now ?? all[0];
  }
  /** Reads the gamepad. Call once per frame. */
  poll(dt: number): void {
    const pad = this.pad();
    if (!pad) { this.padAxis = { x: 0, y: 0 }; return; }
    const b = pad.buttons.map((x) => x.pressed);
    const hit = (i: number): boolean => (b[i] ?? false) && !(this.padWas[i] ?? false);
    let x = pad.axes[0] ?? 0;
    let y = pad.axes[1] ?? 0;
    if (b[14]) x = -1; if (b[15]) x = 1; if (b[12]) y = -1; if (b[13]) y = 1;
    const l = Math.hypot(x, y);
    const k = l < DEAD ? 0 : Math.min(1, (l - DEAD) / (0.95 - DEAD)) / l;
    this.padAxis = { x: x * k, y: y * k };
    if (l > DEAD || b.some(Boolean)) this.device.value = 'gamepad';
    if (this.inRun()) {
      if (hit(0) || hit(2) || hit(7) || hit(5)) this.maskQueued = true;
      if (hit(9)) this.onPause();
    } else {
      this.repeat -= dt;
      const dir: Nav | null = l < 0.55 ? null : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down';
      if (!dir) this.repeat = 0;
      else if (this.repeat <= 0) { this.nav(dir); this.repeat = this.repeat < -0.5 ? 0.16 : 0.26; }
      if (hit(0)) this.nav('ok');
      if (hit(1)) this.nav('back');
      if (hit(4)) this.nav('tabLeft');
      if (hit(5)) this.nav('tabRight');
      if (hit(3)) this.nav('alt1');
      if (hit(2)) this.nav('alt2');
      if (hit(9)) this.nav('back');
    }
    this.padWas = b;
  }
  rumble(strong: number, ms: number): void {
    if (this.device.value === 'gamepad') {
      const pad = this.pad();
      void pad?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 }).catch(() => undefined);
    } else if (this.device.value === 'touch' && 'vibrate' in navigator) navigator.vibrate(Math.round(ms * Math.min(1, strong + 0.2) * 0.5));
  }
  setTouch(x: number, y: number): void {
    this.touch.x = x; this.touch.y = y;
  }
  queueMask(): void {
    this.maskQueued = true;
  }
  /** Movement and button for the next simulation step. The press is handed out once. */
  read(out: Input): void {
    const k = this.keys();
    const on = (a: Action): number => (k[a].some((c) => this.down.has(c)) ? 1 : 0);
    let x = on('right') - on('left');
    let y = on('down') - on('up');
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    if (!x && !y) { x = this.padAxis.x || this.touch.x; y = this.padAxis.y || this.touch.y; }
    out.mx = x; out.my = y;
    out.mask = this.maskQueued;
    this.maskQueued = false;
  }
}
