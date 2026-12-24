import type {TripSlug} from '#/features/trips/data/trips';

import {queryOptions} from '@tanstack/react-query';

import {TRIPS} from '#/features/trips/data/trips';

/**
 * The ground of a path, ready to be drawn. The file is a part of the site and
 * takes a moment to work through, so a path that is chosen again has it at once.
 */
export const terrainQuery = (slug: TripSlug) =>
  queryOptions({
    queryKey: ['terrain', slug],
    queryFn: async () => {
      const [{buildTerrain}, file] = await Promise.all([
        import('#/features/trips/drawings/terrain'),
        fetch(`/trips/${slug}.bin`),
      ]);
      if (!file.ok) throw new Error(`The terrain answered ${file.status}`);
      return buildTerrain(await file.arrayBuffer(), TRIPS[slug]);
    },
    staleTime: 'static',
  });
