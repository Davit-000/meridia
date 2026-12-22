import type {TraceEntry} from '#/integrations/ai-connect/trace';

/**
 * A plan and its reservation as the scripted demo ran them, newest first like
 * the trace itself. The rules answered and no model, so there are no tokens.
 */
export const EXAMPLE_ACTIVITY: ReadonlyArray<TraceEntry> = [
  {
    id: 11,
    surface: 'Page',
    name: 'reserve_kit',
    detail:
      '{"items":[{"slug":"tide-gauge-mini","quantity":1},{"slug":"stream-thermometer","quantity":1},{"slug":"clarity-tube","quantity":1}]}',
    status: 'done',
    ms: 8,
  },
  {
    id: 10,
    surface: 'Page',
    name: 'Passkey',
    detail:
      '{"items":[{"slug":"tide-gauge-mini","quantity":1},{"slug":"stream-thermometer","quantity":1},{"slug":"clarity-tube","quantity":1}]}',
    status: 'done',
    ms: 38,
  },
  {
    id: 9,
    surface: 'Kit planner',
    name: 'Structured answer',
    detail: 'rules, not a model',
    status: 'done',
    ms: 601,
  },
  {
    id: 8,
    surface: 'Kit planner',
    name: 'Model step',
    detail: 'rules, not a model',
    status: 'done',
    ms: 723,
  },
  {
    id: 7,
    surface: 'Kit planner',
    name: 'get_guide',
    detail: '{"slug":"water-surveys"}',
    status: 'done',
    ms: 3,
  },
  {
    id: 6,
    surface: 'Kit planner',
    name: 'get_instrument',
    detail: '{"slug":"stream-thermometer"}',
    status: 'done',
    ms: 4,
  },
  {
    id: 5,
    surface: 'Kit planner',
    name: 'get_instrument',
    detail: '{"slug":"tide-gauge-mini"}',
    status: 'done',
    ms: 5,
  },
  {
    id: 4,
    surface: 'Kit planner',
    name: 'Model step',
    detail:
      'rules, not a model asked for get_instrument, get_instrument, get_guide',
    status: 'done',
    ms: 602,
  },
  {
    id: 3,
    surface: 'Kit planner',
    name: 'search_guides',
    detail:
      '{"query":"surveying tide pool rocky coast water temperature clarity sample"}',
    status: 'done',
    ms: 4,
  },
  {
    id: 2,
    surface: 'Kit planner',
    name: 'search_instruments',
    detail:
      '{"query":"surveying tide pool rocky coast water temperature clarity sample","environment":"coast","inStock":true,"limit":8}',
    status: 'done',
    ms: 5,
  },
  {
    id: 1,
    surface: 'Kit planner',
    name: 'Model step',
    detail: 'rules, not a model asked for search_instruments, search_guides',
    status: 'done',
    ms: 601,
  },
];
