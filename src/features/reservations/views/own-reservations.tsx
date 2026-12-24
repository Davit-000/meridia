import type {FC, ReactNode} from 'react';

import {Suspense} from 'react';

import {FailedReading} from '#/components/common/failed-reading';
import {useReservationsQuery} from '#/features/reservations/queries/use-reservations-query';
import {ReservationWaiting} from '#/features/reservations/views/reservation-card';
import {ReservationList} from '#/features/reservations/views/reservation-list';

type OwnReservationsProps = Readonly<{
  /**
   * Something to try. It stands first until there is something in the list, and
   * below the list from then on.
   */
  offer: ReactNode;
}>;

const Known: FC<OwnReservationsProps> = ({offer}) => {
  const {data: reservations, refetch} = useReservationsQuery();
  // Keys, so that the offer keeps its state when it goes below the first
  // reservation.
  const list = reservations ? (
    <ReservationList key="list" reservations={reservations} />
  ) : (
    <div key="failed" className="max-w-2xl">
      <FailedReading onRetry={refetch}>
        The shop cannot read your reservations now. What you have reserved is
        still held.
      </FailedReading>
    </div>
  );
  const last = (
    <div key="offer" className="contents">
      {offer}
    </div>
  );

  return reservations?.length === 0 ? [last, list] : [list, last];
};

/** The visitor's reservations, and something to try beside them. */
export const OwnReservations: FC<OwnReservationsProps> = ({offer}) => (
  <Suspense
    fallback={
      // As high as the window, so that the footer does not come into view for a
      // moment only.
      <div
        role="status"
        aria-label="Reading your reservations"
        className="min-h-svh max-w-2xl"
      >
        <ReservationWaiting />
      </div>
    }
  >
    <Known offer={offer} />
  </Suspense>
);
