import { batch, signal } from '@preact/signals';
import { AudioDirector } from '../audio';
import { defaultSettings, newProfile, exportCode, importCode, loadProfile, saveProfile, type Action, type Profile, type Settings } from '../meta/profile';
import { dailyConfig, heroesOpen, recordRun, runConfig, stagesOpen, topRank } from '../meta/record';
import { SHOP, SHOP_IDS, shopPrice, type ShopId } from '../meta/shop';
import { form } from '../ui/viewport';
import { enemyLook, GameView, type Tier } from '../render/view';
import { heroLook } from '../render/models/heroes';
import { portrait } from '../render/portraits';
import { ENEMY_IDS, HERO_IDS } from '../sim/types';
import { NIGHT, STEP, World, type Input, type RunConfig } from '../sim/world';
import type { App, Nav, RunOutcome, Screen, Selection, UiSound } from './api';
import { InputHub } from './input';

/** Owns the loop and the save. The interface talks to this and nothing else. */
export class Game implements App {
  readonly screen = signal<Screen>('title');
  readonly profile = signal<Profile>(loadProfile());
  readonly selection = signal<Selection>({ hero: 'courier', stage: 'lantern', rank: 0 });
  readonly world = signal<World | null>(null);
  readonly beat = signal(0);
  readonly dawn = signal(false);
  readonly paused = signal(false);
  readonly outcome = signal<RunOutcome | null>(null);
  readonly fps = signal(60);
  readonly canSave = signal(true);
  private readonly input: InputHub;
  private readonly view: GameView;
  private readonly audio = new AudioDirector();
  private readonly intent: Input = { mx: 0, my: 0, mask: false };
  private acc = 0;
  private last = 0;
  private time = 0;
  /** Hit-stop: the world holds still for a few hundredths on the biggest moments. */
  private freeze = 0;
  private slow = 0;
  private lastPhase = '';
  private wonOnce = false;
  private cats = 0;
  private recorded = false;
  private lastCfg: RunConfig | null = null;
  private frames = 0;
  private frameTime = 0;
  private slowFrames = 0;
  private goodFrames = 0;
  private firstSlow = 0;
  private capped = false;
  private raised = -99;
  private endT = 0;
  private settled = false;
  private tier: Tier;

