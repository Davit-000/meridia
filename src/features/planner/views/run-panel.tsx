import type {FC} from 'react';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanRun} from '#/features/planner/utils/plan-run';

import {FastForwardIcon, PencilIcon, SquareIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {KitSummary} from '#/features/planner/views/kit-summary';
import {NoKit} from '#/features/planner/views/no-kit';
import {TripLine} from '#/features/planner/views/trip-line';

type RunPanelProps = Readonly<{
  run: PlanRun;
  /** The AI is still at work. */
  working: boolean;
  /** The plan, once the map has shown how it came about. */
  plan?: KitPlan;
  onStop: () => void;
  onSkip: () => void;
  onChange: () => void;
}>;

/** What stands in place of the trip's form from the press to the kit. */
export const RunPanel: FC<RunPanelProps> = ({
  run,
  working,
  plan,
  onStop,
  onSkip,
  onChange,
}) => {
  if (!plan) {
    return (
      <>
        {/* Two buttons, so that a press on Stop never lands on the other. */}
        {working ? (
          <Button
            key="stop"
            variant="outline"
            className="self-start"
            onClick={onStop}
          >
            <SquareIcon data-icon="inline-start" />
            Stop
          </Button>
        ) : (
          <Button
            key="skip"
            variant="outline"
            className="self-start"
            onClick={onSkip}
          >
            <FastForwardIcon data-icon="inline-start" />
            Show the kit now
          </Button>
        )}
        <TripLine trip={run.trip} />
      </>
    );
  }
  return (
    <>
      {plan.items.length > 0 ? (
        <KitSummary run={run} plan={plan} />
      ) : (
        <NoKit gaps={plan.gaps} />
      )}
      <Button
        variant="link"
        className="h-auto self-start p-0 text-sm has-[>svg]:px-0"
        onClick={onChange}
      >
        <PencilIcon data-icon="inline-start" />
        Change the trip
      </Button>
    </>
  );
};
