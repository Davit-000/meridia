import type {FC} from 'react';

import {BackpackIcon} from 'lucide-react';

import {AiTaskStatus} from '#/components/common/ai-task-status';
import {SectionCard} from '#/components/common/section-card';
import {ToolStep} from '#/components/common/tool-step';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';
import {TripForm} from '#/features/planner/forms/trip-form/trip-form';
import {useKitPlanner} from '#/features/planner/hooks/use-kit-planner';
import {PlanCard} from '#/features/planner/views/plan-card';
import {ScriptedOffer} from '#/features/scripted-demo/views/scripted-offer';
import {TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';

export const KitPlanner: FC = () => {
  const {plan, steps, status, problem, makePlan, stop} = useKitPlanner();
  const untouched = status === 'idle' && !plan && !problem;

  return (
    <div className="grid items-start gap-8 @4xl/page:grid-cols-[5fr_6fr]">
      <div className="flex flex-col gap-4">
        <SectionCard title="Your trip">
          <TripForm
            planning={status !== 'idle'}
            onPlan={makePlan}
            onStop={stop}
          />
        </SectionCard>
        <ScriptedOffer />
      </div>
      <div className="flex flex-col gap-6">
        {steps.length > 0 ? (
          <div
            role="group"
            aria-label="What your AI looked up"
            className="flex flex-col gap-2"
          >
            {steps.map((step) => (
              <ToolStep
                key={step.id}
                title={TOOL_TITLES[step.name] ?? step.name}
                input={step.arguments}
                status={step.status}
              />
            ))}
          </div>
        ) : null}
        <AiTaskStatus
          status={status}
          running="Your AI is working on the kit"
          problem={problem}
        />
        {plan ? <PlanCard plan={plan} /> : null}
        {untouched ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BackpackIcon />
              </EmptyMedia>
              <EmptyTitle>The plan appears here</EmptyTitle>
              <EmptyDescription>
                With a reason for each instrument. The shop checks every pick
                against its stock and adds up the price and the weight itself.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : null}
      </div>
    </div>
  );
};
