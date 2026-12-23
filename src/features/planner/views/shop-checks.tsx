import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

import {CheckIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {Badge} from '#/components/ui/badge';
import {formatPrice, formatWeight} from '#/utils/format';

const DELAYS = ['delay-0', 'delay-200', 'delay-400', 'delay-600'];

type ShopChecksProps = Readonly<{
  trip: Trip;
  /** The forecast was there to check against. */
  forecast: boolean;
}>;

/** What `planProblem` checked before it let the plan through. */
export const ShopChecks: FC<ShopChecksProps> = ({trip, forecast}) => {
  const {budgetUsd, maxWeightGrams} = trip;
  const checks = [
    forecast ? 'Works in the forecast' : null,
    'All in stock',
    budgetUsd ? `Within ${formatPrice(budgetUsd)}` : null,
    maxWeightGrams ? `Within ${formatWeight(maxWeightGrams)}` : null,
  ].filter((check) => check !== null);

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <Text variant="small">The shop checked it:</Text>
      {checks.map((check, index) => (
        <Badge
          key={check}
          variant="secondary"
          className={`animate-in fill-mode-both duration-300 zoom-in-50 fade-in ${DELAYS[index]}`}
        >
          <CheckIcon />
          {check}
        </Badge>
      ))}
    </div>
  );
};
