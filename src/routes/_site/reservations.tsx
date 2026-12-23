import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {
  reservationsQuery,
  useReservationsSuspenseQuery,
} from '#/features/reservations/queries/use-reservations-suspense-query';
import {ReservationList} from '#/features/reservations/views/reservation-list';
import {KIT_FOR_TWO} from '#/features/second-approval/data/class-kit';
import {KitForTwo} from '#/features/second-approval/views/kit-for-two';
import {pageMeta} from '#/utils/page-meta';

export const Route = createFileRoute('/_site/reservations')({
  loader: ({context}) =>
    context.queryClient.query({...reservationsQuery, staleTime: 'static'}),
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
  const {data: reservations} = useReservationsSuspenseQuery();
  // Keys, so that a kit keeps its state when it goes below the first
  // reservation.
  const list = <ReservationList key="list" reservations={reservations} />;
  const forTwo = (
    <div key="for-two" id={KIT_FOR_TWO} className="max-w-2xl">
      <KitForTwo />
    </div>
  );

  return (
    <>
      <PageHeader
        title="Your reservations"
        description="Kept for this browser only. Each one holds its units for 48 hours, and stays in this list for a week after that."
      />
      {reservations.length > 0 ? [list, forTwo] : [forTwo, list]}
    </>
  );
}
