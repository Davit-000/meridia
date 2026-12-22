import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanStep} from '#/features/planner/utils/plan-kit';

import {useState} from 'react';

import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';

/** One plan at a time, with the lookups the visitor's AI makes for it. */
export const useKitPlanner = () => {
  const [plan, setPlan] = useState<KitPlan>();
  const [steps, setSteps] = useState<ReadonlyArray<PlanStep>>([]);
  const {start, stop, status, problem} = useVisitorAi();

  const noteStep = (step: PlanStep) =>
    setSteps((known) =>
      known.some(({id}) => id === step.id)
        ? known.map((old) => (old.id === step.id ? step : old))
        : [...known, step],
    );

  const makePlan = (trip: Trip) => {
    setPlan(undefined);
    setSteps([]);
    start(async (session, signal) => {
      const {planKit} = await import('#/features/planner/utils/plan-kit');
      const made = await planKit(session, trip, signal, noteStep);
      signal.throwIfAborted();
      setPlan(made);
    });
  };

  // A run that was stopped or failed never reports on the lookup it was in.
  const settledSteps =
    status === 'running'
      ? steps
      : steps.map((step) =>
          step.status === 'running'
            ? {...step, status: 'failed' as const}
            : step,
        );

  return {plan, steps: settledSteps, status, problem, makePlan, stop};
};
