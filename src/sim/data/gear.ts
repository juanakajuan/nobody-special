import type { GearId, StatId } from '../types';

export interface GearDef {
  readonly id: GearId;
  readonly name: string;
  readonly text: string;
  readonly stat: StatId;
  readonly perLevel: number;
  readonly max: number;
}

export const GEAR: Readonly<Record<GearId, GearDef>> = {
  gym: { id: 'gym', name: 'Gym Membership', text: '+10% damage', stat: 'damage', perLevel: 0.1, max: 5 },
  thermos: { id: 'thermos', name: 'Thermos', text: '+8% haste', stat: 'haste', perLevel: 0.08, max: 5 },
  bigcoat: { id: 'bigcoat', name: 'Big Coat', text: '+10% area', stat: 'area', perLevel: 0.1, max: 5 },
  cord: { id: 'cord', name: 'Extension Cord', text: '+12% duration', stat: 'duration', perLevel: 0.12, max: 5 },
  rubberbands: { id: 'rubberbands', name: 'Rubber Bands', text: '+12% projectile speed', stat: 'shotSpeed', perLevel: 0.12, max: 5 },
  sparekey: { id: 'sparekey', name: 'Spare Key', text: '+1 projectile', stat: 'amount', perLevel: 1, max: 2 },
  glasses: { id: 'glasses', name: 'Reading Glasses', text: '+6% critical chance', stat: 'crit', perLevel: 0.06, max: 5 },
  boots: { id: 'boots', name: 'Steel Toecaps', text: '+1 armour', stat: 'armor', perLevel: 1, max: 5 },
  lunchbox: { id: 'lunchbox', name: 'Packed Lunch', text: '+20 max health', stat: 'maxHp', perLevel: 20, max: 5 },
  firstaid: { id: 'firstaid', name: 'First Aid Tin', text: '+0.3 health per second', stat: 'regen', perLevel: 0.3, max: 5 },
  sneakers: { id: 'sneakers', name: 'Good Sneakers', text: '+7% move speed', stat: 'moveSpeed', perLevel: 0.07, max: 5 },
  magnet: { id: 'magnet', name: 'Fridge Magnet', text: '+30% pickup range', stat: 'magnet', perLevel: 0.3, max: 5 },
  librarycard: { id: 'librarycard', name: 'Library Card', text: '+7% experience', stat: 'xp', perLevel: 0.07, max: 5 },
  luckycoin: { id: 'luckycoin', name: 'Lucky Penny', text: '+12% luck', stat: 'luck', perLevel: 0.12, max: 5 },
  loyalty: { id: 'loyalty', name: 'Loyalty Card', text: '+15% wages', stat: 'wages', perLevel: 0.15, max: 5 },
  burner: { id: 'burner', name: 'Burner Phone', text: '+12% time in cover', stat: 'coverTime', perLevel: 0.12, max: 5 },
  buspass: { id: 'buspass', name: 'Bus Pass', text: 'Cover recharges 12% faster', stat: 'coverRecharge', perLevel: 0.12, max: 5 },
  nametag: { id: 'nametag', name: 'Name Tag', text: '+15% ambush damage', stat: 'ambush', perLevel: 0.15, max: 5 },
};
