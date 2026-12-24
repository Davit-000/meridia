import type {RefObject} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {openReliefStage} from '#/features/trips/drawings/relief-stage';

import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';

import {terrainQuery} from '#/features/trips/queries/terrain-query';

type Stage = NonNullable<ReturnType<typeof openReliefStage>>;

/**
 * Raises the terrain out of the printed map once its file is there. A phone can
 * take the graphics away from a page, and give them back later. The printed map
 * is there in between.
 */
export const useRelief = (
  map: RefObject<HTMLElement | null>,
  trip: RealTrip,
  scene: MapScene,
) => {
  const queryClient = useQueryClient();
  const stage = useRef<Stage | null>(null);
  const latest = useRef(scene);
  // The page draws the printed map again, with its names in their places.
  const [, setLosses] = useState(0);

  useEffect(() => {
    const leaving = new AbortController();
    const open = async () => {
      const [{openReliefStage}, terrain] = await Promise.all([
        import('#/features/trips/drawings/relief-stage'),
        queryClient.query(terrainQuery(trip.slug)),
      ]);
      if (leaving.signal.aborted || !map.current) return;
      const {matches: still} = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      );
      const raise = () => {
        if (!map.current) return;
        stage.current = openReliefStage(
          map.current,
          trip,
          terrain,
          still,
          () => {
            stage.current = null;
            setLosses((count) => count + 1);
          },
        );
        if (stage.current) stage.current.show(latest.current);
        else setLosses((count) => count + 1);
      };
      raise();
      map.current
        .querySelector('canvas')
        ?.addEventListener('webglcontextrestored', raise, {
          signal: leaving.signal,
        });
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
  }, [map, trip, queryClient]);

  // Before the browser paints, since React has put the light on the flat map.
  useLayoutEffect(() => {
    latest.current = scene;
    stage.current?.show(scene);
  }, [scene]);
  // Each time, since what the note and the names say can change without it.
  useLayoutEffect(() => stage.current?.arrange());
};
