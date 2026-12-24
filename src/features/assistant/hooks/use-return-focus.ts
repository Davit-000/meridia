import {useEffect, useRef} from 'react';

/**
 * Gives the focus back to what opened a panel once it has closed, or to the
 * panel's own button when that is gone, as after a link to another page.
 */
export const useReturnFocus = (open: boolean) => {
  const opener = useRef<Element>(null);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  useEffect(() => {
    wasOpen.current = open;
  }, [open]);

  return {
    /** For the button that the panel has on every page. */
    button,
    /** Before the panel opens. */
    remember: () => {
      if (!wasOpen.current) opener.current = document.activeElement;
    },
    giveBack: () => {
      // The visitor is somewhere else already.
      if (document.activeElement !== document.body) return;
      for (const target of [opener.current, button.current]) {
        if (!(target instanceof HTMLElement) || target === document.body) {
          continue;
        }
        target.focus({preventScroll: true});
        if (document.activeElement === target) return;
      }
    },
  };
};
