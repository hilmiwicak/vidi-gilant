import type { Stop } from '../types';

// Dinner and Winglok coordinates were supplied by the owner. Confirm all three with Capture here.
// Lot 17 coordinates and all photos, outlines, and per-Stop Codes remain placeholders.
function stop(id: string, fields: Omit<Stop, 'id' | 'referencePhoto' | 'outlineImage'>): Stop {
  return {
    id,
    referencePhoto: `/stops/${id}/reference.jpg`,
    outlineImage: `/stops/${id}/outline.svg`,
    ...fields,
  };
}

export const lot17 = stop('lot-17', {
  name: 'Lot 17 parking lot, SCBD',
  lat: -6.22903093354103,
  lng: 106.80901387133515,
  puzzle: {
    lead: 'Where do we usually go',
    phrase: 'sightseeing?',
    clue: 'Banyak orang minum dan nongkrong dgn bagasi mobilnya dibuka di sini',
  },
  code: 'PLACEHOLDER-LOT-17',
});

export const winglok = stop('winglok', {
  name: 'Winglok',
  lat: -6.281909298674944,
  lng: 106.70799655822546,
  puzzle: {
    lead: 'tempat yang biasa kita beli makan',
    phrase: 'kalo udah malem dan udah arah bintaro',
    clue: 'haka dimsum enak',
  },
  code: 'PLACEHOLDER-WINGLOK',
});

export const saltAndSizzle = stop('salt-sizzle', {
  name: 'Salt & Sizzle',
  lat: -6.2318104103690075,
  lng: 106.81076726860871,
  puzzle: {
    lead: 'Where did you want me',
    phrase: 'to book?',
    clue: 'Harusnya kamu udh tau sih wkwk',
  },
  code: 'PLACEHOLDER-DINNER',
});

/** The fixed dinner-first Hunt order. Winglok is the final Stop. */
export const stops: readonly Stop[] = [saltAndSizzle, lot17, winglok];
