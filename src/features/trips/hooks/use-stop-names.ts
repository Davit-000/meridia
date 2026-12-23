import type {RefObject} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {MapScene} from '#/features/trips/drawings/map-scene';

import {useEffect, useEffectEvent, useLayoutEffect} from 'react';

import {placeNote} from '#/features/trips/drawings/note-place';
import {arrangeNames} from '#/features/trips/drawings/stop-names';

/** Keeps the names on the printed map apart. The relief moves its own. */
export const useStopNames = (
  map: RefObject<HTMLElement | null>,
  trip: RealTrip,
  scene: MapScene,
) => {
  const arrange = () => {
    if (map.current && !map.current.dataset.relief) {
      placeNote(map.current);
      arrangeNames(map.current, trip.stops, scene);
    }
  };

  // Each time, since a forecast or the name of an instrument takes room too.
  useLayoutEffect(arrange);

  const onResize = useEffectEvent(arrange);
  useEffect(() => {
    if (!map.current) return;
    const sizes = new ResizeObserver(() => onResize());
    sizes.observe(map.current);
    // The site's own letters are wider than those that stand in for them.
    void document.fonts.ready.then(() => onResize());
    return () => sizes.disconnect();
  }, [map]);
};
