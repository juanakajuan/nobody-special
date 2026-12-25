import type { EnemyId } from '../../sim/types';
import type { UnitLook } from '../units';
import type { BossId } from './bosses';
import { barrier, clamper, cone, signal, tailgater } from './enemies/interchange';
import { bailiff, locksmith, mover, notice, sofa } from './enemies/lantern';
import { balloon, claw, clown, mascot, teacup } from './enemies/pier';
import { bomber, enforcer, spotter, thief } from './enemies/shared';
import { drone, intern, manager, stapler, suit } from './enemies/towers';
import { all, lazy } from './lazy';

export type CrowdId = Exclude<EnemyId, BossId>;

const makers: Readonly<Record<CrowdId, () => UnitLook>> = {
  spotter, thief, bomber, enforcer, bailiff,
  mover, notice, locksmith, sofa, cone,
  tailgater, signal, barrier, clamper, intern,
  suit, drone, stapler, manager, mascot,
  balloon, claw, clown, teacup,
};
export const crowdLook = lazy(makers);
export const enemyLooks = (): Record<CrowdId, UnitLook> => all(makers, crowdLook);
