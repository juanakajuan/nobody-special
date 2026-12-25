import type { GearId, PowerId } from '../types';

/** Numbers every power is built from. Unused ones are 0. */
export interface PowerParams {
  /** Damage per hit, before stats. */
  dmg: number;
  /** Seconds between casts. */
  cd: number;
  /** Radius or reach in metres. */
  area: number;
  count: number;
  /** Extra enemies a shot passes through, or extra jumps and bounces. */
  pierce: number;
  /** Seconds. */
  dur: number;
  /** Metres per second. */
  speed: number;
  /** Shove strength in metres per second. */
  knock: number;
}

export interface PowerDef {
  readonly id: PowerId;
  readonly name: string;
  readonly text: string;
  readonly base: PowerParams;
  /** Six steps: level 2 to level 7. Added on top of `base`. */
  readonly levels: readonly Partial<PowerParams>[];
  readonly evo: { readonly name: string; readonly text: string; readonly gear: GearId; readonly params: Partial<PowerParams> };
  /** Shows as a tag on the card. */
  readonly kind: 'Melee' | 'Shot' | 'Area' | 'Ally' | 'Beam';
}

export const POWER_MAX = 7;

const p = (dmg: number, cd: number, area: number, count: number, pierce: number, dur: number, speed: number, knock: number): PowerParams => ({
  dmg, cd, area, count, pierce, dur, speed, knock,
});

