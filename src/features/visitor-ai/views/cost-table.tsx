import type {FC} from 'react';
import type {Tokens} from '#/features/visitor-ai/data/model-prices';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {
  COST_STUDY_URL,
  PRICES_READ_ON,
} from '#/features/visitor-ai/data/model-prices';
import {
  costAtScale,
  formatCost,
} from '#/features/visitor-ai/utils/cost-at-scale';
import {formatDay} from '#/utils/format';

type CostTableProps = Readonly<{
  /** What the site would pay for. */
  title: string;
  tokens: Tokens;
}>;

/** What a site with a key of its own would pay, and where the prices are from. */
export const CostTable: FC<CostTableProps> = ({title, tokens}) => (
  <div className="flex flex-col gap-2">
    <Table className="tabular-nums">
      <TableHeader>
        <TableRow>
          <TableHead className="h-auto py-1.5 pr-4 pl-0 whitespace-normal">
            {title}
          </TableHead>
          <TableHead className="h-auto px-0 py-1.5 text-right">Cost</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {costAtScale(tokens).map(({model, costUsd}) => (
          <TableRow key={model}>
            <TableCell className="px-0 py-1">{model}</TableCell>
            <TableCell className="px-0 py-1 text-right">
              {formatCost(costUsd)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    <Text variant="small">
      The same tokens for each model, at list prices of{' '}
      {formatDay(PRICES_READ_ON)} from{' '}
      <ExternalLink href={COST_STUDY_URL} target="_blank" rel="noopener">
        TensorPass’s cost study
      </ExternalLink>
      , without discounts.
    </Text>
  </div>
);
