import type {TraceEntry} from '#/integrations/ai-connect/trace';

/**
 * A plan for the Seven Sisters and its reservation as the scripted demo ran
 * them, newest first like the trace itself. The rules answered and no model, so
 * there are no tokens. Copied from `traceAtom` and not written by hand: when the
 * steps of a plan change, `tests/browser/tour.spec.ts` asks for a new recording.
 */
export const EXAMPLE_ACTIVITY: ReadonlyArray<TraceEntry> = [
  {
    id: 13,
    surface: 'Page',
    name: 'reserve_kit',
    detail:
      '{"items":[{"slug":"tide-gauge-mini","quantity":1},{"slug":"stream-thermometer","quantity":1},{"slug":"clarity-tube","quantity":1}]}',
    status: 'done',
    ms: 11,
  },
  {
    id: 12,
    surface: 'Page',
    name: 'Passkey',
    detail:
      '{"items":[{"slug":"tide-gauge-mini","quantity":1},{"slug":"stream-thermometer","quantity":1},{"slug":"clarity-tube","quantity":1}]}',
    status: 'done',
    ms: 45,
  },
  {
    id: 11,
    surface: 'Kit planner',
    name: 'Shop check',
    detail: 'accepted',
    status: 'done',
    ms: 0,
  },
  {
    id: 10,
    surface: 'Kit planner',
    name: 'Structured answer',
    detail: 'rules, not a model',
    status: 'done',
    ms: 602,
  },
  {
    id: 9,
    surface: 'Kit planner',
    name: 'Model step',
    detail: 'rules, not a model',
    status: 'done',
    ms: 723,
  },
  {
    id: 8,
    surface: 'Kit planner',
    name: 'get_guide',
    detail: '{"slug":"water-surveys"}',
    status: 'done',
    ms: 7,
  },
  {
    id: 7,
    surface: 'Kit planner',
    name: 'get_instrument',
    detail: '{"slug":"stream-thermometer"}',
    status: 'done',
    ms: 7,
  },
  {
    id: 6,
    surface: 'Kit planner',
    name: 'get_instrument',
    detail: '{"slug":"tide-gauge-mini"}',
    status: 'done',
    ms: 10,
  },
  {
    id: 5,
    surface: 'Kit planner',
    name: 'Model step',
    detail:
      'rules, not a model asked for get_instrument, get_instrument, get_guide',
    status: 'done',
    ms: 602,
  },
  {
    id: 4,
    surface: 'Kit planner',
    name: 'search_guides',
    detail: '{"query":"rock pool cliff tide water temperature clear"}',
    status: 'done',
    ms: 7,
  },
  {
    id: 3,
    surface: 'Kit planner',
    name: 'search_instruments',
    detail:
      '{"query":"rock pool cliff tide water temperature clear","environment":"coast","inStock":true,"limit":8}',
    status: 'done',
    ms: 13,
  },
  {
    id: 2,
    surface: 'Kit planner',
    name: 'get_trip_conditions',
    detail: '{}',
    status: 'done',
    ms: 2,
  },
  {
    id: 1,
    surface: 'Kit planner',
    name: 'Model step',
    detail:
      'rules, not a model asked for get_trip_conditions, search_instruments, search_guides',
    status: 'done',
    ms: 603,
  },
];
