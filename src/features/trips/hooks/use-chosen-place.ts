import type {TripSlug} from '#/features/trips/data/trips';

import {useEffect} from 'react';
import {createIsomorphicFn} from '@tanstack/react-start';
import {getCookie} from '@tanstack/react-start/server';
import {createAtom, useSelector} from '@tanstack/react-store';

import {TRIP_SLUGS} from '#/features/trips/data/trips';

/**
 * A cookie, so that the server knows it too. It would send the first path
 * otherwise, and the page would show another map a moment later.
 */
const COOKIE = 'meridian_place';

const placeNamed = (name: string | undefined) =>
  TRIP_SLUGS.find((slug) => slug === name) ?? TRIP_SLUGS[0];

const kept = () => {
  const [, name] =
    new RegExp(`(?:^|; )${COOKIE}=([^;]*)`).exec(document.cookie) ?? [];
  return placeNamed(name);
};

/** The browser's own. The server has many visitors, and reads their cookies. */
const placeAtom = createAtom<TripSlug>(
  typeof window === 'undefined' ? TRIP_SLUGS[0] : kept(),
);

const placeOf = createIsomorphicFn()
  .server((_place: TripSlug) => placeNamed(getCookie(COOKIE)))
  .client((place: TripSlug) => place);

export const choosePlace = (place: TripSlug) => {
  document.cookie = `${COOKIE}=${place}; path=/; samesite=lax`;
  placeAtom.set(place);
};

/** The path that the visitor chose, for the game and for the planner. */
export const useChosenPlace = () => placeOf(useSelector(placeAtom));

/**
 * Chooses the path that an AI is at work on, for as long as its page is open. A
 * visitor who chose another one elsewhere so finds what they waited for.
 */
export const useStayAt = (place: TripSlug | undefined) => {
  useEffect(() => {
    if (place) choosePlace(place);
  }, [place]);
};
