import type { Reveal } from '../types';
import { coldMoo, lot17, supagetti } from './stops';

// Keyed by Stop id. Cold Moo uses the real Spotify track; the other Reveals remain placeholders.
export const reveals: Record<string, Reveal> = {
  [lot17.id]: { type: 'text', body: 'Placeholder Reveal for Lot 17.' },
  [coldMoo.id]: { type: 'song', spotifyUri: 'spotify:track:2bEuh25NMtUEQGu6VqohPu' },
  [supagetti.id]: { type: 'text', body: 'Placeholder Reveal for the dinner.' },
};
