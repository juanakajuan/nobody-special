import type { EnemyId, ShotKind } from '../types';

export type Behaviour =
  | { kind: 'chase' }
  /** Pauses, telegraphs, then runs in a straight line. */
  | { kind: 'charge'; range: number; windup: number; speed: number; time: number; rest: number }
  | { kind: 'shoot'; range: number; every: number; shot: ShotKind; shotSpeed: number; count: number; spread: number }
  /** Leaps to where the hero was standing. */
  | { kind: 'leap'; range: number; every: number; air: number; radius: number }
  /** Runs up, flashes, explodes. */
  | { kind: 'fuse'; range: number; fuse: number; radius: number }
  /** Ignores props, weaves. */
  | { kind: 'fly'; weave: number }
  /** Sees through cover. Watches from a distance and shines a light on you. */
  | { kind: 'spot'; range: number; arc: number }
  /** Grabs pickups and runs for it. */
  | { kind: 'steal' }
  /** Makes nearby enemies faster. */
  | { kind: 'rally'; radius: number; boost: number }
  /** Slides around and rebounds off everything. */
  | { kind: 'spin'; speed: number }
  | { kind: 'boss' };

export interface EnemyDef {
  readonly id: EnemyId;
  readonly name: string;
  readonly blurb: string;
  readonly hp: number;
  readonly speed: number;
  readonly dmg: number;
  readonly radius: number;
  /** Rough height in metres, for damage numbers and health bars. */
  readonly height: number;
  readonly xp: number;
  /** 0 is easily shoved, 1 cannot be moved. */
  readonly heft: number;
  readonly behaviour: Behaviour;
  /** Takes damage only from behind or the sides. */
  readonly shield?: boolean;
  readonly boss?: 'lieutenant' | 'finale';
}

