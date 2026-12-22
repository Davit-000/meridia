import {queryOptions} from '@tanstack/react-query';
import {createServerFn} from '@tanstack/react-start';

import {listReservations} from '#/features/reservations/reservations.server';
import {visitorIdOf} from '#/features/visitor/visitor.server';

const getReservations = createServerFn({method: 'GET'}).handler(() => {
  const visitorId = visitorIdOf();
  return visitorId ? listReservations(visitorId) : [];
});

export const reservationsQuery = queryOptions({
  queryKey: ['reservations'],
  queryFn: () => getReservations(),
});
