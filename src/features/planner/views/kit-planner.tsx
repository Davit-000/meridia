import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanStep} from '#/features/planner/utils/plan-kit';

import {useState} from 'react';

import {TripForm} from '#/features/planner/forms/trip-form/trip-form';
import {PlanView} from '#/features/planner/views/plan-card';
import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';
import {TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';
import {ScriptedOffer} from '#/features/scripted-demo/views/scripted-offer';

const EDGES: Record<PlanStep['status'], string> = {
  running: 'border-primary',
  done: 'border-secondary',
  failed: 'border-destructive',
};

const describeArguments = (args: PlanStep['arguments']) =>
  Object.entries(args)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(', ');

export const Planner: FC = () => {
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
      setPlan(await planKit(session, trip, signal, noteStep));
    });
  };

  return (
    <div className="grid items-start gap-x-14 gap-y-8 lg:grid-cols-[5fr_6fr]">
      <div className="flex flex-col gap-4">
        <TripForm
          planning={status !== 'idle'}
          onPlan={makePlan}
          onStop={stop}
        />
        <ScriptedOffer />
      </div>
      <div className="flex flex-col gap-6">
        {steps.length > 0 ? (
          <ol
            aria-label="What your AI looked up"
            className="flex flex-col gap-2 text-sm"
          >
            {steps.map((step) => (
              <li
                key={step.id}
                data-status={step.status}
                className={`border-l-3 pl-3.5 wrap-anywhere ${EDGES[step.status]}`}
              >
                <strong>{TOOL_TITLES[step.name]}</strong>{' '}
                <span className="text-muted-foreground">
                  {describeArguments(step.arguments)}
                </span>
              </li>
            ))}
          </ol>
        ) : null}
        <p role="status" className="empty:hidden">
          {status === 'waiting' ? 'Connect your AI to start the plan' : null}
          {status === 'running' ? 'Your AI is working on the kit' : null}
        </p>
        {problem ? (
          <p role="alert" className="text-destructive">
            {problem}
          </p>
        ) : null}
        {plan ? <PlanView plan={plan} /> : null}
        {status === 'idle' && !plan && !problem ? (
          <p className="max-w-[62ch] text-muted-foreground">
            The plan appears here, with a reason for each instrument. The shop
            checks every pick against its stock and adds up the price and the
            weight itself.
          </p>
        ) : null}
      </div>
    </div>
  );
};
