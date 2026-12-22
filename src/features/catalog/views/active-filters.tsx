import type {FC} from 'react';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {XIcon} from 'lucide-react';

import {PlainLink} from '#/components/router/plain-link';
import {TextLink} from '#/components/router/text-link';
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
    <ul
      aria-label="Active filters"
      className="flex flex-wrap items-center gap-2 pb-5"
    >
      {entries.map(([key, value]) => {
        const name = nameOf(key, value);
        return (
          <li key={key}>
            <PlainLink
              to="/"
              search={{...filters, [key]: undefined}}
              resetScroll={false}
              aria-label={`Remove filter: ${name}`}
              className="flex items-center gap-1.5 rounded-full bg-muted px-3.5 py-1.5 hover:bg-secondary"
            >
              {name}
              <XIcon className="size-4" aria-hidden="true" />
            </PlainLink>
          </li>
        );
      })}
      <li>
        <TextLink to="/" resetScroll={false} className="px-2">
          Clear all
        </TextLink>
      </li>
    </ul>
  );
};
