import type {Answer} from '#/features/raid/utils/read-answer';

import {
  DEFENCES,
  FIRST_ON_SERVER,
  defenceIndex,
} from '#/features/raid/data/defences';

/** What the boat does next. `at` counts the defences. */
export type VoyageStep = Readonly<
  | {do: 'open'; at: number}
  | {do: 'stop'; at: number}
  | {do: 'arrive'}
  | {do: 'lose'}
>;

/**
 * The way of one call through the defences. The server checks them in this order
 * and names the one that refused, so those before it have let the call pass.
 */
export const voyageOf = (
  answer: Answer,
  from = FIRST_ON_SERVER,
): ReadonlyArray<VoyageStep> => {
  if (answer.kind === 'unclear') return [{do: 'lose'}];
  const end =
    answer.kind === 'stopped' ? defenceIndex(answer.at) : DEFENCES.length;
  const opened = Array.from({length: end - from}, (_, index) => ({
    do: 'open' as const,
    at: from + index,
  }));
  return [
    ...opened,
    answer.kind === 'stopped' ? {do: 'stop', at: end} : {do: 'arrive'},
  ];
};
