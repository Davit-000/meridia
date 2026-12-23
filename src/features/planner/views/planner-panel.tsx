import type {FC} from 'react';
import type {PlannerScreen} from '#/features/planner/hooks/use-planner-screen';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanRun} from '#/features/planner/utils/plan-run';

import {ArrowLeftIcon} from 'lucide-react';

import {AiTaskStatus} from '#/components/common/ai-task-status';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {TripForm} from '#/features/planner/forms/trip-form/trip-form';
import {BRIEF_PLAN_REQUESTS} from '#/features/planner/utils/plan-run';
import {foundIn} from '#/features/planner/views/plan-log';
import {usePlanner} from '#/features/planner/views/planner-provider';
import {RunMeter} from '#/features/planner/views/run-meter';
import {RunPanel} from '#/features/planner/views/run-panel';
import {kitTotals} from '#/features/reservations/utils/kit';
import {TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';
import {formatPrice, formatWeight} from '#/utils/format';

/** What just happened on the map, for a screen reader. */
const newsOf = ({steps, plan}: PlanRun) => {
  if (plan) {
    const {priceUsd, weightGrams} = kitTotals(plan.items);
    const count = plan.items.length;
    return count > 0
      ? `The plan is ready. ${count} ${count === 1 ? 'instrument' : 'instruments'}, ${formatPrice(priceUsd)} and ${formatWeight(weightGrams)} together.`
      : 'No kit suits this trip.';
  }
  const last = steps.findLast(({status}) => status === 'done');
  return last
    ? [TOOL_TITLES[last.name], foundIn(last)].filter(Boolean).join('. ')
    : '';
};

type PlannerPanelProps = Readonly<{
  screen: PlannerScreen;
  /** The plan, once the map has shown how it came about. */
  plan?: KitPlan;
  onSkip: () => void;
  onBack: () => void;
}>;

/** Beside the map: the trip and its button, the run, and then the kit. */
export const PlannerPanel: FC<PlannerPanelProps> = ({
  screen: {form, trip, open, setOpen, shown, working},
  plan,
  onSkip,
  onBack,
}) => {
  const {run, status, problem, stop, clear} = usePlanner();
  const replaying = shown?.plan !== undefined && !plan;

  return (
    <>
      <div className="flex flex-col gap-3">
        {shown ? (
          <RunPanel
            run={shown}
            working={working}
            plan={plan}
            onStop={stop}
            onSkip={onSkip}
            onChange={() => {
              clear();
              setOpen(true);
            }}
          />
        ) : (
          <TripForm
            form={form}
            trip={trip}
            open={open}
            onOpenChange={setOpen}
            waiting={status === 'waiting'}
            onStop={stop}
          />
        )}
        <AiTaskStatus
          status={replaying ? 'running' : status}
          running={
            replaying
              ? 'The plan is ready. The map shows how it came about'
              : `${run ? ANSWERER_WORDS[run.answerer].subject : 'The AI'} is planning your kit`
          }
          problem={problem}
        />
        {run && !shown && !problem && status === 'idle' ? (
          <Text role="status">
            You stopped the plan. Below is what was looked up until then.
          </Text>
        ) : null}
        {run ? <RunMeter key={run.id} run={run} playing={replaying} /> : null}
        <Text role="status" className="sr-only">
          {run ? newsOf(run) : null}
        </Text>
      </div>
      <div className="flex flex-col items-start gap-3">
        {shown ? null : <AiOffer compact requests={BRIEF_PLAN_REQUESTS} />}
        {working ? null : (
          <Button
            variant="link"
            className="h-auto p-0 text-sm has-[>svg]:px-0"
            onClick={onBack}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back to the game
          </Button>
        )}
      </div>
    </>
  );
};
