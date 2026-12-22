import {useEffect} from 'react';
import {useRouter} from '@tanstack/react-router';

/** Below this width the chat takes the whole screen: see its `sm:` width. */
const COVERS_PAGE = '(width < 40rem)';

/** Closes a chat that covers the page when a page is opened from it. */
export const useUncoveredPage = (open: boolean, close: () => void) => {
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    return router.subscribe('onBeforeNavigate', () => {
      if (window.matchMedia(COVERS_PAGE).matches) close();
    });
  }, [router, open, close]);
};
