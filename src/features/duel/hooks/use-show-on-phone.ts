import type {RefObject} from 'react';

import {useEffect, useRef} from 'react';

/**
 * Brings the part of the page into view that a press was about. The buttons of
 * the first screen stand below the map, or below a long list.
 */
export const useShowOnPhone = (
  place: RefObject<HTMLElement | null>,
  part: string,
) => {
  const last = useRef(part);
  useEffect(() => {
    if (last.current === part) return;
    const ended = last.current === 'night';
    last.current = part;
    const {top = 0} = place.current?.getBoundingClientRect() ?? {};
    // The end of a night appears where the visitor is looking.
    if (ended || (top >= 0 && top < window.innerHeight / 2)) return;
    place.current?.scrollIntoView({block: 'start'});
  }, [place, part]);
};
