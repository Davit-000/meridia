import type {FC} from 'react';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {XIcon} from 'lucide-react';

import {ButtonLink} from '#/components/router/button-link';
import {capitalize, formatPrice, formatWeight} from '#/utils/format';

const nameOf = (key: string, value: string | number | boolean) => {
  switch (key) {
    case 'query':
      return `“${value}”`;
    case 'maxPriceUsd':
      return `Up to ${formatPrice(Number(value))}`;
    case 'maxWeightGrams':
      return `Up to ${formatWeight(Number(value))}`;
    case 'batteryFree':
      return 'No battery';
    case 'inStock':
      return 'In stock';
    default:
      return capitalize(String(value));
  }
};

type ActiveFiltersProps = Readonly<{filters: CatalogFilters}>;

/** Each filter as a link that removes it, whoever set it. */
export const ActiveFilters: FC<ActiveFiltersProps> = ({filters}) => {
  const entries = Object.entries(filters);
  if (entries.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Active filters"
      className="flex flex-wrap items-center gap-2"
    >
      {entries.map(([key, value]) => {
        const name = nameOf(key, value);
        return (
          <ButtonLink
            key={key}
            to="/catalog"
            search={{...filters, [key]: undefined}}
            resetScroll={false}
            variant="secondary"
            size="sm"
            aria-label={`Remove filter: ${name}`}
          >
            {name}
            <XIcon data-icon="inline-end" />
          </ButtonLink>
        );
      })}
      <ButtonLink to="/catalog" resetScroll={false} variant="ghost" size="sm">
        Clear all
      </ButtonLink>
    </div>
  );
};
