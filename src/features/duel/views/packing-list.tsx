import type {FC} from 'react';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

import {CheckIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {ToggleGroup, ToggleGroupItem} from '#/components/ui/toggle-group';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {MISSIONS} from '#/features/duel/data/missions';
import {kitItems} from '#/features/duel/utils/duel-rules';
import {kitTotals} from '#/features/reservations/utils/kit';
import {TRIPS} from '#/features/trips/data/trips';
import {formatPrice, formatWeight} from '#/utils/format';

type PackingListProps = Readonly<{
  place: TripSlug;
  kit: DuelKit;
  disabled: boolean;
  onPack: (kit: DuelKit) => void;
}>;

/** The instruments that answer something on a path. A tap packs one. */
export const PackingList: FC<PackingListProps> = ({
  place,
  kit,
  disabled,
  onPack,
}) => {
  const {budgetUsd, maxWeightGrams, questions} = MISSIONS[place];
  const {priceUsd, weightGrams} = kitTotals(kitItems(kit));
  const {stops} = TRIPS[place];

  return (
    <ToggleGroup
      type="multiple"
      variant="card"
      size="tile"
      spacing={2}
      aria-label="Instruments to pack"
      disabled={disabled}
      value={[...kit]}
      onValueChange={onPack}
      className="grid w-full grid-cols-2 items-stretch"
    >
      {questions.map(({slug, asks, points, atWater}) => {
        const instrument = instrumentBySlug(slug)!;
        const packed = kit.includes(slug);
        const dollarsOver = priceUsd + instrument.priceUsd - budgetUsd;
        const gramsOver = weightGrams + instrument.weightGrams - maxWeightGrams;
        const tooMuch = packed
          ? null
          : dollarsOver > 0
            ? `${formatPrice(dollarsOver)} too dear`
            : gramsOver > 0
              ? `${formatWeight(gramsOver)} too heavy`
              : null;
        const counts = stops.filter((stop) => !atWater || stop.atWater).length;
        return (
          <ToggleGroupItem
            key={slug}
            value={slug}
            disabled={disabled || tooMuch !== null}
          >
            <span className="flex w-full items-start justify-between gap-2 leading-tight font-semibold">
              {asks}
              {packed ? <CheckIcon /> : null}
            </span>
            <Text asChild className="text-xs tabular-nums">
              <span>
                <span className="font-semibold">
                  {counts > 1 ? 'Up to ' : null}
                  {points * counts} points
                </span>
                {counts === 1
                  ? ', at the lake'
                  : `, ${points} a ${atWater ? 'shore' : 'stop'}`}
              </span>
            </Text>
            <Text asChild variant="muted" className="text-xs">
              <span>{instrument.name}</span>
            </Text>
            <Text asChild variant="muted" className="text-xs tabular-nums">
              <span>
                {tooMuch ?? (
                  <>
                    {formatPrice(instrument.priceUsd)},{' '}
                    {formatWeight(instrument.weightGrams)},{' '}
                    <span className="sr-only">down </span>to{' '}
                    {instrument.operatingC[0]} °C
                  </>
                )}
              </span>
            </Text>
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
};
