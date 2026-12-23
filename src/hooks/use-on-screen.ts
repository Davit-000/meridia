import type {RefObject} from 'react';

import {useEffect, useState} from 'react';

/** Whether a part of the page can be seen now: it is in view, and so is the tab. */
export const useOnScreen = (place: RefObject<Element | null>) => {
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    if (!place.current) return;
    let inView = false;
    const update = () => setOnScreen(inView && !document.hidden);
    const views = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? false;
      update();
    });
    views.observe(place.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      views.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [place]);

  return onScreen;
};
