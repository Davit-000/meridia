import type {FC} from 'react';
import type {Reservation} from '#/features/reservations/queries/use-reservations-query';

import {TicketIcon} from 'lucide-react';

import {ButtonLink} from '#/components/router/button-link';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';
import {ReservationCard} from '#/features/reservations/views/reservation-card';

type ReservationListProps = Readonly<{
  reservations: ReadonlyArray<Reservation>;
}>;

/** The shop sends what is held first, so one would jump away when cancelled. */
const newestFirst = (reservations: ReadonlyArray<Reservation>) =>
  reservations.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));

export const ReservationList: FC<ReservationListProps> = ({reservations}) =>
  reservations.length > 0 ? (
    <div className="flex max-w-2xl flex-col gap-6">
      {newestFirst(reservations).map((reservation) => (
        <ReservationCard key={reservation.id} reservation={reservation} />
      ))}
    </div>
  ) : (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TicketIcon />
        </EmptyMedia>
        <EmptyTitle>You have none yet</EmptyTitle>
        <EmptyDescription>
          Reserve from an instrument’s page or with a planned kit, or ask the
          assistant to do it.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink to="/planner">Plan a kit</ButtonLink>
      </EmptyContent>
    </Empty>
  );
