import type {FC} from 'react';
import type {Instrument} from '#/features/catalog/data/instruments';
import type {Stock} from '#/features/catalog/utils/search-catalog';

import {PlainLink} from '#/components/router/plain-link';
import {Scale} from '#/features/catalog/views/measure-scale';
import {formatBattery, formatPrice, formatWeight} from '#/utils/format';

type StockLineProps = Readonly<{left: number}>;

export const StockLine: FC<StockLineProps> = ({left}) =>
  left > 0 ? (
    <span>{left} in stock</span>
  ) : (
    <span className="text-destructive">Out of stock</span>
  );

type CatalogListProps = Readonly<{
  instruments: ReadonlyArray<Instrument>;
  stock: Stock;
}>;

export const CatalogList: FC<CatalogListProps> = ({instruments, stock}) => (
  <ul className="border-t">
    {instruments.map((item) => (
      <li
        key={item.slug}
        className="grid items-center gap-x-10 gap-y-4 border-b py-5 sm:grid-cols-2 lg:grid-cols-[5fr_4fr_2.4fr]"
      >
        <div className="sm:max-lg:col-span-2">
          <h3 className="text-lg font-semibold">
            <PlainLink
              to="/instruments/$slug"
              params={{slug: item.slug}}
              className="underline decoration-1 underline-offset-4 hover:decoration-2"
            >
              {item.name}
            </PlainLink>
          </h3>
          <p className="max-w-[46ch] text-muted-foreground">{item.summary}</p>
        </div>
        <Scale measure={item.measure} />
        <p className="text-sm text-muted-foreground tabular-nums">
          <strong className="block text-xl text-foreground">
            {formatPrice(item.priceUsd)}
          </strong>
          <span className="block">
            {formatWeight(item.weightGrams)},{' '}
            {formatBattery(item.batteryHours).toLowerCase()}
          </span>
          <StockLine left={stock[item.slug] ?? 0} />
        </p>
      </li>
    ))}
  </ul>
);