export const POWERS: Readonly<Record<PowerId, PowerDef>> = {
  slipstream: {
    id: 'slipstream', name: 'Slipstream', kind: 'Melee', text: 'Afterimages sprint at whoever is ahead of you, or closest. The faster you move, the harder they hit.',
    base: p(25, 1.15, 1.2, 1, 99, 0.42, 15, 3),
    levels: [{ dmg: 5 }, { count: 1 }, { dmg: 6, area: 0.15 }, { cd: -0.2 }, { count: 1 }, { dmg: 10, area: 0.2 }],
    evo: { name: 'Express Lane', gear: 'sneakers', text: 'Afterimages leave in every direction and run much further.', params: { dmg: 0, count: 2, dur: 0.3, cd: 0 } },
  },
  arcflash: {
    id: 'arcflash', name: 'Arc Flash', kind: 'Shot', text: 'Lightning strikes the nearest enemy and jumps between others.',
    base: p(13, 1.3, 8.5, 1, 4, 0, 0, 0),
    levels: [{ pierce: 1 }, { dmg: 5 }, { cd: -0.2 }, { pierce: 2 }, { count: 1 }, { dmg: 8, pierce: 1 }],
    evo: { name: 'Grid Failure', gear: 'cord', text: 'Every strike leaves a live puddle on the ground.', params: { dmg: 2, pierce: 3, count: 0, dur: 2, area: 1.5 } },
  },
  heartbeat: {
    id: 'heartbeat', name: 'Heartbeat', kind: 'Area', text: 'A pulse rolls out from your chest and shoves everything back.',
    base: p(30, 1.6, 3.3, 1, 0, 0, 0, 4),
    levels: [{ area: 0.35 }, { dmg: 7 }, { cd: -0.2 }, { area: 0.45 }, { dmg: 9 }, { cd: -0.2, area: 0.4 }],
    evo: { name: 'Cardiac Event', gear: 'firstaid', text: 'Beats twice. Every 10 enemies hit heals 1 health.', params: { dmg: 30, area: 0.7, count: 1 } },
  },
  stopsign: {
    id: 'stopsign', name: 'Stop Sign', kind: 'Shot', text: 'A thrown sign that cuts through the crowd and comes back.',
    base: p(16, 1.8, 0.75, 1, 99, 1.3, 13, 2),
    levels: [{ dmg: 6 }, { count: 1 }, { area: 0.15 }, { dmg: 8 }, { cd: -0.3 }, { count: 1 }],
    evo: { name: 'Four-Way Stop', gear: 'boots', text: 'Signs leave in all four directions and stop enemies cold.', params: { dmg: 36, count: 1, area: 0.3, dur: 0.3 } },
  },
  creepers: {
    id: 'creepers', name: 'Creepers', kind: 'Area', text: 'Vines burst up under enemies. They slow and keep hurting.',
    base: p(3.6, 2.3, 1.7, 1, 0, 2.6, 0, 0),
    levels: [{ count: 1 }, { dmg: 1.4 }, { area: 0.3 }, { count: 1 }, { dur: 0.8 }, { dmg: 3, area: 0.2 }],
    evo: { name: 'Perennial', gear: 'lunchbox', text: 'Enemies that fall in the vines sometimes grow another patch.', params: { dmg: 1.2, count: 1, dur: 0.6, area: 0.3 } },
  },
  cartoss: {
    id: 'cartoss', name: 'Car Toss', kind: 'Area', text: 'Throws a parked car at the thickest part of the crowd.',
    base: p(28, 2.7, 2.2, 1, 0, 0.75, 0, 7),
    levels: [{ dmg: 12 }, { area: 0.3 }, { cd: -0.35 }, { count: 1 }, { dmg: 16 }, { area: 0.4, cd: -0.25 }],
    evo: { name: 'Valet Parking', gear: 'gym', text: 'Cars explode on landing and leave the wreck burning.', params: { dmg: 6, area: 0.5, dur: 0, count: 1 } },
  },
  quiet: {
    id: 'quiet', name: 'Quiet, Please', kind: 'Area', text: 'A wall of silence rolls towards the nearest enemy.',
    base: p(22, 1.55, 5.4, 1, 0, 1.15, 0, 8),
    levels: [{ dmg: 7 }, { area: 0.6 }, { dur: 0.25 }, { dmg: 9 }, { cd: -0.3 }, { area: 0.8, dmg: 8 }],
    evo: { name: 'Pin Drop', gear: 'librarycard', text: 'Goes off in a full circle and finishes weakened enemies.', params: { dmg: 12, area: 0.6, dur: 5 } },
  },
  substitute: {
    id: 'substitute', name: 'Substitute', kind: 'Ally', text: 'A copy of you steps in and throws punches for a while.',
    base: p(12, 7.5, 1.7, 1, 0, 5, 6.5, 3),
    levels: [{ dmg: 4 }, { dur: 1.5 }, { count: 1 }, { dmg: 6 }, { cd: -1 }, { count: 1 }],
    evo: { name: 'Full Faculty', gear: 'nametag', text: 'The substitutes never leave, and there are more of them.', params: { dmg: 24, count: 2, area: 0.4 } },
  },
  orbit: {
    id: 'orbit', name: 'Orbit', kind: 'Area', text: 'Small planets circle you and grind down whatever they touch.',
    base: p(24, 4.6, 2.7, 3, 99, 3.6, 3.1, 3),
    levels: [{ count: 1 }, { dmg: 6 }, { dur: 0.8 }, { count: 1 }, { area: 0.4, speed: 0.4 }, { count: 1, dmg: 8 }],
    evo: { name: 'Grand Conjunction', gear: 'bigcoat', text: 'The planets never set, and a second ring circles the other way.', params: { dmg: 15, count: 1, speed: 0.4 } },
  },
  claws: {
    id: 'claws', name: 'Claws', kind: 'Melee', text: 'Very quick swipes at anything in reach. Critical hits come easily.',
    base: p(30, 0.62, 2.8, 1, 3, 0, 0, 1),
    levels: [{ dmg: 5 }, { cd: -0.08 }, { count: 1 }, { dmg: 6 }, { area: 0.4 }, { count: 1, pierce: 2 }],
    evo: { name: 'Zoomies', gear: 'glasses', text: 'Every critical hit triggers another swipe.', params: { dmg: 72, cd: -0.1, area: 0.8, pierce: 4 } },
  },
  heatvision: {
    id: 'heatvision', name: 'Heat Vision', kind: 'Beam', text: 'A sweeping beam that sets everything along it alight.',
    base: p(20, 3.2, 8, 1, 0, 0.9, 1.5, 0),
    levels: [{ dmg: 3 }, { dur: 0.2 }, { area: 1.2 }, { dmg: 4 }, { cd: -0.5 }, { dur: 0.3, dmg: 4 }],
    evo: { name: 'High Noon', gear: 'thermos', text: 'Two beams sweep a full circle.', params: { dmg: 12, count: 1, dur: 0.6, speed: 1.8, area: 1 } },
  },
  coldsnap: {
    id: 'coldsnap', name: 'Cold Snap', kind: 'Area', text: 'A cone of frost. Slows first, freezes on a second dose.',
    base: p(36, 1.9, 4.2, 1, 0, 1.0, 0, 0),
    levels: [{ dmg: 7 }, { area: 0.5 }, { cd: -0.25 }, { dmg: 8 }, { dur: 0.25 }, { area: 0.7, dmg: 9 }],
    evo: { name: 'Black Ice', gear: 'burner', text: 'Frozen enemies shatter into shards that hit their friends.', params: { dmg: 115, area: 1, dur: 0.6 } },
  },
  discs: {
    id: 'discs', name: 'Utility Discs', kind: 'Shot', text: 'Throws discs at the nearest enemies. Simple and dependable.',
    base: p(16, 1.0, 0.42, 1, 0, 1.2, 17, 1.5),
    levels: [{ count: 1 }, { dmg: 4 }, { pierce: 1 }, { count: 1 }, { cd: -0.18 }, { count: 1, dmg: 4 }],
    evo: { name: 'Full Kit', gear: 'rubberbands', text: 'Discs bounce to a new target after every hit.', params: { dmg: 6, count: 1, pierce: 4, cd: -0.15 } },
  },
  clothesline: {
    id: 'clothesline', name: 'Clothesline', kind: 'Shot', text: 'A hook line shoots out both sides and drags enemies in.',
    base: p(32, 2.2, 6.5, 2, 99, 0.45, 22, -8),
    levels: [{ dmg: 8 }, { area: 0.8 }, { cd: -0.3 }, { dmg: 11 }, { area: 1 }, { dmg: 12, cd: -0.3 }],
    evo: { name: 'Laundry Day', gear: 'magnet', text: 'Lines fly out in six directions.', params: { dmg: 58, count: 4, area: 0.8 } },
  },
  fallingstar: {
    id: 'fallingstar', name: 'Falling Star', kind: 'Area', text: 'Something small and very hot drops on a random enemy.',
    base: p(24, 1.9, 1.5, 1, 0, 0.55, 0, 3),
    levels: [{ dmg: 8 }, { count: 1 }, { area: 0.25 }, { cd: -0.3 }, { count: 1 }, { dmg: 14, area: 0.25 }],
    evo: { name: 'Meteor Shower', gear: 'luckycoin', text: 'It does not stop raining.', params: { dmg: 16, count: 1, cd: -0.55 } },
  },
  forcefield: {
    id: 'forcefield', name: 'Force Field', kind: 'Area', text: 'Hurts anything that gets close. Absorbs a hit every so often.',
    base: p(18, 0.45, 2.1, 1, 0, 11, 0, 1.5),
    levels: [{ area: 0.2 }, { dmg: 3 }, { dur: -2 }, { area: 0.25 }, { dmg: 5 }, { area: 0.3, dur: -2 }],
    evo: { name: 'Personal Space', gear: 'boots', text: 'A much bigger field. Absorbing a hit sets off a shockwave.', params: { dmg: 84, area: 1.1, dur: -2 } },
  },
  sidekick: {
    id: 'sidekick', name: 'Sidekick', kind: 'Ally', text: 'A small drone hovers at your shoulder and picks off targets.',
    base: p(15, 0.75, 9, 1, 0, 1.1, 19, 0.5),
    levels: [{ dmg: 3 }, { count: 1 }, { cd: -0.1 }, { dmg: 4 }, { count: 1 }, { cd: -0.12, pierce: 1 }],
    evo: { name: 'Union Rates', gear: 'loyalty', text: 'Two more drones, firing in bursts.', params: { dmg: 2, count: 2, cd: -0.08, pierce: 1 } },
  },
  longshadow: {
    id: 'longshadow', name: 'Long Shadow', kind: 'Area', text: 'Your shadow stays behind you and bites whoever steps in it.',
    base: p(12.5, 0.42, 0.95, 1, 0, 2.2, 0, 0),
    levels: [{ dmg: 2 }, { dur: 0.6 }, { area: 0.15 }, { dmg: 3 }, { dur: 0.8 }, { dmg: 3, area: 0.2 }],
    evo: { name: 'Midnight', gear: 'buspass', text: 'The shadow is wider, lasts longer and slows enemies to a crawl.', params: { dmg: 22, area: 0.4, dur: 1.2 } },
  },
  haymaker: {
    id: 'haymaker', name: 'Haymaker', kind: 'Melee', text: 'One enormous punch forwards. Launched enemies hurt the ones they hit.',
    base: p(74, 2.0, 2.9, 1, 0, 1.0, 0, 15),
    levels: [{ dmg: 16 }, { area: 0.35 }, { cd: -0.25 }, { dmg: 20 }, { area: 0.4 }, { dmg: 26, cd: -0.25 }],
    evo: { name: 'Knuckle Sandwich', gear: 'gym', text: 'Every third punch is colossal.', params: { dmg: 190, area: 0.7 } },
  },
  junkyard: {
    id: 'junkyard', name: 'Junkyard', kind: 'Area', text: 'Pulls a crowd into a tight ball, then crushes it.',
    base: p(28, 4.2, 3.2, 1, 0, 1.1, 5, 0),
    levels: [{ dmg: 8 }, { area: 0.4 }, { cd: -0.5 }, { dmg: 10 }, { count: 1 }, { area: 0.5, dmg: 12 }],
    evo: { name: 'Landfill', gear: 'magnet', text: 'The crush throws scrap in every direction.', params: { dmg: 70, area: 0.7, pierce: 10 } },
  },
  extra: {
    id: 'extra', name: 'Extra! Extra!', kind: 'Shot', text: 'A fan of rolled newspapers at close range.',
    base: p(20, 1.3, 0.35, 4, 0, 0.5, 16, 3),
    levels: [{ count: 1 }, { dmg: 3 }, { count: 1 }, { cd: -0.2 }, { pierce: 1 }, { count: 2, dmg: 3 }],
    evo: { name: 'Late Edition', gear: 'sparekey', text: 'A far wider fan that punches straight through.', params: { dmg: 18, count: 5, pierce: 2, dur: 0.2 } },
  },
  umbrella: {
    id: 'umbrella', name: 'Umbrella', kind: 'Shot', text: 'Bounces around the street and does not care who it hits.',
    base: p(11.5, 3.0, 0.65, 1, 99, 3.2, 11, 2),
    levels: [{ dmg: 4 }, { dur: 0.8 }, { count: 1 }, { dmg: 5 }, { cd: -0.4 }, { count: 1 }],
    evo: { name: 'Downpour', gear: 'rubberbands', text: 'Umbrellas speed up with every bounce.', params: { dmg: 0, count: 1, speed: 1.2, dur: 0.5 } },
  },
};

