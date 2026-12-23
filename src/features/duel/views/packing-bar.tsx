import type {FC, ReactNode} from 'react';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

import {LimitMeter} from '#/components/common/limit-meter';
import {Text} from '#/components/common/text';
import {MISSIONS} from '#/features/duel/data/missions';
import {kitItems, mostPoints} from '#/features/duel/utils/duel-rules';
import {kitTotals} from '#/features/reservations/utils/kit';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {cn} from '#/utils/cn';
import {formatPrice, formatWeight} from '#/utils/format';

type PackingBarProps = Readonly<{
  place: TripSlug;
  kit: DuelKit;
  /** What to do with the kit. */
  children: ReactNode;
}>;

/** Stays in view below the list: what the kit takes of the limits, and brings. */
export const PackingBar: FC<PackingBarProps> = ({place, kit, children}) => {
  const scripted = useIsScripted();
  const {budgetUsd, maxWeightGrams} = MISSIONS[place];
  const {priceUsd, weightGrams} = kitTotals(kitItems(kit));

  return (
    <div
      className={cn(
        'sticky z-20 -mx-4.5 flex flex-col gap-2.5 border-t bg-background px-4.5 py-3 md:mx-0 md:px-0',
        // Above the notice of the scripted demo.
        scripted ? 'bottom-14 sm:bottom-16' : 'bottom-0',
      )}
    >
      <div className="flex items-start gap-4">
        <LimitMeter
          share={priceUsd / budgetUsd}
          amount={formatPrice(priceUsd)}
          limit={formatPrice(budgetUsd)}
        />
        <LimitMeter
          share={weightGrams / maxWeightGrams}
          amount={formatWeight(weightGrams)}
          limit={formatWeight(maxWeightGrams)}
        />
        <Text className="text-sm font-semibold whitespace-nowrap tabular-nums">
          <span className="sr-only">Your kit: </span>up to{' '}
          {mostPoints(place, kit)} points
        </Text>
      </div>
      {children}
    </div>
  );
};
