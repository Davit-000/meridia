import type {FC} from 'react';
import type {KitItem} from '#/features/reservations/utils/kit';

import {Text} from '#/components/common/text';
import {Table, TableBody, TableCell, TableRow} from '#/components/ui/table';
import {kitLines} from '#/features/reservations/utils/kit';
import {formatPrice} from '#/utils/format';

type KitLinesProps = Readonly<{
  items: ReadonlyArray<KitItem>;
  priceUsd: number;
}>;

/** The kit in a glance, for someone who decides and does not compare. */
export const KitLines: FC<KitLinesProps> = ({items, priceUsd}) => (
  <div className="flex flex-col gap-1">
    <Text variant="price" className="text-4xl">
      {formatPrice(priceUsd)}
    </Text>
    <Table className="tabular-nums" aria-label="The kit">
      <TableBody>
        {kitLines(items).map(({instrument, quantity}) => (
          <TableRow key={instrument.slug}>
            <TableCell className="py-1.5 pl-0 whitespace-normal">
              {quantity} × {instrument.name}
            </TableCell>
            <TableCell className="py-1.5 pr-0 text-right">
              {formatPrice(instrument.priceUsd * quantity)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);
