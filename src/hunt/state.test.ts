import { describe, expect, it } from 'vitest';
import { stops } from './data/stops';
import { currentStop, initialHuntState, reduce, screens, type HuntState } from './state';

const advance = { type: 'advance' } as const;

function kindAt(state: HuntState) {
  return screens(stops)[state.at].kind;
}

function playTo(kind: string, from = initialHuntState()) {
  let state = from;
  for (let i = 0; i < 200; i += 1) {
    if (kindAt(state) === kind) return state;
    const screen = screens(stops)[state.at];
    const next = reduce(
      state,
      screen.kind === 'puzzle' ? { type: 'codeArrival', stopId: stops[screen.stop].id } : advance,
      stops,
    );
    if (next === state) break;
    state = next;
  }
  throw new Error(`never reached a ${kind} screen`);
}

describe('screens', () => {
  it('uses the dinner-first visible sequence', () => {
    expect(screens(stops)).toEqual([
      { kind: 'welcome', stage: 'greeting' },
      { kind: 'welcome', stage: 'introduction' },
      { kind: 'mission', stage: 'your-mission' },
      { kind: 'mission', stage: 'keep-a-count' },
      { kind: 'mission', stage: 'no-pressure' },
      { kind: 'headingToDinner' },
      { kind: 'puzzle', stop: 0 },
      { kind: 'arrival', stop: 0 },
      { kind: 'reveal', stop: 0 },
      { kind: 'puzzle', stop: 1 },
      { kind: 'arrival', stop: 1 },
      { kind: 'reveal', stop: 1 },
      { kind: 'puzzle', stop: 2 },
      { kind: 'arrival', stop: 2 },
      { kind: 'reveal', stop: 2 },
      { kind: 'lastStop', stage: 'you-made-it' },
      { kind: 'lastStop', stage: 'before-we-eat' },
      { kind: 'lastStop', stage: 'once-again' },
      { kind: 'final' },
    ]);
  });
});

describe('Arrival and progression', () => {
  it('keeps a Puzzle on screen until a qualifying Arrival action', () => {
    const puzzle = playTo('puzzle');
    expect(reduce(puzzle, advance, stops)).toBe(puzzle);
  });

  it.each(['automaticArrival', 'codeArrival', 'completeStop'] as const)('%s reaches only Arrival', (type) => {
    const puzzle = playTo('puzzle');
    const next = reduce(puzzle, { type, stopId: stops[0].id }, stops);
    expect(screens(stops)[next.at]).toEqual({ kind: 'arrival', stop: 0 });
    expect(reduce(next, { type, stopId: stops[0].id }, stops)).toBe(next);
  });

  it('rejects an Arrival action for another Stop', () => {
    const puzzle = playTo('puzzle');
    expect(reduce(puzzle, { type: 'codeArrival', stopId: stops[1].id }, stops)).toBe(puzzle);
  });

  it('walks Cold Moo Reveal through all congratulation Stages to Final', () => {
    const reveal = playTo('reveal', {
      at: screens(stops).findIndex((s) => s.kind === 'reveal' && s.stop === 2),
      boxes: 3,
    });
    const stageOne = reduce(reveal, advance, stops);
    const stageTwo = reduce(stageOne, advance, stops);
    const stageThree = reduce(stageTwo, advance, stops);
    const final = reduce(stageThree, advance, stops);
    expect(kindAt(stageOne)).toBe('lastStop');
    expect(screens(stops)[stageTwo.at]).toEqual({ kind: 'lastStop', stage: 'before-we-eat' });
    expect(screens(stops)[stageThree.at]).toEqual({ kind: 'lastStop', stage: 'once-again' });
    expect(kindAt(final)).toBe('final');
    expect(reduce(final, advance, stops)).toBe(final);
  });
});

describe('Admin actions', () => {
  it('jumps directly to each Stop Puzzle', () => {
    const state = playTo('lastStop');
    for (const stop of stops) {
      const jumped = reduce(state, { type: 'jumpToStop', stopId: stop.id }, stops);
      expect(currentStop(jumped, stops)).toBe(stop);
      expect(kindAt(jumped)).toBe('puzzle');
    }
  });

  it('resets progress and sets Boxes without navigation', () => {
    const state = { ...playTo('reveal'), boxes: 4 };
    expect(reduce(state, { type: 'reset' }, stops)).toEqual(initialHuntState());
    const counted = reduce(state, { type: 'setBoxes', count: 12 }, stops);
    expect(counted).toEqual({ ...state, boxes: 12 });
    expect(reduce(counted, { type: 'setBoxes', count: -2 }, stops).boxes).toBe(0);
  });
});
