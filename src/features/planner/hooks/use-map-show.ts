import type {RefObject} from 'react';
import type {PlanRun} from '#/features/planner/utils/plan-run';
import type {Moment} from '#/features/planner/utils/plan-moments';
import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';

import {useOnScreen} from '#/hooks/use-on-screen';
import {usePlanStage} from '#/features/planner/hooks/use-plan-stage';
import {usePathWalk} from '#/features/trips/hooks/use-path-walk';
import {stopFacts} from '#/features/trips/utils/stop-facts';

const QUIET: MapScene = {
  light: 0,
  paceMs: 0,
  byAi: false,
  following: false,
  near: false,
  moving: false,
  known: new Set(),
  searching: false,
};

type UseMapShowOptions = Readonly<{
  map: RefObject<Element | null>;
  trip: RealTrip;
  conditions?: TripConditions;
  /** The plan on the map. Without one, the light walks the path by itself. */
  run?: PlanRun;
  /** Something else is on the map, so nothing walks. */
  asleep?: boolean;
}>;

/**
 * What the map shows: the path being walked, a plan as it comes about, or the
 * finished plan, over which the visitor can walk again.
 */
export const useMapShow = ({
  map,
  trip,
  conditions,
  run,
  asleep = false,
}: UseMapShowOptions) => {
  const stage = usePlanStage(run);
  const isFree = !run || !stage.scene.following;
  const onScreen = useOnScreen(map);
  const walk = usePathWalk(trip, {
    free: onScreen && isFree && !asleep,
    plan: run?.id,
  });
  const walks = isFree && (!run || walk.taken);
  const planned = run ? stage.scene : QUIET;
  const at = walks ? walk.at : undefined;

  const scene: MapScene = walks
    ? {
        ...planned,
        light: walk.metres,
        paceMs: walk.paceMs,
        near: walk.near,
        moving: walk.moving,
      }
    : planned;
  const stop = at === undefined ? undefined : trip.stops[at];
  const weather = at === undefined ? undefined : conditions?.stops[at];
  const walkNote: Pick<Moment, 'title' | 'detail' | 'fits'> | undefined =
    stop && {title: stop.name, detail: stopFacts(stop, weather)};

  return {
    scene,
    note: walks ? walkNote : stage.note,
    /** The stop that the note is about. */
    noteAt: at,
    playing: isFree && walk.playing,
    /** Missing while the light belongs to the AI. */
    walk: isFree ? {onToggle: walk.toggle, onLeaveAt: walk.leaveAt} : undefined,
    plan: stage.plan,
    /** Shows the end of the plan at once. */
    skip: stage.skip,
    usedAt: stage.usedAt,
  };
};
