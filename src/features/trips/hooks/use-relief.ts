import type {RefObject} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {openReliefStage} from '#/features/trips/drawings/relief-stage';

import {useEffect, useLayoutEffect, useRef} from 'react';

type Stage = NonNullable<ReturnType<typeof openReliefStage>>;

/** Raises the terrain out of the printed map once its file is there. */
export const useRelief = (
  map: RefObject<HTMLElement | null>,
  trip: RealTrip,
  scene: MapScene,
) => {
  const stage = useRef<Stage | null>(null);
  const latest = useRef(scene);

  useEffect(() => {
    const leaving = new AbortController();
    const open = async () => {
      const [{openReliefStage}, {buildTerrain}, file] = await Promise.all([
        import('#/features/trips/drawings/relief-stage'),
        import('#/features/trips/drawings/terrain'),
        fetch(`/trips/${trip.slug}.bin`, {signal: leaving.signal}),
      ]);
      if (!file.ok) return;
      const terrain = buildTerrain(await file.arrayBuffer(), trip);
      if (leaving.signal.aborted || !map.current) return;
      const {matches: still} = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      );
      stage.current = openReliefStage(map.current, trip, terrain, still);
      stage.current?.show(latest.current);
    };
    open().catch((error: unknown) => {
      // The printed map says the same.
      if (!leaving.signal.aborted) console.warn('No terrain:', error);
    });
    return () => {
      leaving.abort();
      stage.current?.close();
      stage.current = null;
    };
  }, [map, trip]);

  // Before the browser paints, since React has put the light on the flat map.
  useLayoutEffect(() => {
    latest.current = scene;
    stage.current?.show(scene);
  }, [scene]);
};
