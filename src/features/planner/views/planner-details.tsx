import type {FC} from 'react';
import type {PlannerScreen} from '#/features/planner/hooks/use-planner-screen';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';

import {LeftBehind} from '#/features/planner/views/left-behind';
import {PlanCard} from '#/features/planner/views/plan-card';
import {PlanLog} from '#/features/planner/views/plan-log';
import {usePlanner} from '#/features/planner/views/planner-provider';
import {fitCheckOf} from '#/features/trips/utils/instrument-checks';

type PlannerDetailsProps = Readonly<{screen: PlannerScreen; plan?: KitPlan}>;

/** Below the map: the plan with its reasons, and how it was made. */
export const PlannerDetails: FC<PlannerDetailsProps> = ({
  screen: {place, shown},
  plan,
}) => {
  const {run} = usePlanner();
  const checkFit = shown && fitCheckOf(place, shown.conditions);
  if (!run) return null;

  return (
    <div className="flex flex-col gap-6">
      {plan && plan.items.length > 0 ? (
        <PlanCard plan={plan} checkOf={(item) => checkFit?.(item)?.text} />
      ) : null}
      {plan ? <LeftBehind run={run} /> : null}
      <PlanLog run={run} />
    </div>
  );
};
