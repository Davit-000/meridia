import type {Moment} from '#/features/planner/utils/plan-moments';
import type {PlanRun} from '#/features/planner/utils/plan-run';
import type {MapScene} from '#/features/trips/drawings/map-scene';

import {useState} from 'react';

import {useReveal} from '#/hooks/use-reveal';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {momentsOf} from '#/features/planner/utils/plan-moments';
import {TRIPS} from '#/features/trips/data/trips';
import {placeOfUse} from '#/features/trips/utils/instrument-checks';

const STOP_MS = 1100;
const CHECK_MS = 1300;

/** Which of the kit is used at which stop. Some of it is used all the way. */
const usedAtStops = ({trip: {place}, plan}: PlanRun) => {
  const {stops} = TRIPS[place];
  const used = new Map<number, Array<string>>();
  for (const {slug} of plan?.items ?? []) {
    const instrument = instrumentBySlug(slug);
    const stop = instrument && placeOfUse(instrument, stops);
    if (!stop) continue;
    const at = stops.indexOf(stop);
    used.set(at, [...(used.get(at) ?? []), instrument.name]);
  }
  return used;
};

/**
 * Plays a run on the map at a pace that can be read. Each move of the light is
 * a stop whose conditions were looked up, or an instrument that is checked
 * against them.
 */
export const usePlanStage = (run?: PlanRun) => {
  const trip = run && TRIPS[run.trip.place];
  const moments = run && trip ? momentsOf(run.steps, trip, run.conditions) : [];
  const stay = (index: number) => {
    const moment = moments[index];
    if (!moment) return 0;
    return moment.fits === undefined ? STOP_MS : CHECK_MS;
  };
  /** The run whose moments the visitor did not want to wait for. */
  const [skipped, setSkipped] = useState<number>();
  const skips = run !== undefined && skipped === run.id;
  const shown = useReveal(moments.length, (index) => stay(index - 1), run?.id);
  const reached = skips ? moments.length : shown;
  const seen = useReveal(
    reached,
    (index) => (index < reached - 1 ? 0 : stay(index)),
    run?.id,
  );
  const left = skips ? moments.length : seen;
  const caughtUp = left === moments.length;
  const plan = caughtUp ? run?.plan : undefined;
  const now: Moment | undefined = moments[reached - 1];
  const running = run !== undefined && run.endedAt === undefined;
  const following = run !== undefined && !plan && (running || !caughtUp);

  const known = new Set(
    plan && trip
      ? trip.stops.keys()
      : moments.slice(0, reached).flatMap(({learns}) => learns ?? []),
  );
  const scene: MapScene = {
    light: plan && trip ? trip.path.at(-1)![2] : (now?.metres ?? 0),
    paceMs: 0,
    byAi: true,
    following,
    near: false,
    moving: false,
    known,
    searching: Boolean(now?.searched) && !caughtUp,
  };

  return {
    /** Shows the end at once. */
    skip: () => setSkipped(run?.id),
    scene,
    note: following && !caughtUp ? now : undefined,
    plan,
    usedAt: run && plan ? usedAtStops(run) : undefined,
  };
};
