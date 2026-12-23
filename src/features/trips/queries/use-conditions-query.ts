import type {TripSlug} from '#/features/trips/data/trips';

import {queryOptions, useQuery} from '@tanstack/react-query';

import {TRIPS} from '#/features/trips/data/trips';
import {readConditions} from '#/features/trips/utils/read-conditions';

const HALF_AN_HOUR = 30 * 60_000;

export const conditionsQuery = (slug: TripSlug, days: number) =>
  queryOptions({
    queryKey: ['trip-conditions', slug, days],
    queryFn: () => readConditions(TRIPS[slug], days),
    staleTime: HALF_AN_HOUR,
    retry: 1,
  });

/** The forecast and the tide of a trip. The browser reads them, not the server. */
export const useConditionsQuery = (slug: TripSlug, days: number) =>
  useQuery({
    ...conditionsQuery(slug, days),
    enabled: typeof window !== 'undefined',
  });
