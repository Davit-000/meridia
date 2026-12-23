import type {DuelRun} from '#/features/duel/utils/duel-run';
import type {MapScene} from '#/features/trips/drawings/map-scene';

import {useState} from 'react';

import {
  freezingHeight,
  nightBeats,
  weatherAt,
} from '#/features/duel/utils/night-beats';
import {useReveal} from '#/hooks/use-reveal';
import {TRIPS} from '#/features/trips/data/trips';

/** Plays a game on the map at a pace that can be read. */
export const useNightShow = (run?: DuelRun) => {
  const beats = run ? nightBeats(run.duel) : [];
  /** The game whose night the visitor did not want to wait for. */
  const [skipped, setSkipped] = useState<number>();
  const shown = useReveal(
    beats.length,
    (index) => beats[index - 1]?.ms ?? 0,
    run?.id,
  );
  const seen = useReveal(
    shown,
    (index) => (index < shown - 1 ? 0 : (beats[index]?.ms ?? 0)),
    run?.id,
  );
  if (!run) return null;

  const {place} = run.duel;
  const over = skipped === run.id || seen === beats.length;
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
  return {
    scene,
    now,
    /** All that happened until now, in its order. */
    past: beats.slice(0, reached),
    over,
    skip: () => setSkipped(run.id),
    /** At each stop, the cold at this hour. */
    weather: {
      stops: TRIPS[place].stops.map((_stop, index) => ({
        coldestC: weatherAt(place, index, now.hour).degreesC,
      })),
    },
  };
};