  constructor(canvas: HTMLCanvasElement) {
    const p = this.profile.value;
    const s = p.settings;
    this.selection.value = this.legal(p.last);
    this.input = new InputHub(() => this.profile.value.settings.keys, () => this.playing(), () => { this.paused.value = true; });
    this.tier = this.pickTier(s);
    this.view = new GameView(canvas, s, this.tier);
    this.audio.setVolumes(s.master, s.music, s.sfx);
    this.canSave.value = saveProfile(p);
    const fit = (): void => {
      this.view.resize(innerWidth, innerHeight);
      if (this.world.value) this.world.value.sight = this.view.sight();
    };
    addEventListener('resize', fit);
    fit();
    const wake = (): void => this.audio.unlock();
    for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(ev, wake, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.save(true);
        this.input.release();
        if (this.playing()) this.paused.value = true;
      }
      if (this.profile.value.settings.muteHidden) this.audio.suspend(document.hidden);
    });
    addEventListener('pagehide', () => this.save(true));
    addEventListener('blur', () => { if (this.playing()) this.paused.value = true; });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.playing()) this.paused.value = true; });
    this.audio.music('title');
    requestAnimationFrame((t) => { this.last = t; this.frame(t); });
  }
  get device(): App['device'] {
    return this.input.device;
  }

  private playing(): boolean {
    return this.screen.value === 'run' && !this.paused.value && this.outcome.value === null && this.world.value?.phase === 'play';
  }
  private legal(s: Selection): Selection {
    const p = this.profile.value;
    const heroes = heroesOpen(p);
    const stages = stagesOpen(p);
    const stage = stages.includes(s.stage) ? s.stage : 'lantern';
    return { hero: heroes.includes(s.hero) ? s.hero : 'courier', stage, rank: Math.max(0, Math.min(topRank(p, stage), s.rank)) };
  }
  private pickTier(s: Settings): Tier {
    if (s.quality !== 'auto') return s.quality;
    const phone = matchMedia('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency || 4;
    return phone ? (cores >= 6 ? 'medium' : 'low') : cores >= 6 ? 'high' : 'medium';
  }

  // ---- frame ---------------------------------------------------------------

  private readonly frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const real = Math.min(0.25, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (document.hidden) return;
    const dt = Math.min(0.1, real);
    this.time += dt;
    this.input.poll(dt);
    this.measure(real);
    const w = this.world.value;
    if (this.screen.value === 'run' && w) {
      const running = !this.paused.value && w.phase === 'play' && this.outcome.value === null;
      let alpha = 1;
      if (running) {
        if (this.freeze > 0) this.freeze -= dt;
        else {
          this.slow = Math.max(0, this.slow - dt);
          this.acc += dt * this.profile.value.settings.assistSpeed * (this.slow > 0 ? 0.35 : 1);
          // On a machine that cannot keep up, slow down rather than spiral.
          if (this.acc > STEP * 5) this.acc = STEP * 5;
          while (this.acc >= STEP && w.phase === 'play') {
            this.acc -= STEP;
            this.input.read(this.intent);
            w.step(this.intent);
            this.drain(w);
          }
        }
        alpha = this.acc / STEP;
      }
      this.watchPhase(w);
      // The night is decided. Let whoever fell finish falling before any paper goes on top.
      const ending = !this.paused.value && this.outcome.value === null && (w.phase === 'lost' || (w.phase === 'won' && !this.dawn.value));
      if (ending) {
        this.endT += dt;
        if (this.endT > 2.4 && w.phase === 'won') this.dawn.value = true;
      }
      this.view.draw(w, alpha, running ? dt : ending ? dt : 0, this.time);
      this.audio.frame(w, dt, this.paused.value);
      return;
    }
    const s = this.screen.value;
    const sel = this.selection.value;
    const masked = s === 'select' ? Math.floor(this.time / 4) % 2 === 0 : Math.floor(this.time / 7) % 2 === 1;
    this.view.drawMenu(sel.hero, sel.stage, masked, 235, dt, this.time, s === 'title', form.value === 'short');
    this.audio.frame(null, dt, false);
  };

  private drain(w: World): void {
    for (const e of w.events) {
      this.view.handle(e, w);
      this.audio.handle(e, w);
      const s = this.profile.value.settings;
      const buzz = s.vibration;
      if (e.t === 'mask' && e.to === 'masked') {
        if (!e.blown) { this.freeze = 0.07; this.slow = Math.min(0.22, 0.08 + e.banked * 0.006); if (buzz) this.input.rumble(0.9, 180); }
        else if (buzz) this.input.rumble(0.5, 120);
        this.teach({ masked: true, revealed: !e.blown || this.profile.value.tutorial.revealed });
      } else if (e.t === 'mask') this.teach({ masked: true });
      else if (e.t === 'heroHurt' && buzz) this.input.rumble(0.45, 90);
      else if (e.t === 'bossDown') { this.freeze = 0.12; this.slow = e.final ? 1.2 : 0.6; if (buzz) this.input.rumble(1, 400); }
      else if (e.t === 'revive') this.slow = 0.6;
      else if (e.t === 'call' && e.phase === 'won' && e.call === 'cattree') this.cats++;
    }
    w.events.length = 0;
    const t = this.profile.value.tutorial;
    if (!t.moved && w.hero.walked > 4) this.teach({ moved: true });
  }
  private teach(patch: Partial<Profile['tutorial']>): void {
    const t = this.profile.value.tutorial;
    if ((Object.keys(patch) as (keyof Profile['tutorial'])[]).every((k) => t[k] === patch[k])) return;
    this.edit((p) => { p.tutorial = { ...p.tutorial, ...patch }; });
  }
  private watchPhase(w: World): void {
    if (w.phase === this.lastPhase) return;
    this.lastPhase = w.phase;
    this.beat.value++;
    if (w.phase !== 'play') this.input.settle();
    this.endT = 0;
    this.dawn.value = false;
    if (w.phase === 'won') { this.wonOnce = true; this.save(); this.audio.music('won', w.cfg.stage); }
    if (w.phase === 'lost') { this.audio.music('lost', w.cfg.stage); setTimeout(() => { if (this.world.value === w) this.finish(w); }, 1300); }
  }
  /** Lowers resolution, then detail, when 'auto' cannot hold a steady rate. */
  private measure(real: number): void {
    this.frames++;
    this.frameTime += real;
    if (this.frameTime < 0.5) return;
    const fps = this.frames / this.frameTime;
    this.fps.value = Math.round(fps);
    this.frames = 0; this.frameTime = 0;
    if (this.profile.value.settings.quality !== 'auto' || this.screen.value !== 'run' || this.paused.value) return;
    if (fps < (this.capped ? 26 : 50)) { this.slowFrames++; this.goodFrames = 0; } else { this.goodFrames++; this.slowFrames = 0; }
    // Twenty good seconds earn some sharpness back, unless that was tried and did not last.
    if (this.goodFrames >= 40 && this.view.dynamicScale < 1 && !this.settled) {
      this.goodFrames = 0;
      this.raised = this.time;
      this.view.dynamicScale = Math.min(1, this.view.dynamicScale + 0.15);
      this.view.resize(innerWidth, innerHeight);
    }
    if (this.slowFrames < 4) return;
    this.slowFrames = 0;
    if (this.time - this.raised < 30) this.settled = true;
    if (this.view.dynamicScale === 1) this.firstSlow = fps;
    else if (this.view.dynamicScale <= 0.7 && Math.abs(fps - 30) < 1.5 && Math.abs(this.firstSlow - 30) < 1.5) {
      // Half the pixels and still exactly 30: the browser is holding it there to save power, so blurring the picture gains nothing.
      this.capped = true;
      this.view.dynamicScale = 1;
      this.view.resize(innerWidth, innerHeight);
      return;
    }
    if (this.view.dynamicScale > 0.7) { this.view.dynamicScale -= 0.15; this.view.resize(innerWidth, innerHeight); }
    else if (this.tier !== 'low') { this.tier = this.tier === 'high' ? 'medium' : 'low'; this.view.dynamicScale = 0.85; this.view.setTier(this.tier); }
  }

  // ---- runs ----------------------------------------------------------------

  startRun(): void {
    const s = this.legal(this.selection.value);
    this.selection.value = s;
    this.edit((p) => { p.last = s; });
    this.begin(runConfig(this.profile.value, s.hero, s.stage, s.rank, (Math.random() * 2 ** 32) >>> 0));
  }
  startDaily(): void {
    this.begin(dailyConfig(Date.now()));
  }
  private begin(cfg: RunConfig): void {
    const w = new World({ ...cfg, assist: this.profile.value.settings.assistDamage });
    w.sight = this.view.sight();
    this.lastCfg = cfg;
    // A new night is the moment to try more detail again: the change is hidden by the cut.
    if (this.profile.value.settings.quality === 'auto' && this.tier !== this.pickTier(this.profile.value.settings) && !this.settled && this.view.dynamicScale === 1 && this.goodFrames >= 40) {
      this.tier = this.pickTier(this.profile.value.settings);
      this.view.setTier(this.tier);
      this.raised = this.time;
    }
    this.acc = 0; this.freeze = 0; this.slow = 0; this.lastPhase = 'play';
    this.wonOnce = false; this.cats = 0; this.recorded = false;
    this.input.release();
    this.view.reset(w);
    this.view.warm(w);
    this.audio.music('run', cfg.stage);
    batch(() => {
      this.outcome.value = null;
      this.paused.value = false;
      this.world.value = w;
      this.screen.value = 'run';
      this.beat.value++;
    });
  }
  keepGoing(): void {
    const w = this.world.value;
    if (!w || w.phase !== 'won') return;
    w.goEndless();
    this.audio.music('run', w.cfg.stage);
    this.lastPhase = 'play';
    this.beat.value++;
  }
  endRun(): void {
    const w = this.world.value;
    if (w) this.finish(w);
  }
  private finish(w: World): void {
    if (this.recorded) return;
    this.recorded = true;
    let reward: RunOutcome['reward'] | null = null;
    this.edit((p) => { reward = recordRun(p, w, this.wonOnce, this.cats, Date.now()); });
    if (!reward) return;
    const done: RunOutcome = { world: w, won: w.phase === 'won', wonOnce: this.wonOnce, reward };
    batch(() => { this.paused.value = false; this.outcome.value = done; this.beat.value++; });
  }
  leaveRun(to: Screen): void {
    batch(() => {
      this.outcome.value = null;
      this.world.value = null;
      this.paused.value = false;
      this.screen.value = to;
      this.selection.value = this.legal(this.selection.value);
    });
    this.audio.music('title');
  }
  retry(): void {
    const c = this.lastCfg;
    if (!c) return;
    if (c.daily) this.startDaily();
    else this.begin(runConfig(this.profile.value, c.hero, c.stage, c.rank, (Math.random() * 2 ** 32) >>> 0));
  }
  touched(): void {
    const w = this.world.value;
    if (w) { this.drain(w); this.lastPhase = w.phase; }
    this.beat.value++;
  }

  // ---- save ----------------------------------------------------------------

  /** Changes the profile, saves it, and tells the interface. */
  private edit(f: (p: Profile) => void): void {
    const p = structuredClone(this.profile.value);
    f(p);
    this.profile.value = p;
    this.save();
  }
  /**
   * Writes the save. A night still going counts as it stands once it is won, or when the page is being put away,
   * so closing the tab never costs you a win. Finishing the night normally writes over that with the final figures.
   */
  private save(leaving = false): void {
    const w = this.world.value;
    let p = this.profile.value;
    if (w && !this.recorded && (this.wonOnce || (leaving && w.time > 20))) {
      p = structuredClone(p);
      recordRun(p, w, this.wonOnce, this.cats, Date.now());
    }
    this.canSave.value = saveProfile(p);
  }
  buy(id: ShopId): boolean {
    const p = this.profile.value;
    const have = p.shop[id] ?? 0;
    const price = shopPrice(SHOP[id], have);
    if (have >= SHOP[id].max || p.wages < price) return false;
    this.edit((q) => { q.wages -= price; q.shop[id] = have + 1; });
    return true;
  }
  refund(): void {
    this.edit((p) => {
      for (const id of SHOP_IDS) for (let k = 0; k < (p.shop[id] ?? 0); k++) p.wages += shopPrice(SHOP[id], k);
      p.shop = {};
    });
  }
  clearFresh(): void {
    if (this.profile.value.fresh.length) this.edit((p) => { p.fresh = []; });
  }
  setSettings(patch: Partial<Settings>): void {
    this.edit((p) => { p.settings = { ...p.settings, ...patch }; });
    const s = this.profile.value.settings;
    if (this.world.value) this.world.value.assist = s.assistDamage;
    this.audio.setVolumes(s.master, s.music, s.sfx);
    if (patch.quality !== undefined) { this.view.dynamicScale = 1; this.tier = this.pickTier(s); this.view.setTier(this.tier); }
    this.view.apply(s);
  }
  rebind(action: Action, code: string): void {
    if (code === 'Escape' && action !== 'pause') return;
    this.edit((p) => {
      // A key does one thing. Taking it from another action leaves that action its other key, or this one's old key.
      const k = p.settings.keys;
      const old = k[action][0] ?? code;
      const usual = defaultSettings().keys;
      k[action] = [code, ...k[action].slice(1).filter((c) => c !== code)];
      for (const a of Object.keys(k) as Action[]) {
        if (a === action || !k[a].includes(code)) continue;
        const rest = k[a].filter((c) => c !== code);
        // Escape only ever pauses, so it is never handed on.
        const taken = Object.values(k).flat();
        const free = [old, ...usual[a], 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'].find((c) => c !== 'Escape' && c !== code && (c === old || !taken.includes(c)));
        k[a] = rest.length ? rest : [free ?? 'KeyL'];
      }
    });
  }
  exportSave(): string {
    return exportCode(this.profile.value);
  }
  importSave(code: string): boolean {
    const p = importCode(code);
    if (!p) return false;
    this.replace(p);
    return true;
  }
  resetSave(): void {
    const p = newProfile();
    p.settings = this.profile.value.settings;
    this.replace(p);
  }
  private replace(p: Profile): void {
    this.profile.value = p;
    this.canSave.value = saveProfile(p);
    this.setSettings({});
    this.selection.value = this.legal(p.last);
  }

  // ---- small things --------------------------------------------------------

  portrait(kind: 'hero' | 'cover' | 'enemy', id: string): string {
    const enemy = ENEMY_IDS.find((e) => e === id);
    const hero = HERO_IDS.find((h) => h === id);
    if (kind === 'enemy') return enemy ? portrait(`enemy:${enemy}`, enemyLook(enemy), false) : '';
    return hero ? portrait(`${kind}:${hero}`, heroLook(`${hero}:${kind === 'hero' ? 'masked' : 'cover'}`), true) : '';
  }
  sound(name: UiSound): void {
    this.audio.ui(name);
  }
  onNav(f: (n: Nav) => void): () => void {
    return this.input.onNav(f);
  }
  toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  }
  touchMove(x: number, y: number): void {
    this.input.setTouch(x, y);
  }
  touchMask(): void {
    this.input.queueMask();
  }
  /** Night length, for anything that needs it without importing the simulation. */
  readonly night = NIGHT;
}
