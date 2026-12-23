import type {RefObject} from 'react';

import {useEffect, useRef} from 'react';

type Places = Readonly<{
  map: RefObject<HTMLElement | null>;
  panel: RefObject<HTMLElement | null>;
}>;

/**
 * Brings into view what a press was about: the list to pack from, and the map
 * when the night begins. The buttons stand below the map, or below a long list.
 */
export const useShowPart = (part: string | undefined, {map, panel}: Places) => {
  const last = useRef(part);
  useEffect(() => {
    const before = last.current;
    last.current = part;
    if (before === part || before === undefined) return;
    const target =
      part === 'night'
        ? map.current
        : part === 'pack' && before !== 'waiting'
          ? panel.current
          : null;
    if (!target || !panel.current) return;
    const seen = panel.current.getBoundingClientRect();
    // The night begins by itself. A visitor who went on to the catalog stays.
    if (
      part === 'night' &&
      (seen.bottom < 0 || seen.top > window.innerHeight)
    ) {
      return;
    }
    const {top} = target.getBoundingClientRect();
    if (top >= 0 && top < window.innerHeight / 2) return;
    target.scrollIntoView({block: 'start'});
  }, [map, panel, part]);
};
