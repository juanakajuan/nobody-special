/**
 * Shared vocabulary for the whole game. The simulation (src/sim) is pure TypeScript: no DOM, no three.js,
 * no Math.random. Rendering, audio and UI only read `World` and drain `world.events`.
 *
 * Space: metres on a flat plane. +x is east (screen right), +y is SOUTH (towards the camera).
 * The renderer maps sim (x, y) to three.js (x, 0, z=y). Angles are atan2(dy, dx).
 */

export const HERO_IDS = [
  'courier', 'electrician', 'nurse', 'crossing', 'florist',
  'crane', 'librarian', 'teacher', 'stargazer', 'cat',
] as const;
export type HeroId = (typeof HERO_IDS)[number];

export const STAGE_IDS = ['lantern', 'interchange', 'towers', 'pier'] as const;
export type StageId = (typeof STAGE_IDS)[number];

export const POWER_IDS = [
  'slipstream', 'arcflash', 'heartbeat', 'stopsign', 'creepers', 'cartoss', 'quiet', 'substitute', 'orbit', 'claws',
  'heatvision', 'coldsnap', 'discs', 'clothesline', 'fallingstar', 'forcefield', 'sidekick', 'longshadow',
  'haymaker', 'junkyard', 'extra', 'umbrella',
] as const;
export type PowerId = (typeof POWER_IDS)[number];

export const GEAR_IDS = [
  'thermos', 'glasses', 'boots', 'gym', 'cord', 'rubberbands', 'bigcoat', 'lunchbox', 'firstaid',
  'magnet', 'librarycard', 'luckycoin', 'sparekey', 'burner', 'nametag', 'buspass', 'loyalty', 'sneakers',
] as const;
export type GearId = (typeof GEAR_IDS)[number];

/** Enemy archetypes. Four shared ones, then five per district, then bosses. */
export const ENEMY_IDS = [
  // shared
  'spotter', 'thief', 'bomber', 'enforcer',
  // lantern: The Landlord's people
  'bailiff', 'mover', 'notice', 'locksmith', 'sofa',
  // interchange: Gridlock's people
  'cone', 'tailgater', 'signal', 'barrier', 'clamper',
  // towers: The Auditor's people
  'intern', 'suit', 'drone', 'stapler', 'manager',
  // pier: Happy Harold's people
  'mascot', 'balloon', 'claw', 'clown', 'teacup',
  // bosses: two per district (lieutenant, finale)
  'superintendent', 'landlord', 'roadrage', 'gridlock', 'hr', 'auditor', 'carousel', 'harold',
] as const;
export type EnemyId = (typeof ENEMY_IDS)[number];

export const PROP_IDS = [
  // lantern
  'stall', 'lamp', 'scooter', 'crates', 'fountain', 'bench', 'planter', 'vending',
  // interchange
  'car', 'van', 'bus', 'barrier_block', 'roadsign', 'barrels', 'tollbooth',
  // towers
  'desk', 'aircon', 'copier', 'cooler', 'helipad_light', 'skylight', 'antenna',
  // pier
  'ticketbooth', 'popcorn', 'striker', 'rowboat', 'stringpole', 'teacupride', 'prizewall',
] as const;
export type PropId = (typeof PROP_IDS)[number];

export const PICKUP_KINDS = ['xp1', 'xp2', 'xp3', 'coin', 'cash', 'food', 'magnet', 'coffee', 'chest'] as const;
export type PickupKind = (typeof PICKUP_KINDS)[number];

/** Visual identity of a projectile. Behaviour lives in the simulation. */
export const SHOT_KINDS = [
  // hero shots
  'afterimage', 'stopsign', 'car', 'soundwave', 'planet', 'claw', 'disc', 'hook', 'star', 'drone_bolt', 'fist', 'scrap',
  'newspaper', 'umbrella', 'seed', 'iceshard',
  // hostile shots
  'e_letter', 'e_key', 'e_light', 'e_staple', 'e_paper', 'e_ball', 'e_prize', 'e_brick', 'e_tyre',
] as const;
export type ShotKind = (typeof SHOT_KINDS)[number];

