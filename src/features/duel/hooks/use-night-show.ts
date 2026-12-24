import type {DuelRun} from '#/features/duel/utils/duel-run';
import type {MapFailure} from '#/features/trips/views/trip-map';
import type {MapScene} from '#/features/trips/drawings/map-scene';

import {useEffect, useState} from 'react';

import {
  freezingHeight,
  nightBeats,
  weatherAt,
} from '#/features/duel/utils/night-beats';
import {useReveal} from '#/hooks/use-reveal';
import {TRIPS} from '#/features/trips/data/trips';

/** The last game that was seen to its end. Nobody has to watch it twice. */
let lastSeen = 0;

/**
 * Plays a game on the map at a pace that can be read. Until it is `ready`, the
 * night stands still at its start, or nobody would see what stops there.
 */
export const useNightShow = (run: DuelRun | undefined, ready: boolean) => {
  const beats = run ? nightBeats(run.duel) : [];
  /** The game whose night is over, since the visitor did not want to wait. */
  const [skipped, setSkipped] = useState<number | undefined>(lastSeen);
  const [replays, setReplays] = useState(0);
  const playing = run && `${run.id}.${replays}`;
  const shown = useReveal(
    ready ? beats.length : 0,
    (index) => beats[index - 1]?.ms ?? 0,
    playing,
  );
  const seen = useReveal(
    shown,
    (index) => (index < shown - 1 ? 0 : (beats[index]?.ms ?? 0)),
    playing,
  );
  const over =
    run !== undefined && (skipped === run.id || seen === beats.length);
  useEffect(() => {
    if (over) lastSeen = run.id;
  }, [over, run]);
  if (!run) return null;

  const {place} = run.duel;
  const reached = over ? beats.length : Math.max(1, shown);
  const now = beats[reached - 1]!;
  const isWay = now.stop === undefined;
  const scene: MapScene = {
    light: now.metres,
    paceMs: isWay && !over ? now.ms : 0,
    byAi: false,
    following: false,
    near: !over,
    moving: !over,
    known: new Set(),
    searching: false,
    rival: true,
    freezingAbove: freezingHeight(place, now.hour),
  };
  const past = beats.slice(0, reached);
  const outAt = new Map<number, number>();
  for (const {stop, failed} of past) {
    if (failed) outAt.set(stop!, (outAt.get(stop!) ?? 0) + failed.sides.length);
  }
  const failure: MapFailure | undefined =
    now.failed && !over
      ? {
          at: now.stop!,
          id: `${playing} ${reached}`,
          lights: now.failed.sides.map((side) =>
            side === 'mine' ? 'left' : 'right',
          ),
        }
      : undefined;
  return {
    scene,
    failure,
    outAt,
    now,
    /** All that happened until now, in its order. */
    past,
    over,
    skip: () => setSkipped(run.id),
    again: () => {
      setSkipped(undefined);
      setReplays(replays + 1);
    },
    /** At each stop, the cold at this hour. */
    weather: {
      stops: TRIPS[place].stops.map((_stop, index) => ({
        coldestC: weatherAt(place, index, now.hour).degreesC,
      })),
    },
  };
};
