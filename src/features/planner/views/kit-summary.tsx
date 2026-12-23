import type {FC} from 'react';
import type {PlanRun} from '#/features/planner/utils/plan-run';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';

import {Text} from '#/components/common/text';
import {ShopChecks} from '#/features/planner/views/shop-checks';
import {kitLines, kitTotals} from '#/features/reservations/utils/kit';
import {ReserveKitButton} from '#/features/reservations/views/reserve-kit-button';
import {formatPrice, formatWeight} from '#/utils/format';

const list = new Intl.ListFormat('en-GB', {type: 'conjunction'});

const namesOf = (items: KitPlan['items']) =>
  list.format(
    kitLines(items).map(({instrument, quantity}) =>
      quantity > 1 ? `${quantity} × ${instrument.name}` : instrument.name,
    ),
  );

/** What the kit comes to, and the limit the visitor set for it. */
const Total: FC<{amount: string; limit?: string}> = ({amount, limit}) => (
  <span>
    {amount}
    {limit ? (
      <Text asChild variant="muted" className="text-base font-normal">
        <span> of {limit}</span>
      </Text>
    ) : null}
  </span>
);

type KitSummaryProps = Readonly<{run: PlanRun; plan: KitPlan}>;

/** The end of a plan: its totals, what the shop checked, and the reservation. */
export const KitSummary: FC<KitSummaryProps> = ({
  run: {trip, conditions},
  plan: {items},
}) => {
  const totals = kitTotals(items);

  return (
    <div className="flex flex-col gap-1">
      {/* The card of the plan has the same in a table. */}
      <Text asChild variant="price" className="flex flex-wrap gap-x-6 text-4xl">
        <div aria-hidden="true" data-testid="kit-total">
          <Total
            amount={formatPrice(totals.priceUsd)}
            limit={trip.budgetUsd ? formatPrice(trip.budgetUsd) : undefined}
          />
          <Total
            amount={formatWeight(totals.weightGrams)}
            limit={
              trip.maxWeightGrams
                ? formatWeight(trip.maxWeightGrams)
                : undefined
            }
          />
        </div>
      </Text>
      <Text className="text-sm @3xl/page:text-base">{namesOf(items)}</Text>
      <div className="py-2">
        <ReserveKitButton
          items={items.map(({slug, quantity}) => ({slug, quantity}))}
          label="Reserve this kit"
        />
      </div>
      <ShopChecks trip={trip} forecast={conditions !== null} />
    </div>
  );
};
