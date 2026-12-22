import type {FC} from 'react';
import type {KitItem} from '#/features/reservations/utils/kit';

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {kitLines, kitTotals} from '#/features/reservations/utils/kit';
import {formatPrice, formatWeight} from '#/utils/format';

type KitTableProps = Readonly<{items: ReadonlyArray<KitItem>}>;

export const KitTable: FC<KitTableProps> = ({items}) => {
  const totals = kitTotals(items);

  return (
    <Table className="tabular-nums">
      <TableHeader>
        <TableRow>
          <TableHead>Instrument</TableHead>
          <TableHead className="text-right">Units</TableHead>
          <TableHead className="text-right">Weight</TableHead>
          <TableHead className="text-right">Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {kitLines(items).map(({instrument, quantity}) => (
          <TableRow key={instrument.slug}>
            <TableCell className="whitespace-normal">
              {instrument.name}
            </TableCell>
            <TableCell className="text-right">{quantity}</TableCell>
            <TableCell className="text-right">
              {formatWeight(instrument.weightGrams * quantity)}
            </TableCell>
            <TableCell className="text-right">
              {formatPrice(instrument.priceUsd * quantity)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>Total</TableCell>
          <TableCell className="text-right">
            {formatWeight(totals.weightGrams)}
          </TableCell>
          <TableCell className="text-right">
            {formatPrice(totals.priceUsd)}
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
};
