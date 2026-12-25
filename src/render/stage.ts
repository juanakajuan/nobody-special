import { Group, Vector3, type Texture } from 'three';
import { CELL, PROPS, propsInCell, type PropPlacement, type StageDef } from '../sim/data/stages';
import type { PropId, StageId } from '../sim/types';
import type { LiveProp, World } from '../sim/world';
import { atmosphere } from './atmosphere';
import { propLooks } from './models/props';
import { City } from './stage/city';
import type { District } from './stage/district';
import { Ground, type Quality } from './stage/ground';
import { interchange } from './stage/interchange';
import { lanternRow } from './stage/lantern';
import { Life } from './stage/life';
import { Lights, type Flicker } from './stage/lights';
import { Hours } from './stage/moods';
import { haroldsPier } from './stage/pier';
import { Scenery } from './stage/scenery';
import { signSheet } from './stage/signs';
import { Toy } from './stage/toy';
import { meridianTowers } from './stage/towers';
import { Water } from './stage/water';
import { UnitBatch, type UnitLook } from './units';

const DISTRICTS: Readonly<Record<StageId, District>> = { lantern: lanternRow, interchange, towers: meridianTowers, pier: haroldsPier };

/** Where the hero should stand on the title screen, so that its low camera sees more of the place than the ground. */
export const TITLE_SPOT: Readonly<Record<StageId, { readonly x: number; readonly z: number }>> = {
  lantern: { x: 5, z: -17 }, interchange: { x: -17, z: 6 }, towers: { x: 0, z: -36 }, pier: { x: -20, z: -19 },
};

/** Light thrown by a prop: distance along its nose (+x) and front (+z), reach, strength, colour. */
type Glow = readonly [along: number, front: number, reach: number, strength: number, color: string, flicker?: Flicker];
const GLOWS: Readonly<Partial<Record<PropId, readonly Glow[]>>> = {
  stall: [[0, 1.3, 4.2, 0.7, '#ffb050', 'flame']],
  lamp: [[0, 0.2, 7.2, 1, '#ffb048', 'flame']],
  fountain: [[0, 0.4, 4.2, 0.45, '#66d0bd']],
  planter: [[0, 0.5, 2.6, 0.35, '#ffd58a']],
  vending: [[0, 1.0, 3.4, 0.7, '#ffe2a6']],
  car: [[3.4, 0, 3.6, 0.6, '#ffe2a6'], [-2.6, 0, 2.3, 0.45, '#ff6a2c']],
  van: [[3.9, 0, 4.0, 0.6, '#ffe2a6'], [-3.0, 0, 2.4, 0.45, '#ff6a2c']],
  bus: [[6.6, 0, 4.6, 0.6, '#ffe2a6'], [0, 0, 6.6, 0.55, '#ffcb70'], [-5.4, 0, 2.8, 0.45, '#ff6a2c']],
  barrier_block: [[0, 0.3, 2.8, 0.55, '#ffab38', 'beacon']],
  tollbooth: [[0, 0.8, 5.0, 0.75, '#ffcb70']],
  desk: [[0, 0.9, 2.8, 0.5, '#a6f0dc']],
  copier: [[0, 0.7, 2.6, 0.5, '#b8ffdc', 'fault']],
  cooler: [[0, 0.3, 1.9, 0.35, '#8ad8ee']],
  skylight: [[0, 0.2, 6.4, 0.85, '#ffd07a']],
  antenna: [[0, 0, 4.2, 0.5, '#ff8a4a', 'beacon']],
  helipad_light: [[0, 0, 2.2, 0.55, '#8dffc0']],
  ticketbooth: [[0, 1.0, 5.0, 0.8, '#ffd07a']],
  popcorn: [[0, 0.6, 4.0, 0.75, '#ffd880']],
  striker: [[0, 0.8, 3.6, 0.55, '#ffd07a']],
  rowboat: [[-1.3, 0, 2.6, 0.4, '#ffd07a', 'flame']],
  stringpole: [[0, 0.2, 5.2, 0.7, '#ffc07a']],
  teacupride: [[0, 0, 5.6, 0.6, '#ffcf8a']],
  prizewall: [[0, 1.2, 4.4, 0.7, '#ffd890']],
};
/** Props that look the same from both ends but have one good side, which should face the camera. */
const SHOW_FRONT: ReadonlySet<PropId> = new Set<PropId>(['stall', 'bench', 'vending', 'roadsign', 'tollbooth', 'desk', 'copier', 'cooler', 'aircon', 'skylight', 'ticketbooth', 'popcorn', 'striker', 'prizewall', 'antenna', 'planter', 'crates', 'lamp']);
const VEHICLES: ReadonlySet<PropId> = new Set<PropId>(['car', 'van', 'bus']);
/** Second versions, drawn instead of the first for about half of them. */
const SECOND: Readonly<Partial<Record<PropId, string>>> = { car: 'car:b', stall: 'stall:b' };

let looks: Record<string, UnitLook> | null = null;

interface Standing extends PropPlacement { readonly shake: number }
interface Placed { readonly prop: Standing; readonly batch: UnitBatch; readonly face: number }

