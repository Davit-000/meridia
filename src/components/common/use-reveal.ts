import {useEffect, useState} from 'react';

/**
 * Counts up to `count`, one step each `ms`, so that a result can be followed.
 * A visitor who asked for less motion gets all of it at once.
 */
export const useReveal = (count: number, ms: number) => {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (shown >= count) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(
      () => setShown(still ? count : shown + 1),
      still ? 0 : ms,
    );
    return () => clearTimeout(timer);
  }, [shown, count, ms]);

  return Math.min(shown, count);
};
