import type {RefObject} from 'react';

import {useEffect, useRef} from 'react';

/**
 * Moves the focus to a part of the page whose content was exchanged, since the
 * button that was pressed is gone. `always` for a part that a press opened.
 */
export const usePanelFocus = (
  panel: RefObject<HTMLElement | null>,
  part: string,
  always: boolean,
) => {
  const last = useRef({part, always});
  useEffect(() => {
    if (last.current.part === part) return;
    const lost =
      document.activeElement === document.body || last.current.always;
    last.current = {part, always};
    if (lost) panel.current?.focus({preventScroll: true});
  }, [panel, part, always]);
};
