import type { CallId } from '../types';

export interface CallDef {
  readonly id: CallId;
  readonly name: string;
  readonly start: string;
  readonly how: string;
  readonly won: string;
  readonly lost: string;
  /** Seconds until it fails. */
  readonly time: number;
}

/** Emergencies on the police scanner. */
export const CALLS: Readonly<Record<CallId, CallDef>> = {
  rescue: { id: 'rescue', name: 'People trapped', start: 'Civilians cornered nearby.', how: 'Stand by them until they are safe', won: 'Everyone got out.', lost: 'They had to save themselves.', time: 50 },
  bomb: { id: 'bomb', name: 'Suspicious package', start: 'There is a bomb. Of course there is.', how: 'Stay in the circle to defuse it', won: 'Defused, with seconds to spare.', lost: 'That was loud.', time: 40 },
  getaway: { id: 'getaway', name: 'Getaway van', start: 'A van full of stolen wages is on the move.', how: 'Stop the van before it gets away', won: 'Wages recovered.', lost: 'They got away with it.', time: 45 },
  generator: { id: 'generator', name: 'Power cut', start: 'The block just went dark.', how: 'Fight near the generator to restart it', won: 'Lights are back on.', lost: 'It stays dark. So do they.', time: 60 },
  errand: { id: 'errand', name: 'Work phone', start: 'Your boss needs a favour. Right now.', how: 'Reach the drop-off in cover, mask off', won: 'Nobody suspected a thing.', lost: 'You will hear about this tomorrow.', time: 60 },
  cattree: { id: 'cattree', name: 'Cat in a tree', start: 'It is always a cat.', how: 'Stand under the tree, mask off, until it trusts you', won: 'The cat is fine. The cat was always fine.', lost: 'The cat came down by itself.', time: 60 },
};
