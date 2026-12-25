import type { HeroId, PowerId, StatMods } from '../types';

/** What the hero can do while in cover. One per hero; the engine switches on `kind`. */
export type CoverPerk =
  | { kind: 'speed'; mult: number }
  | { kind: 'charge'; mult: number }
  | { kind: 'heal'; perSecond: number }
  | { kind: 'halt'; radius: number }
  | { kind: 'seeds'; every: number }
  | { kind: 'shove'; damage: number }
  | { kind: 'hush'; suspicion: number }
  | { kind: 'decoy'; life: number }
  | { kind: 'tide'; magnet: number }
  | { kind: 'stray' };

export interface HeroDef {
  readonly id: HeroId;
  /** Civilian name. */
  readonly name: string;
  readonly job: string;
  readonly alias: string;
  readonly blurb: string;
  readonly start: PowerId;
  readonly maxHp: number;
  readonly speed: number;
  readonly mods: StatMods;
  /** Repeats every `every` levels, up to `max` times. */
  readonly growth: { readonly every: number; readonly max: number; readonly mods: StatMods; readonly text: string };
  readonly trait: string;
  readonly coverName: string;
  readonly coverText: string;
  readonly perk: CoverPerk;
  readonly color: string;
  readonly accent: string;
}

export const HEROES: Readonly<Record<HeroId, HeroDef>> = {
  courier: {
    id: 'courier', name: 'Theo Marsh', job: 'Bike courier', alias: 'Rush Hour',
    blurb: 'Breaks the sound barrier. Still gets one-star reviews.',
    start: 'slipstream', maxHp: 100, speed: 6.3, mods: { moveSpeed: 0.1 },
    growth: { every: 8, max: 5, mods: { moveSpeed: 0.03, haste: 0.03 }, text: '+3% speed and +3% haste every 8 levels' },
    trait: 'Moves 10% faster', coverName: 'Running late', coverText: 'Moves 45% faster in cover.',
    perk: { kind: 'speed', mult: 1.45 }, color: '#f2542d', accent: '#ffd23f',
  },
  electrician: {
    id: 'electrician', name: 'Walt Brandvold', job: 'Electrician', alias: 'Live Wire',
    blurb: 'Thirty-one years on the grid. The grid started it.',
    start: 'arcflash', maxHp: 130, speed: 5.5, mods: { bank: 1, armor: 1 },
    growth: { every: 10, max: 4, mods: { crit: 0.04, damage: 0.03 }, text: '+4% critical chance and +3% damage every 10 levels' },
    trait: 'Banks 1 extra shot per power, and has 1 armour', coverName: 'Meter reading', coverText: 'Powers bank shots 60% faster in cover.',
    perk: { kind: 'charge', mult: 1.6 }, color: '#ffc21a', accent: '#1f7ae0',
  },
  nurse: {
    id: 'nurse', name: 'Ines Duarte', job: 'Night nurse', alias: 'Pulse',
    blurb: 'Twelve-hour shift, then this. Do not tell her you are tired.',
    start: 'heartbeat', maxHp: 120, speed: 5.4, mods: { regen: 0.3 },
    growth: { every: 6, max: 6, mods: { maxHp: 8, area: 0.03 }, text: '+8 health and +3% area every 6 levels' },
    trait: 'Heals 0.3 health per second', coverName: 'Bedside manner', coverText: 'Heals 3% of max health per second in cover.',
    perk: { kind: 'heal', perSecond: 0.03 }, color: '#ff5d73', accent: '#e9fff9',
  },
  crossing: {
    id: 'crossing', name: 'Pearl Adeyemi', job: 'Crossing guard, 71', alias: 'Full Stop',
    blurb: 'Traffic stops for her. So does time.',
    start: 'stopsign', maxHp: 130, speed: 5.0, mods: { armor: 2 },
    growth: { every: 10, max: 4, mods: { armor: 1, damage: 0.05 }, text: '+1 armour and +5% damage every 10 levels' },
    trait: 'Takes 2 less damage per hit', coverName: 'Look both ways', coverText: 'Enemies close to you slow to a crawl in cover.',
    perk: { kind: 'halt', radius: 5 }, color: '#ff7a00', accent: '#f4f1de',
  },
  florist: {
    id: 'florist', name: 'Juniper Cho', job: 'Florist', alias: 'Overgrowth',
    blurb: 'Says it with flowers. The flowers say it louder.',
    start: 'creepers', maxHp: 95, speed: 5.5, mods: { duration: 0.15 },
    growth: { every: 8, max: 5, mods: { duration: 0.05, area: 0.03 }, text: '+5% duration and +3% area every 8 levels' },
    trait: 'Effects last 15% longer', coverName: 'Seed bombing', coverText: 'Drops seeds in cover. They burst when you mask up.',
    perk: { kind: 'seeds', every: 0.38 }, color: '#37b24d', accent: '#ff8fab',
  },
  crane: {
    id: 'crane', name: 'Bruna Koval', job: 'Crane operator', alias: 'Deadlift',
    blurb: 'Rated for forty tonnes. Has never needed the crane.',
    start: 'cartoss', maxHp: 140, speed: 5.0, mods: { damage: 0.1 },
    growth: { every: 10, max: 5, mods: { damage: 0.06 }, text: '+6% damage every 10 levels' },
    trait: 'Deals 10% more damage', coverName: 'Coming through', coverText: 'Shoulders people aside in cover, hurting them.',
    perk: { kind: 'shove', damage: 14 }, color: '#e8a317', accent: '#3d405b',
  },
  librarian: {
    id: 'librarian', name: 'Odette Finch', job: 'Librarian', alias: 'Hush',
    blurb: 'You will hear a pin drop. Then you will hear nothing.',
    start: 'quiet', maxHp: 115, speed: 5.5, mods: { xp: 0.1, haste: 0.08 },
    growth: { every: 10, max: 4, mods: { haste: 0.06, damage: 0.05 }, text: '+6% haste and +5% damage every 10 levels' },
    trait: 'Gains 10% more experience, and has 8% haste', coverName: 'Inside voice', coverText: 'Suspicion builds 40% slower.',
    perk: { kind: 'hush', suspicion: 0.6 }, color: '#7b5ea7', accent: '#f6c667',
  },
  teacher: {
    id: 'teacher', name: 'Samuel Abara', job: 'Substitute teacher', alias: 'Double Period',
    blurb: 'Can be in two places at once. Is needed in five.',
    start: 'substitute', maxHp: 105, speed: 5.4, mods: { amount: 0 , luck: 0.1 },
    growth: { every: 20, max: 2, mods: { amount: 1 }, text: '+1 projectile every 20 levels, twice' },
    trait: '10% luckier', coverName: 'Attendance', coverText: 'Leaves a double behind that keeps the crowd busy.',
    perk: { kind: 'decoy', life: 5 }, color: '#1f8a8a', accent: '#ffe066',
  },
  stargazer: {
    id: 'stargazer', name: 'Ravi Sen', job: 'Planetarium guide', alias: 'Perihelion',
    blurb: 'Has his own gravity. Gives a very good 2 pm tour.',
    start: 'orbit', maxHp: 95, speed: 5.3, mods: { area: 0.1 },
    growth: { every: 8, max: 5, mods: { area: 0.05 }, text: '+5% area every 8 levels' },
    trait: 'Effects are 10% larger', coverName: 'Tidal pull', coverText: 'Draws in pickups from far away in cover.',
    perk: { kind: 'tide', magnet: 9 }, color: '#3f51d9', accent: '#ffb703',
  },
  cat: {
    id: 'cat', name: 'Biscuit', job: 'Stray cat', alias: 'Ninth Life',
    blurb: 'Not a superhero. Will not be taking questions.',
    start: 'claws', maxHp: 60, speed: 6.4, mods: { revives: 2, crit: 0.1 },
    growth: { every: 9, max: 9, mods: { crit: 0.02, critDamage: 0.05 }, text: '+2% critical chance and +5% critical damage every 9 levels' },
    trait: 'Starts with 2 extra lives', coverName: 'Just a cat', coverText: 'Ordinary enemies never get suspicious of a cat.',
    perk: { kind: 'stray' }, color: '#f08a24', accent: '#fff1d6',
  },
};
