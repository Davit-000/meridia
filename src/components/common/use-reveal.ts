import {useEffect, useState} from 'react';

/**
 * Counts up to `count` with a pause before each step, so that a result can be
 * followed. It starts over for another `run`. A visitor who asked for less
 * motion gets all of it at once.
 */
export const useReveal = (
  count: number,
  pause: number | ((index: number) => number),
  run?: unknown,
) => {
  const [progress, setProgress] = useState({run, shown: 0});
  const shown = progress.run === run ? progress.shown : 0;
  const ms = typeof pause === 'number' ? pause : pause(shown);

  useEffect(() => {
    if (shown >= count) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(
      () => setProgress({run, shown: still ? count : shown + 1}),
      still ? 0 : ms,
    );
    return () => clearTimeout(timer);
  }, [run, shown, count, ms]);

  return Math.min(shown, count);
};
