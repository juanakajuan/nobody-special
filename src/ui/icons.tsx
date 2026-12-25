import type { JSX } from 'preact';
import type { ShopId } from '../meta/shop';
import type { FavourId } from '../sim/data/favours';
import type { CallId, GearId, PowerId } from '../sim/types';
import { CALL_ART } from './icons/calls';
import { Frame, type IconProps } from './icons/draw';
import { FAVOUR_ART } from './icons/favours';
import { GEAR_ART } from './icons/gear';
import { powerArt } from './icons/powers';
import { SHOP_ART } from './icons/shop';
import { UI_ART, type UiIconName } from './icons/ui';

export { Logo } from './icons/logo';
export { UI_ICONS, type UiIconName } from './icons/ui';

/** All icons are decorative (`aria-hidden`), so the control around them needs a label. `size` is in CSS pixels. */
export const PowerIcon = ({ id, evolved = false, size }: IconProps & { id: PowerId; evolved?: boolean }): JSX.Element => <Frame size={size} art={powerArt(id, evolved)} />;
export const GearIcon = ({ id, size }: IconProps & { id: GearId }): JSX.Element => <Frame size={size} art={GEAR_ART[id]} />;
export const FavourIcon = ({ id, size }: IconProps & { id: FavourId }): JSX.Element => <Frame size={size} art={FAVOUR_ART[id]} />;
export const ShopIcon = ({ id, size }: IconProps & { id: ShopId }): JSX.Element => <Frame size={size} art={SHOP_ART[id]} />;
export const CallIcon = ({ id, size }: IconProps & { id: CallId }): JSX.Element => <Frame size={size} art={CALL_ART[id]} />;
/** Controls (play, back, sound...) use `currentColor`. Things (mask, heart, coin...) have their own colours. */
export const UiIcon = ({ name, size }: IconProps & { name: UiIconName }): JSX.Element => <Frame size={size} art={UI_ART[name]} />;
