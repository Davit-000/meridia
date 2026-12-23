import type {RefObject} from 'react';
import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {LightNoteProps} from '#/features/trips/views/light-note';

import {useOnScreen} from '#/hooks/use-on-screen';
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

type UseWalkShowOptions = Readonly<{
  map: RefObject<Element | null>;
  trip: RealTrip;
  conditions?: TripConditions;
  /**
   * The plan on the map, which has the light first. Once it is finished, the
   * visitor can walk over it. Without one, the light walks by itself.
   */
  plan?: Readonly<{id: number; scene: MapScene}>;
  /** Something else is on the map, so nothing walks. */
  asleep?: boolean;
}>;

/** What the map shows while the light walks the path, and who has the light. */
export const useWalkShow = ({
  map,
  trip,
  conditions,
  plan,
  asleep = false,
}: UseWalkShowOptions) => {
  const isFree = !plan?.scene.following;
  const onScreen = useOnScreen(map);
  const walk = usePathWalk(trip, {
    free: onScreen && isFree && !asleep,
    plan: plan?.id,
  });
  const walks = isFree && (!plan || walk.taken);
  const planned = plan?.scene ?? QUIET;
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
  const note: LightNoteProps | undefined = stop && {
    title: stop.name,
    detail: stopFacts(stop, weather),
  };

  return {
    scene,
    note,
    /** The stop that the note is about. */
    noteAt: at,
    playing: isFree && walk.playing,
    /** Missing while the light belongs to the AI. */
    walk: isFree ? {onToggle: walk.toggle, onLeaveAt: walk.leaveAt} : undefined,
  };
};