/** Everything in the world that is not a character or an effect. */
export class StageView {
  readonly group = new Group();
  private readonly district: District;
  private readonly hours: Hours;
  private readonly signs: Texture = signSheet();
  private readonly ground: Ground;
  private readonly scenery: Scenery;
  private readonly city: City | null;
  private readonly water: Water | null;
  private readonly life: Life | null;
  private readonly lights = new Lights();
  private readonly batches = new Map<string, UnitBatch>();
  private readonly placed: Placed[] = [];
  private readonly centre = new Vector3();
  private shown: World | null | undefined = undefined;
  private version = -1;
  private cellX = NaN;
  private cellZ = NaN;
  private wobbling = false;

  constructor(private readonly stage: StageDef, quality: Quality) {
    this.district = DISTRICTS[stage.id];
    this.hours = new Hours(stage.id);
    this.ground = new Ground(stage, quality, this.hours, this.signs);
    const k = new Toy();
    this.district.build(k);
    this.scenery = new Scenery(k.build(), this.district.scenery, this.hours, this.signs);
    this.city = this.district.city ? new City(this.district.city, this.hours) : null;
    this.water = this.district.water ? new Water(this.district.water, this.hours) : null;
    this.life = quality === 'low' ? null : new Life(this.district.life, this.hours, this.ground.uRain);
    this.group.add(this.ground.mesh, this.scenery.mesh);
    for (const part of [this.city, this.water, this.life]) if (part) this.group.add(part.mesh);

    looks ??= propLooks();
    for (const [id] of stage.props) {
      for (const key of [id, SECOND[id]]) {
        if (key === undefined) continue;
        const b = new UnitBatch(looks[key], 48, { shadow: quality !== 'low' && !PROPS[id].flat });
        this.batches.set(key, b);
        this.group.add(b.group);
      }
    }
  }

  /** `world` is null behind the menus. (x, z) is the hero, `clock` runs from 0 to 900. */
  update(world: World | null, x: number, z: number, clock: number, _dt: number): void {
    const time = atmosphere.uTime.value;
    this.centre.set(x, 0, z);
    this.hours.set(clock);
    this.ground.follow(x, z);
    this.ground.uRain.value = this.district.rain?.(clock) ?? 0;
    this.scenery.follow(this.centre);
    this.city?.follow(this.centre);
    this.water?.follow(x);
    this.life?.follow(this.centre);

    const cx = Math.round(x / CELL);
    const cz = Math.round(z / CELL);
    const version = world?.propsVersion ?? 0;
    if (world !== this.shown || version !== this.version || cx !== this.cellX || cz !== this.cellZ) {
      this.shown = world; this.version = version; this.cellX = cx; this.cellZ = cz;
      this.place(world, x, z);
      this.push(time);
    } else {
      let shaking = false;
      for (const p of this.placed) if (p.prop.shake > 0) { shaking = true; break; }
      if (shaking || this.wobbling) this.push(time);
      this.wobbling = shaking;
    }
    this.lights.update(x, z, time, this.hours.lamps, this.ground.poolAt, this.ground.poolColor);
  }

  dispose(): void {
    this.lights.clear();
    for (const b of this.batches.values()) b.dispose();
    for (const part of [this.ground, this.scenery, this.city, this.water, this.life]) part?.dispose();
    this.signs.dispose();
    this.group.clear();
  }

  /** Lists the props near the hero again, and every light. */
  private place(world: World | null, x: number, z: number): void {
    this.placed.length = 0;
    this.lights.begin();
    if (world) for (const p of world.liveProps()) this.stand(p);
    const found: PropPlacement[] = [];
    const seed = world?.cfg.seed ?? 7;
    for (let j = this.cellZ - 3; j <= this.cellZ + 3; j++) for (let i = this.cellX - 4; i <= this.cellX + 4; i++) propsInCell(this.stage, seed, i, j, found);
    // The world only knows about things you can bump into. The rest is only here.
    for (const p of found) if (!world || PROPS[p.prop].flat) this.stand({ ...p, shake: 0 });
    this.district.lights(x, z, (lx, lz, r, s, c, f) => this.lights.add(lx, lz, r, s, c, f));
  }

  private stand(p: Standing | LiveProp): void {
    const second = SECOND[p.prop];
    const batch = this.batches.get(second !== undefined && p.key % 7 < 3 ? second : p.prop);
    if (!batch) return;
    let turns: number = p.rot;
    // Half a turn never changes the collision box, so each prop may show its better side.
    if (SHOW_FRONT.has(p.prop)) turns = p.rot % 2 === 0 ? 0 : p.rot;
    // Traffic keeps left.
    if (VEHICLES.has(p.prop) && p.rot % 2 === 1) turns = p.x < 0 ? 3 : 1;
    const face = (turns * Math.PI) / 2;
    this.placed.push({ prop: p, batch, face });
    const c = Math.cos(face); const s = Math.sin(face);
    for (const [nose, front, reach, strength, color, flicker] of GLOWS[p.prop] ?? []) {
      this.lights.add(p.x + c * nose - s * front, p.y + s * nose + c * front, reach, strength, color, flicker);
    }
  }

  private push(time: number): void {
    for (const b of this.batches.values()) b.begin();
    for (const { prop, batch, face } of this.placed) {
      const k = prop.shake;
      batch.push(prop.x, 0, prop.y, face + Math.sin(time * 52 + prop.x) * 0.07 * k, 0, 0, 0, 1 + 0.03 * k, k * 0.55);
    }
    for (const b of this.batches.values()) b.end();
  }
}