type Row = Omit<EnemyDef, 'id'>;
const rows: Record<EnemyId, Row> = {
  spotter: { name: 'Spotter', blurb: 'Not fooled by a jacket. Deal with these before you slip into cover.', hp: 34, speed: 2.4, dmg: 6, radius: 0.45, height: 2.0, xp: 4, heft: 0.2, behaviour: { kind: 'spot', range: 8.5, arc: 0.85 } },
  thief: { name: 'Snatcher', blurb: 'Takes what you dropped and runs. Catch one and it pays you back.', hp: 60, speed: 6.0, dmg: 4, radius: 0.42, height: 1.6, xp: 8, heft: 0.2, behaviour: { kind: 'steal' } },
  bomber: { name: 'Short Fuse', blurb: 'Hurts the crowd as much as it hurts you.', hp: 24, speed: 4.3, dmg: 24, radius: 0.45, height: 1.5, xp: 2, heft: 0.1, behaviour: { kind: 'fuse', range: 1.9, fuse: 0.75, radius: 2.6 } },
  enforcer: { name: 'Enforcer', blurb: 'Hired by all four of them. Always has something good on them.', hp: 420, speed: 2.7, dmg: 18, radius: 0.95, height: 3.0, xp: 25, heft: 0.8, behaviour: { kind: 'leap', range: 8, every: 5, air: 0.95, radius: 2.6 } },

  bailiff: { name: 'Bailiff', blurb: 'Here about the rent.', hp: 11, speed: 2.7, dmg: 6, radius: 0.42, height: 1.7, xp: 1, heft: 0, behaviour: { kind: 'chase' } },
  mover: { name: 'Mover', blurb: 'Careful with the furniture. Less careful with you.', hp: 34, speed: 2.1, dmg: 10, radius: 0.6, height: 2.0, xp: 2, heft: 0.35, behaviour: { kind: 'chase' } },
  notice: { name: 'Final Notice', blurb: 'It has your name on it.', hp: 8, speed: 4.1, dmg: 5, radius: 0.38, height: 1.6, xp: 1, heft: 0, behaviour: { kind: 'fly', weave: 1.4 } },
  locksmith: { name: 'Locksmith', blurb: 'Changes your locks from across the street.', hp: 20, speed: 2.4, dmg: 8, radius: 0.42, height: 1.8, xp: 2, heft: 0, behaviour: { kind: 'shoot', range: 8.5, every: 3.0, shot: 'e_key', shotSpeed: 6.2, count: 1, spread: 0 } },
  sofa: { name: 'Repossessed Sofa', blurb: 'Three-seater. Zero mercy.', hp: 70, speed: 2.0, dmg: 14, radius: 0.85, height: 1.3, xp: 4, heft: 0.55, behaviour: { kind: 'charge', range: 7.5, windup: 0.7, speed: 11, time: 0.75, rest: 1.6 } },

  cone: { name: 'Cone', blurb: 'There are always more cones.', hp: 13, speed: 2.8, dmg: 7, radius: 0.4, height: 1.3, xp: 1, heft: 0, behaviour: { kind: 'chase' } },
  tailgater: { name: 'Tailgater', blurb: 'Could you go any slower?', hp: 32, speed: 2.8, dmg: 12, radius: 0.6, height: 1.2, xp: 2, heft: 0.3, behaviour: { kind: 'charge', range: 8.5, windup: 0.55, speed: 13, time: 0.65, rest: 1.3 } },
  signal: { name: 'Red Light', blurb: 'Stops everyone except its friends.', hp: 26, speed: 2.2, dmg: 9, radius: 0.42, height: 2.6, xp: 2, heft: 0.1, behaviour: { kind: 'shoot', range: 9, every: 3.4, shot: 'e_light', shotSpeed: 5.6, count: 3, spread: 0.5 } },
  barrier: { name: 'Road Closed', blurb: 'Go around. No, the other way around.', hp: 60, speed: 2.0, dmg: 10, radius: 0.75, height: 1.4, xp: 3, heft: 0.6, shield: true, behaviour: { kind: 'chase' } },
  clamper: { name: 'Clamper', blurb: 'You were parked for two minutes.', hp: 44, speed: 2.9, dmg: 11, radius: 0.55, height: 1.8, xp: 3, heft: 0.3, behaviour: { kind: 'leap', range: 6.5, every: 3.6, air: 0.7, radius: 1.5 } },

  intern: { name: 'Intern', blurb: 'Unpaid. Unstoppable. Sorry.', hp: 13, speed: 2.95, dmg: 6, radius: 0.38, height: 1.6, xp: 1, heft: 0, behaviour: { kind: 'chase' } },
  suit: { name: 'Suit', blurb: 'Would like to circle back to you.', hp: 40, speed: 2.4, dmg: 11, radius: 0.5, height: 1.9, xp: 2, heft: 0.3, behaviour: { kind: 'chase' } },
  drone: { name: 'Delivery Drone', blurb: 'Your parcel is arriving at high speed.', hp: 15, speed: 4.0, dmg: 7, radius: 0.42, height: 2.2, xp: 1, heft: 0, behaviour: { kind: 'fly', weave: 1.0 } },
  stapler: { name: 'Stapler', blurb: 'Somebody finally gave it back.', hp: 38, speed: 2.2, dmg: 9, radius: 0.6, height: 1.2, xp: 3, heft: 0.4, behaviour: { kind: 'shoot', range: 9.5, every: 2.9, shot: 'e_staple', shotSpeed: 8.0, count: 3, spread: 0.22 } },
  manager: { name: 'Middle Manager', blurb: 'Everyone around this one works faster. Nobody knows why.', hp: 75, speed: 2.1, dmg: 12, radius: 0.55, height: 2.1, xp: 4, heft: 0.4, behaviour: { kind: 'rally', radius: 5.5, boost: 0.45 } },

  mascot: { name: 'Mascot', blurb: 'The smile is sewn on.', hp: 18, speed: 2.7, dmg: 8, radius: 0.5, height: 1.9, xp: 1, heft: 0.1, behaviour: { kind: 'chase' } },
  balloon: { name: 'Balloon Dog', blurb: 'Pops. Loudly.', hp: 14, speed: 4.0, dmg: 14, radius: 0.45, height: 1.2, xp: 1, heft: 0, behaviour: { kind: 'fuse', range: 1.5, fuse: 0.5, radius: 1.8 } },
  claw: { name: 'Claw Machine', blurb: 'It has never let anyone win.', hp: 100, speed: 1.9, dmg: 15, radius: 0.8, height: 2.5, xp: 4, heft: 0.65, behaviour: { kind: 'leap', range: 7, every: 4, air: 0.8, radius: 2 } },
  clown: { name: 'Juggler', blurb: 'Always throws. Never catches.', hp: 32, speed: 2.6, dmg: 9, radius: 0.42, height: 1.9, xp: 2, heft: 0.1, behaviour: { kind: 'shoot', range: 8.5, every: 2.6, shot: 'e_ball', shotSpeed: 6.5, count: 2, spread: 0.35 } },
  teacup: { name: 'Teacup', blurb: 'You must be this tall to survive.', hp: 55, speed: 3.0, dmg: 13, radius: 0.8, height: 1.3, xp: 3, heft: 0.4, behaviour: { kind: 'spin', speed: 5.2 } },

  superintendent: { name: 'The Superintendent', blurb: 'Will get to it on Monday.', hp: 1300, speed: 2.7, dmg: 14, radius: 1.3, height: 3.6, xp: 60, heft: 0.95, boss: 'lieutenant', behaviour: { kind: 'boss' } },
  landlord: { name: 'The Landlord', blurb: 'Owns the building. Wants the street.', hp: 9000, speed: 2.9, dmg: 24, radius: 1.8, height: 5.2, xp: 0, heft: 1, boss: 'finale', behaviour: { kind: 'boss' } },
  roadrage: { name: 'Road Rage', blurb: 'Has been behind you since the on-ramp.', hp: 1400, speed: 3.4, dmg: 15, radius: 1.4, height: 2.4, xp: 60, heft: 0.95, boss: 'lieutenant', behaviour: { kind: 'boss' } },
  gridlock: { name: 'Gridlock', blurb: 'Eleven lanes. None of them move.', hp: 9500, speed: 2.5, dmg: 24, radius: 2.0, height: 5.4, xp: 0, heft: 1, boss: 'finale', behaviour: { kind: 'boss' } },
  hr: { name: 'Human Resources', blurb: 'This is just an informal chat.', hp: 1300, speed: 3.0, dmg: 14, radius: 1.1, height: 3.4, xp: 60, heft: 0.9, boss: 'lieutenant', behaviour: { kind: 'boss' } },
  auditor: { name: 'The Auditor', blurb: 'Has noticed some irregularities in you.', hp: 9000, speed: 3.0, dmg: 23, radius: 1.5, height: 5.4, xp: 0, heft: 1, boss: 'finale', behaviour: { kind: 'boss' } },
  carousel: { name: 'The Carousel', blurb: 'The ride that never ends.', hp: 1500, speed: 2.6, dmg: 14, radius: 1.8, height: 3.4, xp: 60, heft: 1, boss: 'lieutenant', behaviour: { kind: 'boss' } },
  harold: { name: 'Happy Harold', blurb: 'Having the best day of his life. Every day. Forever.', hp: 10000, speed: 3.0, dmg: 25, radius: 1.8, height: 5.2, xp: 0, heft: 1, boss: 'finale', behaviour: { kind: 'boss' } },
};

export const ENEMIES = Object.fromEntries(Object.entries(rows).map(([id, r]) => [id, { id, ...r }])) as unknown as Readonly<Record<EnemyId, EnemyDef>>;
