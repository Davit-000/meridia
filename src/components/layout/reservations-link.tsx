import type {FC} from 'react';

import {ReservationCount} from '#/components/layout/reservation-count';
import {RESERVATIONS} from '#/components/layout/site-pages';
import {ButtonLink} from '#/components/router/button-link';

/** The visitor's reservations in the header, like the basket of other shops. */
export const ReservationsLink: FC = () => {
  const {icon: Icon, name, to} = RESERVATIONS;

  return (
    <ButtonLink
      to={to}
      variant="ghost"
      activeProps={{className: 'bg-muted'}}
      className="px-3 has-[>svg]:px-3"
    >
      <span className="relative">
        <Icon />
        <ReservationCount className="absolute -top-3 -right-3 h-4 min-w-4 px-1 tabular-nums" />
      </span>
      <span className="sr-only @min-[77rem]/page:not-sr-only">{name}</span>
    </ButtonLink>
  );
};
