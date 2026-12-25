import type { ReadonlySignal, Signal } from '@preact/signals';
import type { MilestoneId } from '../meta/milestones';
import type { Action, Profile, Settings } from '../meta/profile';
import type { RunReward } from '../meta/record';
import type { ShopId } from '../meta/shop';
import type { HeroId, StageId } from '../sim/types';
import type { World } from '../sim/world';

/** Which menu is up. `run` means a night is in progress (the overlay for it depends on `world.phase`). */
export type Screen = 'title' | 'select' | 'flat' | 'milestones' | 'codex' | 'records' | 'settings' | 'credits' | 'run';

export interface Selection { hero: HeroId; stage: StageId; rank: number }

export interface RunOutcome {
  readonly world: World;
  readonly won: boolean;
  /** Beat the villain at some point, even if an endless stretch ended badly. */
  readonly wonOnce: boolean;
  readonly reward: RunReward;
}

/** The kind of input used last. Decides which button prompts are shown. */
export type Device = 'keyboard' | 'gamepad' | 'touch';

/** Semantic navigation for menus, from keyboard, gamepad or both. Mouse and touch use the DOM directly. */
export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'tabLeft' | 'tabRight' | 'alt1' | 'alt2';

/** Everything the interface may do. The interface never touches the renderer, audio engine or storage directly. */
export interface App {
  readonly screen: Signal<Screen>;
  readonly profile: ReadonlySignal<Profile>;
  readonly selection: Signal<Selection>;
  readonly device: ReadonlySignal<Device>;
  /** The live run. The object is mutated 60 times a second and is NOT reactive. */
  readonly world: ReadonlySignal<World | null>;
  /** Changes whenever `world.phase` or the open draft, favour or chest changes. Read it to re-render overlays. */
  readonly beat: ReadonlySignal<number>;
  /** After a win: the villain has finished falling and the dawn sheet may come up. */
  readonly dawn: ReadonlySignal<boolean>;
  readonly paused: Signal<boolean>;
  /** Set when a night ends and the clock-out sheet should show. In a win this is null until the player goes home. */
  readonly outcome: ReadonlySignal<RunOutcome | null>;
  readonly fps: ReadonlySignal<number>;
  /** False when the browser refuses to store saves. */
  readonly canSave: ReadonlySignal<boolean>;

  startRun(): void;
  startDaily(): void;
  /** After a win: keep going. */
  keepGoing(): void;
  /** After a win, or from the pause menu: end the night and show the clock-out sheet. */
  endRun(): void;
  /** From the clock-out sheet. */
  leaveRun(to: Screen): void;
  retry(): void;
  /** Call after any choice made through `world.choose`, `reroll`, `banish`, `skip`, `chooseFavour`, `closeChest`. */
  touched(): void;

  buy(id: ShopId): boolean;
  /** Full refund of everything bought. */
  refund(): void;
  clearFresh(): void;
  setSettings(patch: Partial<Settings>): void;
  rebind(action: Action, code: string): void;
  exportSave(): string;
  importSave(code: string): boolean;
  resetSave(): void;

  /** Transparent PNG data URL of a model in its hero pose, rendered once and cached. */
  portrait(kind: 'hero' | 'cover' | 'enemy', id: string): string;
  /** Interface sounds. */
  sound(name: UiSound): void;
  /** Subscribe to menu navigation. Returns the unsubscribe function. */
  onNav(f: (n: Nav) => void): () => void;
  toggleFullscreen(): void;
  /** For the on-screen touch controls: movement vector length 0..1, and the mask button. */
  touchMove(x: number, y: number): void;
  touchMask(): void;
}
export type UiSound = 'move' | 'click' | 'confirm' | 'back' | 'buy' | 'deny' | 'card' | 'reroll' | 'stamp' | 'open';
export type { MilestoneId };
