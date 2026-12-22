import type {ChatTurn} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {PlainLink} from '#/components/router/plain-link';
import {TextLink} from '#/components/router/text-link';
import {
  mentionedInstruments,
  reservationMade,
} from '#/features/assistant/utils/turn-facts';
import {KitTable} from '#/features/reservations/views/kit-table';
import {formatPrice, formatWeight} from '#/utils/format';

type TurnResultsProps = Readonly<{turn: ChatTurn}>;

/** The shop's cards under an answer, from tool results and not from its words. */
export const TurnResults: FC<TurnResultsProps> = ({turn}) => {
  const reservation = reservationMade(turn);
  if (reservation) {
    return (
      <section
        aria-label={`Reservation ${reservation.id}`}
        className="flex flex-col items-start gap-3 rounded-lg border p-3.5"
      >
        <h3 className="text-lg font-semibold">Reservation {reservation.id}</h3>
        <KitTable items={reservation.items} />
        <TextLink to="/reservations">See your reservations</TextLink>
      </section>
    );
  }

  const instruments = mentionedInstruments(turn);
  return instruments.length > 0 ? (
    <ul aria-label="Instruments in this answer" className="border-t text-sm">
      {instruments.map((item) => (
        <li key={item.slug} className="border-b">
          <PlainLink
            to="/instruments/$slug"
            params={{slug: item.slug}}
            className="group flex justify-between gap-4 py-2.5"
          >
            <span>
              <strong className="block group-hover:underline">
                {item.name}
              </strong>
              <span className="text-muted-foreground">
                {formatPrice(item.priceUsd)}, {formatWeight(item.weightGrams)}
              </span>
            </span>
            <span className="text-muted-foreground">
              {item.available > 0
                ? `${item.available} in stock`
                : 'Out of stock'}
            </span>
          </PlainLink>
        </li>
      ))}
    </ul>
  ) : null;
};
