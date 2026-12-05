import type { Reveal } from '../types';
import { lot17, saltAndSizzle, winglok } from './stops';

// Keyed by Stop id. Winglok uses the real Spotify track; the other Reveals remain placeholders.
export const reveals: Record<string, Reveal> = {
  [lot17.id]: { type: 'text', body: 'Placeholder Reveal for Lot 17.' },
  [winglok.id]: { type: 'song', spotifyUri: 'spotify:track:2bEuh25NMtUEQGu6VqohPu' },
  [saltAndSizzle.id]: { type: 'text', body: 'Placeholder Reveal for the dinner.' },
};
