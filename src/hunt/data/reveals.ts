import type { Reveal } from '../types';
import { lot17 } from './stops';

// Lot 17 is the Hunt's only Reveal.
export const reveals: Record<string, Reveal> = {
  [lot17.id]: { type: 'song', spotifyUri: 'spotify:track:2bEuh25NMtUEQGu6VqohPu' },
};
