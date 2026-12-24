import type {FC} from 'react';

import {ClientOnly} from '@tanstack/react-router';

import {Badge} from '#/components/ui/badge';
import {useReservationCountQuery} from '#/features/reservations/queries/use-reservation-count-query';

type ReservationCountProps = Readonly<{className?: string}>;

const Count: FC<ReservationCountProps> = ({className}) => {
  const {data: count = 0} = useReservationCountQuery();
  return count > 0 ? (
    <Badge data-testid="reservation-count" className={className}>
      {count}
    </Badge>
  ) : null;
};

/**
 * How many reservations are held now. Nothing for none, or for no answer. The
 * browser asks for it: the server would hold back the end of every page.
 */
export const ReservationCount: FC<ReservationCountProps> = (props) => (
  <ClientOnly>
    <Count {...props} />
  </ClientOnly>
);
