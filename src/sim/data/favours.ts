import type { StatMods } from '../types';

/**
 * Favours are owed by people you save and by the bosses' former employees. They change rules, not just numbers.
 * Rule favours are checked by id in the simulation; plain ones only carry `mods`.
 */
export const FAVOUR_IDS = [
  'nightowl', 'badge', 'encore', 'doubleshift', 'whisper', 'aftershock', 'gossip', 'pickpocket', 'crowdsurf', 'coldopen',
  'insurance', 'hazardpay', 'espresso', 'glasscannon', 'potluck', 'domino', 'bodyguard', 'compost', 'spotlight', 'overtime',
  'lostfound', 'carpool', 'secondwind', 'pettycash', 'understudy', 'nosleep', 'openmic', 'neighbourhood', 'longcoat', 'bigfinish',
] as const;
export type FavourId = (typeof FAVOUR_IDS)[number];

export interface FavourDef {
  readonly id: FavourId;
  readonly name: string;
  readonly from: string;
  readonly text: string;
  readonly mods?: StatMods;
}

const f = (id: FavourId, name: string, from: string, text: string, mods?: StatMods): FavourDef => (mods ? { id, name, from, text, mods } : { id, name, from, text });

export const FAVOURS: Readonly<Record<FavourId, FavourDef>> = {
  nightowl: f('nightowl', 'Night Owl', 'the bakery on 4th', 'Powers charge 25% faster after midnight and 50% faster after 3 am.'),
  badge: f('badge', 'Borrowed Badge', 'a tired detective', 'Your first two seconds in cover raise no suspicion.'),
  encore: f('encore', 'Encore', 'the jazz trio', 'Mask up with a shot banked for every power, and everything fires twice.'),
  doubleshift: f('doubleshift', 'Double Shift', 'your manager', 'Take twice as long in cover, but it recharges 30% slower.', { coverTime: 1, coverRecharge: -0.3 }),
  whisper: f('whisper', 'Whisper Network', 'the night cleaners', 'Every enemy you pass within arm\'s reach in cover adds 4% to the next ambush.'),
  aftershock: f('aftershock', 'Aftershock', 'a demolition crew', 'The mask-up blast goes off again half a second later.'),
  gossip: f('gossip', 'Gossip', 'the hair salon', 'Enemies you ambush carry it with them: they burst when they fall.'),
  pickpocket: f('pickpocket', 'Light Fingers', 'a reformed pickpocket', 'Enemies you walk past in cover drop coins.'),
  crowdsurf: f('crowdsurf', 'Crowd Surf', 'the Friday crowd', '+1% damage for every enemy near you, up to 40%.'),
  coldopen: f('coldopen', 'Cold Open', 'the ice cream van', 'Masking up freezes everyone in the blast.'),
  insurance: f('insurance', 'Full Coverage', 'an insurance clerk', 'A hit that would take you out leaves you at 1 health instead. Works every 90 seconds.'),
  hazardpay: f('hazardpay', 'Hazard Pay', 'your union rep', 'Below half health you deal 35% more damage and earn double wages.'),
  espresso: f('espresso', 'Triple Espresso', 'the all-night café', '+20% haste and +10% move speed. Your health drops by 20.', { haste: 0.2, moveSpeed: 0.1, maxHp: -20 }),
  glasscannon: f('glasscannon', 'Glass Jaw', 'a retired boxer', 'Deal 50% more damage. Take 35% more.', { damage: 0.5 }),
  potluck: f('potluck', 'Potluck', 'the whole building', 'Food also heals 1 health per second for 20 seconds, and drops twice as often.'),
  domino: f('domino', 'Dominoes', 'the pizza place', 'Shoved enemies hurt everyone they run into.'),
  bodyguard: f('bodyguard', 'Bodyguard', 'a bouncer named Dot', 'A bouncer walks with you and hits very hard.'),
  compost: f('compost', 'Compost', 'the community garden', 'Every 25th enemy you defeat grows a patch of vines.'),
  spotlight: f('spotlight', 'Spotlight', 'a theatre techie', '+60% critical damage and +5% critical chance.', { critDamage: 0.6, crit: 0.05 }),
  overtime: f('overtime', 'Paid Overtime', 'payroll, somehow', 'Gain 5% damage every time the clock strikes the hour.'),
  lostfound: f('lostfound', 'Lost and Found', 'the station master', 'You can carry one more power.'),
  carpool: f('carpool', 'Car Pool', 'a taxi driver', 'A runaway taxi ploughs through the crowd every 12 seconds.'),
  secondwind: f('secondwind', 'Second Wind', 'your physio', 'One extra life, and you come back with a huge blast.', { revives: 1 }),
  pettycash: f('pettycash', 'Petty Cash', 'the corner shop', 'Every coin you pick up hits a random enemy.'),
  understudy: f('understudy', 'Understudy', 'the drama teacher', 'Masking up leaves a copy of you that fights for 4 seconds.'),
  nosleep: f('nosleep', 'No Sleep', 'the night bus driver', 'Defeating 60 enemies while masked instantly recharges your cover.'),
  openmic: f('openmic', 'Open Mic', 'a stand-up comic', 'Getting your cover blown now stuns everyone nearby.'),
  neighbourhood: f('neighbourhood', 'Neighbourhood Watch', 'Mrs. Petrakis, 2B', 'Emergencies come more often and pay double.'),
  longcoat: f('longcoat', 'Long Coat', 'the tailor', '+25% area. Move 5% slower.', { area: 0.25, moveSpeed: -0.05 }),
  bigfinish: f('bigfinish', 'Big Finish', 'the fireworks shop', 'Bank 2 more shots per power. +20% ambush damage.', { bank: 2, ambush: 0.2 }),
};
