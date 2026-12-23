import type {RefObject} from 'react';

import {useEffect, useRef} from 'react';

/**
 * Brings the part of the page into view that a press was about. The buttons of
 * the first screen stand below the map, or below a long list.
 */
export const useShowOnPhone = (
  place: RefObject<HTMLElement | null>,
  part: string | undefined,
) => {
  const last = useRef(part);
  useEffect(() => {
    if (last.current === part) return;
    // The end of a night appears where the visitor is looking, and a page that
    // was loaded again stays where it was.
    const stays = last.current === 'night' || last.current === undefined;
    last.current = part;
    const {top = 0} = place.current?.getBoundingClientRect() ?? {};
    if (stays || (top >= 0 && top < window.innerHeight / 2)) return;
    place.current?.scrollIntoView({block: 'start'});
  }, [place, part]);
};
