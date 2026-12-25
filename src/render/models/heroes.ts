import type { HeroId } from '../../sim/types';
import type { UnitLook } from '../units';
import { cat } from './heroes/cat';
import { courier } from './heroes/courier';
import { crane } from './heroes/crane';
import { crossing } from './heroes/crossing';
import { electrician } from './heroes/electrician';
import { florist } from './heroes/florist';
import { librarian } from './heroes/librarian';
import { nurse } from './heroes/nurse';
import { stargazer } from './heroes/stargazer';
import { teacher } from './heroes/teacher';
import { all, lazy } from './lazy';

export type HeroLookKey = `${HeroId}:masked` | `${HeroId}:cover`;

/** Each pair shares one rig, so the person under the mask stays recognisable. Built on first use: a phone needs a moment per model. */
const makers: Readonly<Record<HeroLookKey, () => UnitLook>> = {
  'courier:masked': courier.masked,
  'courier:cover': courier.cover,
  'electrician:masked': electrician.masked,
  'electrician:cover': electrician.cover,
  'nurse:masked': nurse.masked,
  'nurse:cover': nurse.cover,
  'crossing:masked': crossing.masked,
  'crossing:cover': crossing.cover,
  'florist:masked': florist.masked,
  'florist:cover': florist.cover,
  'crane:masked': crane.masked,
  'crane:cover': crane.cover,
  'librarian:masked': librarian.masked,
  'librarian:cover': librarian.cover,
  'teacher:masked': teacher.masked,
  'teacher:cover': teacher.cover,
  'stargazer:masked': stargazer.masked,
  'stargazer:cover': stargazer.cover,
  'cat:masked': cat.masked,
  'cat:cover': cat.cover,
};
export const heroLook = lazy(makers);
export const heroLooks = (): Record<HeroLookKey, UnitLook> => all(makers, heroLook);
