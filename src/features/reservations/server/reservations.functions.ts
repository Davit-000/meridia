import {createServerFn} from '@tanstack/react-start';

import {listReservations} from '#/features/reservations/server/reservations.server';
import {visitorIdOf} from '#/features/visitor/server/visitor.server';

export const getReservations = createServerFn({method: 'GET'}).handler(() => {
  const visitorId = visitorIdOf();
  return visitorId ? listReservations(visitorId) : [];
});
