import {useHydrated} from '@tanstack/react-router';
import {createAtom, useSelector} from '@tanstack/react-store';

const KEY = 'meridian:tour';

/** The script's button loads the page again, and the tour goes on after it. */
const kept = () => {
  try {
    const step = sessionStorage.getItem(KEY);
    return step === null ? null : Number(step);
  } catch {
    return null;
  }
};

const stepAtom = createAtom<number | null>(
  typeof window === 'undefined' ? null : kept(),
);

export const goToStep = (step: number | null) => {
  try {
    if (step === null) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, String(step));
  } catch {
    // Without storage, the tour lasts as long as the page.
  }
  stepAtom.set(step);
};

/** The step the tour is at, or null while nobody takes it. */
export const useTourStep = () => {
  const step = useSelector(stepAtom);
  // The server knows of no tour, so the first render has none either.
  const hydrated = useHydrated();
  return hydrated ? step : null;
};
