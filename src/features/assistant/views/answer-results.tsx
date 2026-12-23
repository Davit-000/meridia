import type {ChatTurn} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {SectionCard} from '#/components/common/section-card';
import {ButtonLink} from '#/components/router/button-link';
import {PlainLink} from '#/components/router/plain-link';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';
import {
  mentionedInstruments,
  reservationMade,
} from '#/features/assistant/utils/turn-facts';
import {StockBadge} from '#/features/catalog/views/stock-badge';
import {KitTable} from '#/features/reservations/views/kit-table';
import {formatPrice, formatWeight} from '#/utils/format';

type AnswerResultsProps = Readonly<{turn: ChatTurn}>;

/** The shop's cards under an answer, from tool results and not from its words. */
export const AnswerResults: FC<AnswerResultsProps> = ({turn}) => {
  const reservation = reservationMade(turn);
  if (reservation) {
    return (
      <SectionCard
        title={`Reservation ${reservation.id}`}
        footer={
          <ButtonLink to="/reservations" variant="outline" size="sm">
            See your reservations
          </ButtonLink>
        }
      >
        <KitTable items={reservation.items} />
      </SectionCard>
    );
  }

  const instruments = mentionedInstruments(turn);
  return instruments.length > 0 ? (
    <ItemGroup aria-label="Instruments in this answer" className="w-full gap-2">
      {instruments.map((item) => (
        <div key={item.slug} role="listitem">
          <Item asChild variant="outline" size="sm">
            <PlainLink to="/instruments/$slug" params={{slug: item.slug}}>
              <ItemContent>
                <ItemTitle>{item.name}</ItemTitle>
                <ItemDescription>
                  {formatPrice(item.priceUsd)}, {formatWeight(item.weightGrams)}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <StockBadge slug={item.slug} left={item.available} />
              </ItemActions>
            </PlainLink>
          </Item>
        </div>
      ))}
    </ItemGroup>
  ) : null;
};
