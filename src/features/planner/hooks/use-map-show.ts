import type {RefObject} from 'react';
import type {PlanRun} from '#/features/planner/utils/plan-run';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';

import {usePlanStage} from '#/features/planner/hooks/use-plan-stage';
import {useWalkShow} from '#/features/trips/hooks/use-walk-show';

type UseMapShowOptions = Readonly<{
  map: RefObject<Element | null>;
  trip: RealTrip;
  conditions?: TripConditions;
  /** The plan on the map. Without one, the light walks the path by itself. */
  run?: PlanRun;
}>;

/**
 * What the map shows: the path being walked, a plan as it comes about, or the
 * finished plan, over which the visitor can walk again.
 */
export const useMapShow = ({map, trip, conditions, run}: UseMapShowOptions) => {
  const stage = usePlanStage(run);
  const walk = useWalkShow({
    map,
    trip,
    conditions,
    plan: run && {id: run.id, scene: stage.scene},
  });

  return {
    ...walk,
    note: walk.note ?? stage.note,
    plan: stage.plan,
    /** Shows the end of the plan at once. */
    skip: stage.skip,
    usedAt: stage.usedAt,
  };
};
