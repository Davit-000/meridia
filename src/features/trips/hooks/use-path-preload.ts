import type {TripSlug} from '#/features/trips/data/trips';

import {noop, useQueryClient} from '@tanstack/react-query';

import {TRIPS} from '#/features/trips/data/trips';
import {conditionsQuery} from '#/features/trips/queries/use-conditions-query';
import {terrainQuery} from '#/features/trips/queries/terrain-query';

/**
 * Reads the forecast and the ground of a path that the visitor points at, so
 * that both are there when they choose it. Neither asks the shop's database.
 */
export const usePathPreload = () => {
  const queryClient = useQueryClient();
  return (slug: TripSlug) => {
    const {days} = TRIPS[slug].brief;
    queryClient.query(conditionsQuery(slug, days)).catch(noop);
    queryClient.query(terrainQuery(slug)).catch(noop);
  };
};
