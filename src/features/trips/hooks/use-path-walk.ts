import type {RealTrip, TripSlug} from '#/features/trips/data/trips';

import {useEffect, useEffectEvent, useRef, useState} from 'react';

import {useLessMotion} from '#/hooks/use-less-motion';
import {
  beatAfter,
  goOn,
  onTheWay,
  walkBeats,
} from '#/features/trips/utils/walk-beats';

type Walk = Readonly<{
  slug?: TripSlug;
  plan?: number;
  beat: number;
  /** How many times it went along the path before. */
  round: number;
  /** It has walked enough, and rests until somebody asks. */
  rests?: boolean;
  /** Where the visitor left the light, in metres walked. */
  left?: number;
}>;

const START: Walk = {beat: 0, round: 0};

type UsePathWalkOptions = Readonly<{
  /** The AI does not have the light, and the map is in view. */
  free: boolean;
  /** The plan on the map, if there is one. The light then rests at first. */
  plan?: number;
}>;

/**
 * Walks the light along a path from stop to stop, twice. Then it rests, and so
 * does the graphics chip, until the visitor sends it off again. No AI is at work
 * in it: what it shows is the path and its forecast. It waits for the visitor
 * who asked for less motion, and for one who takes the light.
 */
export const usePathWalk = (
  trip: RealTrip,
  {free, plan}: UsePathWalkOptions,
) => {
  const lessMotion = useLessMotion();
  /** What the visitor asked for last, and with which plan on the map. */
  const [asked, setAsked] = useState<{plan?: number; playing: boolean}>();
  const [walk, setWalk] = useState<Walk>({slug: trip.slug, plan, ...START});
  const beats = walkBeats(trip);
  const {beat, round, rests, left} =
    walk.slug === trip.slug && walk.plan === plan ? walk : START;
  const now = beats[beat]!;
  const taken = asked !== undefined && asked.plan === plan;
  const playing =
    !rests && (taken ? asked.playing : plan === undefined && !lessMotion);
  const moving = playing && free;

  const paceMs = moving && now.at === undefined && now.near ? now.ms : 0;

  const goTo = (next: Partial<Walk>) =>
    setWalk({slug: trip.slug, plan, ...START, ...next});
  const setOffAt = useRef(0);
  const onBeatEnd = useEffectEvent(() =>
    goTo(goOn(beats, {beat, round}) ?? {beat, rests: true}),
  );
  useEffect(() => {
    if (!moving) return;
    setOffAt.current = performance.now();
    const timer = setTimeout(onBeatEnd, now.ms);
    return () => clearTimeout(timer);
  }, [moving, trip.slug, beat, round, now.ms]);

  return {
    metres: left ?? now.metres,
    /** The stop that the light is at, by its number. */
    at: left === undefined ? now.at : undefined,
    /** The map goes along with the light. */
    near: left === undefined && now.near,
    /** Milliseconds that the light takes to where it goes. */
    paceMs,
    /** The visitor has the light, with this plan on the map or without one. */
    taken,
    playing,
    moving,
    toggle: () => {
      setAsked({plan, playing: !playing});
      if (rests) goTo(START);
      else if (!playing && left !== undefined) {
        goTo({beat: beatAfter(beats, left)});
      }
      if (playing && paceMs > 0) {
        // It stays where it is, and does not hurry on to the next stop.
        const share = (performance.now() - setOffAt.current) / paceMs;
        const from = beats[beat - 1]?.metres ?? 0;
        goTo({beat, left: onTheWay(from, now.metres, share)});
      }
    },
    /** The visitor puts the light somewhere, and it stays there. */
    leaveAt: (metres: number) => {
      setAsked({plan, playing: false});
      goTo({beat: 0, left: metres});
    },
  };
};
