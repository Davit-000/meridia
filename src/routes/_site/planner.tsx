import {createFileRoute} from '@tanstack/react-router';

import {TripPlanner} from '#/features/planner/views/trip-planner';
import {pageMeta} from '#/utils/page-meta';

export const Route = createFileRoute('/_site/planner')({
  head: () => ({
    meta: pageMeta({
      title: 'Plan a kit',
      description:
        'Pick a real path and watch your own AI pack for it. The shop checks each instrument against the real heights and today’s forecast.',
    }),
  }),
  component: TripPlanner,
});