export const ZONE_KINDS = [
  // friendly
  'vines', 'shadow', 'frost', 'fire', 'vortex', 'forcefield', 'shockpool', 'crosswalk', 'lastseen',
  // hostile. These are telegraphs: `t / life` runs 0 to 1, then they go off.
  'w_circle', 'w_line', 'w_cone', 'w_ring', 'h_glue', 'h_fire',
  // objectives
  'o_bomb', 'o_generator', 'o_errand', 'o_tree', 'o_booth',
] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];

export const STAT_IDS = [
  'damage', 'haste', 'area', 'duration', 'shotSpeed', 'amount', 'crit', 'critDamage', 'maxHp', 'regen', 'armor',
  'moveSpeed', 'magnet', 'xp', 'luck', 'wages', 'coverTime', 'coverRecharge', 'ambush', 'bank',
  'revives', 'rerolls', 'banishes', 'skips', 'curse',
] as const;
export type StatId = (typeof STAT_IDS)[number];
/** Additive. Multiplicative stats (damage, area...) start at 1, so +0.1 is +10%. */
export type StatMods = Partial<Record<StatId, number>>;
export type Stats = Record<StatId, number>;

/** `masked` fights. `cover` is the civilian disguise. */
export type Identity = 'masked' | 'cover';

export const CALL_IDS = ['rescue', 'bomb', 'getaway', 'generator', 'errand', 'cattree'] as const;
export type CallId = (typeof CALL_IDS)[number];

export type DamageSource = PowerId | 'burn' | 'reveal' | 'favour' | 'prop' | 'call';

/** One-frame facts for rendering and audio. The simulation never reads these back. */
export type SimEvent =
  | { t: 'hit'; x: number; y: number; dmg: number; crit: boolean; enemy: EnemyId; source: DamageSource }
  | { t: 'kill'; x: number; y: number; enemy: EnemyId; angle: number; force: number; elite: boolean; scale: number }
  | { t: 'cast'; power: PowerId; x: number; y: number; angle: number; evolved: boolean; ambush: boolean }
  | { t: 'pulse'; x: number; y: number; r: number; style: PulseStyle }
  | { t: 'chain'; points: readonly number[]; evolved: boolean }
  | { t: 'cone'; x: number; y: number; angle: number; r: number; arc: number; style: 'ice' | 'sound' | 'punch' }
  | { t: 'slash'; x: number; y: number; angle: number; r: number; style: 'claw' | 'speed' }
  | { t: 'land'; x: number; y: number; r: number; shot: ShotKind }
  | { t: 'pickup'; kind: PickupKind; x: number; y: number; streak: number }
  | { t: 'heroHurt'; x: number; y: number; dmg: number }
  | { t: 'heal'; x: number; y: number; amount: number }
  | { t: 'mask'; to: Identity; x: number; y: number; blown: boolean; banked: number; r: number }
  | { t: 'coverReady' }
  | { t: 'spotted'; x: number; y: number }
  | { t: 'levelUp'; level: number }
  | { t: 'evolve'; power: PowerId }
  | { t: 'enemyShot'; x: number; y: number; shot: ShotKind }
  | { t: 'blast'; x: number; y: number; r: number }
  | { t: 'propBreak'; x: number; y: number; prop: PropId }
  | { t: 'bossIn'; enemy: EnemyId; x: number; y: number }
  | { t: 'bossDown'; enemy: EnemyId; x: number; y: number; final: boolean }
  | { t: 'bossMove'; enemy: EnemyId; move: string }
  | { t: 'call'; phase: 'start' | 'won' | 'lost'; call: CallId; x: number; y: number }
  | { t: 'wave'; kind: 'swarm' | 'ring' | 'elite' | 'act'; act: number }
  | { t: 'revive'; x: number; y: number }
  | { t: 'end'; won: boolean };

export type PulseStyle = 'heart' | 'reveal' | 'ice' | 'vine' | 'gravity' | 'generic' | 'halt' | 'levelup';