export function paramsAt(def: PowerDef, level: number, evolved: boolean): PowerParams {
  const out: PowerParams = { ...def.base };
  const add = (d: Partial<PowerParams>): void => {
    for (const k of Object.keys(d) as (keyof PowerParams)[]) out[k] += d[k] ?? 0;
  };
  for (let i = 0; i < Math.min(level, POWER_MAX) - 1; i++) add(def.levels[i] ?? {});
  if (evolved) add(def.evo.params);
  return out;
}

const num = (n: number): string => (Math.round(n * 100) / 100).toString();

/** The upgrade text is derived from the numbers, so a card can never disagree with what it does. */
export function levelText(def: PowerDef, toLevel: number): string {
  const d = def.levels[toLevel - 2];
  if (!d) return def.text;
  const parts: string[] = [];
  const before = paramsAt(def, toLevel - 1, false);
  if (d.dmg) parts.push(`Damage ${num(before.dmg)} → ${num(before.dmg + d.dmg)}`);
  if (d.count) parts.push(`+${d.count} ${countNoun(def.id, d.count)}`);
  if (d.area) parts.push(`+${Math.round((d.area / before.area) * 100)}% ${def.id === 'arcflash' || def.kind === 'Beam' || def.id === 'clothesline' ? 'reach' : 'area'}`);
  if (d.cd) parts.push(`${Math.round((-d.cd / before.cd) * 100)}% faster`);
  if (d.pierce) parts.push(def.id === 'arcflash' ? `+${d.pierce} jumps` : def.id === 'claws' ? `Hits ${d.pierce} more` : `Pierces ${d.pierce} more`);
  if (d.dur) {
    if (def.id === 'forcefield') parts.push(`Absorbs every ${num(before.dur + d.dur)}s`);
    else if (def.id === 'quiet') parts.push('Wider cone');
    else parts.push(`Lasts ${num(Math.abs(d.dur))}s longer`);
  }
  if (d.speed) parts.push('Spins faster');
  return parts.join('. ');
}

function countNoun(id: PowerId, n: number): string {
  const nouns: Partial<Record<PowerId, string>> = {
    orbit: 'planet', substitute: 'substitute', sidekick: 'drone', creepers: 'patch', arcflash: 'strike', cartoss: 'car',
    claws: 'swipe', junkyard: 'pile', extra: 'newspaper', slipstream: 'afterimage', fallingstar: 'star', umbrella: 'umbrella',
  };
  const w = nouns[id] ?? 'projectile';
  return n === 1 ? w : w === 'patch' ? 'patches' : `${w}s`;
}
