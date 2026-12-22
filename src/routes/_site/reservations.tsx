import {useSuspenseQuery} from '@tanstack/react-query';
import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {TextLink} from '#/components/router/text-link';
import {CancelReservation} from '#/features/reservations/views/cancel-reservation-button';
import {KitTable} from '#/features/reservations/views/kit-table';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-suspense-query';
import {capitalize, formatMoment} from '#/utils/format';

export const Route = createFileRoute('/_site/reservations')({
  loader: ({context}) => context.queryClient.ensureQueryData(reservationsQuery),
  head: () => ({meta: [{title: 'Reservations | Meridian'}]}),
  component: ReservationsPage,
});

function ReservationsPage() {
  const {data: reservations} = useSuspenseQuery(reservationsQuery);

  return (
    <>
      <PageHeader title="Your reservations">
        Kept for this browser only. Each one holds its units for 48 hours.
      </PageHeader>
      {reservations.length > 0 ? (
        <ul
          aria-label="Reservations"
          className="flex max-w-2xl flex-col gap-10"
        >
          {reservations.map(({id, status, items, expiresAt}) => (
            <li key={id} data-status={status} className="flex flex-col gap-3">
              <h2 className="font-display text-2xl">{id}</h2>
              <p className="text-muted-foreground">
                {status === 'active'
                  ? `Held until ${formatMoment(expiresAt)}`
                  : capitalize(status)}
              </p>
              <KitTable items={items} />
              {status === 'active' ? <CancelReservation id={id} /> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="max-w-[62ch] text-muted-foreground">
          You have none yet. Reserve from an instrument’s page or from the{' '}
          <TextLink to="/planner">kit planner</TextLink>, or ask the assistant
          to do it.
        </p>
      )}
    </>
  );
}
