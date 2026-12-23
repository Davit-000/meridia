import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {
  reservationsQuery,
  useReservationsSuspenseQuery,
} from '#/features/reservations/queries/use-reservations-suspense-query';
import {KitForTwo} from '#/features/second-approval/views/kit-for-two';
import {ReservationList} from '#/features/reservations/views/reservation-list';

export const Route = createFileRoute('/_site/reservations')({
  loader: ({context}) =>
    context.queryClient.query({...reservationsQuery, staleTime: 'static'}),
  head: () => ({meta: [{title: 'Reservations | Meridian'}]}),
  component: ReservationsPage,
});

function ReservationsPage() {
  const {data: reservations} = useReservationsSuspenseQuery();

  return (
    <>
      <PageHeader
        title="Your reservations"
        description="Kept for this browser only. Each one holds its units for 48 hours."
      />
      <ReservationList reservations={reservations} />
      <div className="max-w-2xl">
        <KitForTwo />
      </div>
    </>
  );
}
