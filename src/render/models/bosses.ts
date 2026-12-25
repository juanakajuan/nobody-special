import type { EnemyId } from '../../sim/types';
import type { UnitLook } from '../units';
import { auditor, gridlock, harold, landlord } from './enemies/finales';
import { carousel, hr, roadrage, superintendent } from './enemies/lieutenants';
import { all, lazy } from './lazy';

export type BossId = Extract<EnemyId, 'superintendent' | 'landlord' | 'roadrage' | 'gridlock' | 'hr' | 'auditor' | 'carousel' | 'harold'>;

const makers: Readonly<Record<BossId, () => UnitLook>> = {
  superintendent, landlord, roadrage, gridlock, hr,
  auditor, carousel, harold,
};
export const bossLook = lazy(makers);
export const bossLooks = (): Record<BossId, UnitLook> => all(makers, bossLook);
