import type { Stop } from './types';

const welcomeStages = ['greeting', 'introduction'] as const;
const missionStages = ['your-mission', 'keep-a-count', 'no-pressure'] as const;
const lastStopStages = ['you-made-it', 'before-we-eat', 'once-again'] as const;

type WelcomeStage = (typeof welcomeStages)[number];
type MissionStage = (typeof missionStages)[number];
type LastStopStage = (typeof lastStopStages)[number];

/** There is a single path through the Hunt, so the order lives in `screens()`. */
export type Screen =
  | { kind: 'welcome'; stage: WelcomeStage }
  | { kind: 'mission'; stage: MissionStage }
  | { kind: 'headingToDinner' }
  | { kind: 'puzzle'; stop: number }
  | { kind: 'arrival'; stop: number }
  | { kind: 'reveal'; stop: number }
  | { kind: 'lastStop'; stage: LastStopStage }
  | { kind: 'final' };

/** Dinner comes first. Only Lot 17 has a Reveal; Winglok leads into the closing Stages. */
export function screens(stops: readonly Stop[]): Screen[] {
  const list: Screen[] = welcomeStages.map((stage): Screen => ({ kind: 'welcome', stage }));
  list.push(...missionStages.map((stage): Screen => ({ kind: 'mission', stage })));
  if (stops.length > 0) list.push({ kind: 'headingToDinner' });

  for (let i = 0; i < stops.length; i += 1) {
    list.push({ kind: 'puzzle', stop: i }, { kind: 'arrival', stop: i });
    if (stops[i].id === 'lot-17') list.push({ kind: 'reveal', stop: i });
  }
  if (stops.length > 0) {
    list.push(...lastStopStages.map((stage): Screen => ({ kind: 'lastStop', stage })));
  }
  list.push({ kind: 'final' });
  return list;
}

export type HuntState = {
  /** Index into `screens(stops)`. */
  at: number;
  /** Never gates Stop progression. The ending screen shows a total when this is above zero. */
  boxes: number;
};

export type HuntAction =
  | { type: 'advance' }
  | { type: 'automaticArrival'; stopId: string }
  | { type: 'codeArrival'; stopId: string }
  | { type: 'completeStop'; stopId: string }
  | { type: 'jumpToStop'; stopId: string }
  | { type: 'reset' }
  | { type: 'setBoxes'; count: number }
  | { type: 'boxes'; delta: 1 | -1 };

export function initialHuntState(): HuntState {
  return { at: 0, boxes: 0 };
}

export function reduce(state: HuntState, action: HuntAction, stops: readonly Stop[]): HuntState {
  if (action.type === 'reset') return initialHuntState();
  if (action.type === 'setBoxes') {
    if (!Number.isFinite(action.count)) return state;
    const boxes = Math.max(0, Math.floor(action.count));
    return boxes === state.boxes ? state : { ...state, boxes };
  }
  if (action.type === 'boxes') {
    const boxes = Math.max(0, state.boxes + action.delta);
    return boxes === state.boxes ? state : { ...state, boxes };
  }

  const list = screens(stops);
  const current = list[state.at];
  if (!current) return state;

  if (action.type === 'jumpToStop') {
    const at = list.findIndex((screen) => screen.kind === 'puzzle' && stops[screen.stop]?.id === action.stopId);
    return at < 0 || at === state.at ? state : { ...state, at };
  }

  if (action.type === 'automaticArrival' || action.type === 'codeArrival' || action.type === 'completeStop') {
    if (current.kind !== 'puzzle' || stops[current.stop]?.id !== action.stopId) return state;
    return { ...state, at: state.at + 1 };
  }

  if (action.type === 'advance' && current.kind === 'puzzle') return state;

  const next = Math.min(state.at + 1, list.length - 1);
  return next === state.at ? state : { ...state, at: next };
}

export function currentStop(state: HuntState, stops: readonly Stop[]): Stop | undefined {
  const screen = screens(stops)[state.at];
  if (!screen) return undefined;
  if (screen.kind === 'lastStop') return stops[stops.length - 1];
  if (screen.kind === 'puzzle' || screen.kind === 'arrival' || screen.kind === 'reveal') return stops[screen.stop];
  return undefined;
}
