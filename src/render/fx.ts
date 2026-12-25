import { Group } from 'three';
import type { SimEvent } from '../sim/types';
import type { World } from '../sim/world';
import { EventView } from './fx/events';
import { GroundView } from './fx/ground';
import { Kitbag, type FxOptions, type Quality } from './fx/kitbag';
import { ThingsView } from './fx/things';
import type { LookOf } from './fx/bodies';

/**
 * Everything on screen that is not a figure, a prop or the ground: shots, pickups, allies, zones, warnings, bursts and numbers.
 * `enemyLook` lends it the enemy models for knock-outs; they are only read.
 */
export class FxView {
  readonly group = new Group();
  private readonly kit: Kitbag;
  private readonly things: ThingsView;
  private readonly ground = new GroundView();
  private readonly events: EventView;

  constructor(quality: Quality, enemyLook: LookOf) {
    this.kit = new Kitbag(quality, enemyLook);
    this.things = new ThingsView(quality);
    this.events = new EventView(this.kit, this.ground);
    this.events.tick(0);
    this.group.add(this.kit.group, this.things.group);
  }
  /** 0 to 1. Decays by itself. */
  get shake(): number {
    return this.kit.shake;
  }
  set shake(v: number) {
    this.kit.shake = v;
  }
  setOptions(o: FxOptions): void {
    Object.assign(this.kit.options, o);
    if (!o.damageNumbers) this.kit.numbers.clear();
  }
  handle(e: SimEvent, w: World): void {
    this.events.handle(e, w);
  }
  draw(w: World, alpha: number, dt: number): void {
    const k = this.kit;
    k.now.value += dt;
    const s = k.shake * Math.exp(-dt * 4.2) - dt * 0.05;
    k.shake = s > 0 ? s : 0;
    k.begin();
    this.ground.draw(k, w, alpha, dt);
    this.things.draw(k, w, alpha, dt);
    k.end(dt);
    this.events.tick(dt);
  }
  dispose(): void {
    this.kit.dispose();
    this.things.dispose();
  }
}
