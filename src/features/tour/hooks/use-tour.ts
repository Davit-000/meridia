import {useSyncExternalStore} from 'react';
import {createAtom, useSelector} from '@tanstack/react-store';

const KEY = 'meridian:tour';

/** The script's button loads the page again, and the tour goes on after it. */
const kept = () => {
  try {
    const stop = sessionStorage.getItem(KEY);
    return stop === null ? null : Number(stop);
  } catch {
    return null;
  }
};

const stopAtom = createAtom<number | null>(
  typeof window === 'undefined' ? null : kept(),
);

export const goToStop = (stop: number | null) => {
  try {
    if (stop === null) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, String(stop));
  } catch {
    // Without storage, the tour lasts as long as the page.
  }
  stopAtom.set(stop);
};

const never = () => () => {};

/** The stop the tour is at, or null while nobody takes it. */
export const useTourStop = () => {
  const stop = useSelector(stopAtom);
  // The server knows of no tour, so the first render has none either.
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return hydrated ? stop : null;
};
