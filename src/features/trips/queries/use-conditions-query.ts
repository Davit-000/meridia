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
    // Who was silent for that long is not asked twice in a row.
    retry: (failures, {name}) => failures < 1 && name !== 'TimeoutError',
  });

/**
 * The forecast and the tide of a trip. The browser reads them, not the server,
 * so the page is sent with room for them. What was asked for one path is kept
 * when the visitor chooses another: a plan can wait for it, and they come back.
 */
export const useConditionsQuery = (slug: TripSlug, days: number) =>
  useQuery({
    ...conditionsQuery(slug, days),
    enabled: typeof window !== 'undefined',
  });
