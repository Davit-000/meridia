import type {FC} from 'react';
import type {KitItem} from '#/features/reservations/utils/kit';

import {kitLines, kitTotals} from '#/features/reservations/utils/kit';
import {formatPrice, formatWeight} from '#/utils/format';

const CELL = 'py-2 pl-4 text-right align-top';

type KitTableProps = Readonly<{items: ReadonlyArray<KitItem>}>;

export const KitTable: FC<KitTableProps> = ({items}) => {
  const totals = kitTotals(items);

  return (
    <table className="w-full text-sm tabular-nums">
      <thead className="border-b text-muted-foreground">
        <tr>
          <th scope="col" className="py-2 text-left font-normal">
            Instrument
          </th>
          {['Units', 'Weight', 'Price'].map((name) => (
            <th key={name} scope="col" className={`${CELL} font-normal`}>
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {kitLines(items).map(({instrument, quantity}) => (
          <tr key={instrument.slug} className="border-b">
            <th scope="row" className="py-2 text-left font-normal">
              {instrument.name}
            </th>
            <td className={CELL}>{quantity}</td>
            <td className={CELL}>
              {formatWeight(instrument.weightGrams * quantity)}
            </td>
            <td className={CELL}>
              {formatPrice(instrument.priceUsd * quantity)}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot className="font-semibold">
        <tr>
          <th scope="row" colSpan={2} className="py-2 text-left">
            Total
          </th>
          <td className={CELL}>{formatWeight(totals.weightGrams)}</td>
          <td className={CELL}>{formatPrice(totals.priceUsd)}</td>
        </tr>
      </tfoot>
    </table>
  );
};
