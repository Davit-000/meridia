import type {FC} from 'react';
import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';

import {Text} from '#/components/common/text';
import {formatPrice, formatWeight} from '#/utils/format';

const limitsOf = ({days, budgetUsd, maxWeightGrams}: Trip) =>
  [
    days > 0 ? `${days} ${days === 1 ? 'day' : 'days'}` : null,
    budgetUsd ? `up to ${formatPrice(budgetUsd)}` : null,
    maxWeightGrams ? `up to ${formatWeight(maxWeightGrams)}` : null,
  ]
    .filter(Boolean)
    .join(', ');

type TripLineProps = Readonly<{trip: Trip}>;

/** What the AI is asked, in the visitor's words, and the limits they set. */
export const TripLine: FC<TripLineProps> = ({trip}) => (
  <Text className="line-clamp-3 text-sm @3xl/page:text-base">
    {limitsOf(trip)}. {trip.description}
  </Text>
);
