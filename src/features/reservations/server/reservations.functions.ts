import {createServerFn} from '@tanstack/react-start';

import {listReservations} from '#/features/reservations/server/reservations.server';
import {anyReader} from '#/features/visitor/server/visitor-only';

export const getReservations = createServerFn({method: 'GET'})
  .middleware([anyReader])
  .handler(({context: {visitorId}}) =>
    visitorId ? listReservations(visitorId) : [],
  );
