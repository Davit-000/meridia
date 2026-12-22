import type {FocusEvent} from 'react';

import {useEffect, useRef} from 'react';

/**
 * Keeps the focus in the panel when the control that had it goes away, as the
 * buttons of an approval do once they are pressed.
 */
export const useKeptFocus = () => {
  const panel = useRef<HTMLDivElement>(null);
  const focused = useRef<Element>(null);

  // After every render, since any of them can remove the control.
  useEffect(() => {
    if (!focused.current || focused.current.isConnected) return;
    focused.current = null;
    if (document.activeElement === document.body) panel.current?.focus();
  });

  return {
    ref: panel,
    onFocus: ({target}: FocusEvent) => {
      focused.current = target;
    },
    onBlur: () => {
      focused.current = null;
    },
  };
};
