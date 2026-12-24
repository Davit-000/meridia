import type {FC} from 'react';
import type {Instrument} from '#/features/catalog/data/instruments';

import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';
import {MeasureScale} from '#/features/catalog/views/measure-scale';
import {LiveStockBadge} from '#/features/catalog/views/stock-badge';
import {formatBattery, formatPrice, formatWeight} from '#/utils/format';

type CatalogItemProps = Readonly<{instrument: Instrument}>;

export const CatalogItem: FC<CatalogItemProps> = ({instrument}) => {
  const {slug, name, summary, measure} = instrument;

  return (
    <Item
      role="listitem"
      className="grid items-center gap-x-10 gap-y-4 border-x-0 px-0 py-5 @xl/page:grid-cols-2 @4xl/page:grid-cols-[5fr_4fr_2.4fr]"
    >
      <ItemContent className="@xl/page:max-@4xl/page:col-span-2">
        <ItemTitle>
          <Heading level={3} size="card">
            <TextLink to="/instruments/$slug" params={{slug}}>
              {name}
            </TextLink>
          </Heading>
        </ItemTitle>
        <ItemDescription>{summary}</ItemDescription>
      </ItemContent>
      <MeasureScale measure={measure} />
      <ItemContent className="items-start gap-1.5">
        <Text variant="price">{formatPrice(instrument.priceUsd)}</Text>
        <Text variant="small">
          {formatWeight(instrument.weightGrams)},{' '}
          {formatBattery(instrument.batteryHours).toLowerCase()}
        </Text>
        <LiveStockBadge slug={slug} />
      </ItemContent>
    </Item>
  );
};
