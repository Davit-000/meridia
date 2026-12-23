import type {RefObject} from 'react';

import {useEffect, useRef} from 'react';

/**
 * Moves the focus to a part of the page whose content was exchanged, since the
 * button that was pressed is gone. A visitor who is busy elsewhere keeps it,
 * unless only a press can end this part, which `always` says.
 */
export const usePanelFocus = (
  panel: RefObject<HTMLElement | null>,
  /** What it shows. Missing while nobody has pressed anything yet. */
  part: string | undefined,
  always: boolean,
) => {
  const last = useRef({part, always});
  useEffect(() => {
    if (last.current.part === part) return;
    if (last.current.part === undefined) {
      last.current = {part, always};
      return;
    }
    const lost =
      document.activeElement === document.body || last.current.always;
    last.current = {part, always};
    if (lost) panel.current?.focus({preventScroll: true});
  }, [panel, part, always]);
};
