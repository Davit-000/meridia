import type {PlanStep} from '#/features/planner/utils/plan-kit';

import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

/** One place the guide goes to, because a lookup returned what is there. */
export type Visit = Readonly<{
  slug: string;
  step: PlanStep;
  /** The lookup was about this instrument alone. */
  close: boolean;
}>;

/**
 * Where the lookups lead, in their order. What a search returns a second time
 * is passed by, and a closer look at an instrument leads back to it.
 */
export const visitsOf = (
  steps: ReadonlyArray<PlanStep>,
): ReadonlyArray<Visit> => {
  const been = new Set<string>();
  return steps.flatMap((step) => {
    const close = step.name === TOOL.getInstrument;
    return step.found.flatMap(({slug}) => {
      if (been.has(slug) && !close) return [];
      been.add(slug);
      return {slug, step, close};
    });
  });
};
