import type {TripSlug} from '#/features/trips/data/trips';

import {useEffect} from 'react';
import {useHydrated} from '@tanstack/react-router';
import {createAtom, useSelector} from '@tanstack/react-store';

import {TRIP_SLUGS} from '#/features/trips/data/trips';

const KEY = 'meridian:place';
const [FIRST] = TRIP_SLUGS;

const kept = () => {
  try {
    const place = sessionStorage.getItem(KEY);
    return TRIP_SLUGS.find((slug) => slug === place) ?? FIRST;
  } catch {
    return FIRST;
  }
};

const placeAtom = createAtom<TripSlug>(
  typeof window === 'undefined' ? FIRST : kept(),
);

export const choosePlace = (place: TripSlug) => {
  try {
    sessionStorage.setItem(KEY, place);
  } catch {
    // Without storage, the choice lasts as long as the page.
  }
  placeAtom.set(place);
};

/** The path that the visitor chose, for the game and for the planner. */
export const useChosenPlace = () => {
  const place = useSelector(placeAtom);
  // The server knows of no choice, so the first render has none either.
  const hydrated = useHydrated();
  return hydrated ? place : FIRST;
};

/**
 * Chooses the path that an AI is at work on, for as long as its page is open. A
 * visitor who chose another one elsewhere so finds what they waited for.
 */
export const useStayAt = (place: TripSlug | undefined) => {
  useEffect(() => {
    if (place) choosePlace(place);
  }, [place]);
};
