import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-query';
import {OwnReservations} from '#/features/reservations/views/own-reservations';
import {KIT_FOR_TWO} from '#/features/second-approval/data/class-kit';
import {KitForTwo} from '#/features/second-approval/views/kit-for-two';
import {startReading} from '#/integrations/server-reading';
import {pageMeta} from '#/utils/page-meta';

export const Route = createFileRoute('/_site/reservations')({
  loader: ({context}) => startReading(context.queryClient, reservationsQuery),
  head: () => ({
    meta: pageMeta({
      title: 'Reservations',
      description:
        'The kits that are held for you, and one that takes two people: you confirm it here, and someone else approves it on their phone.',
    }),
  }),
  component: ReservationsPage,
});

function ReservationsPage() {
  return (
    <>
      <PageHeader
        title="Your reservations"
        description="Kept for this browser only. Each one holds its units for 48 hours, and stays in this list for a week after that."
      />
      <OwnReservations
        offer={
          <div id={KIT_FOR_TWO} className="max-w-2xl">
            <KitForTwo />
          </div>
        }
      />
    </>
  );
}
