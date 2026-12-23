import type {FC} from 'react';
import type {TripSlug} from '#/features/trips/data/trips';

import {BackpackIcon, SquareIcon} from 'lucide-react';

import {AiTaskStatus} from '#/components/common/ai-task-status';
import {LimitMeter} from '#/components/common/limit-meter';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {MISSIONS} from '#/features/duel/data/missions';
import {kitItems, mostPoints} from '#/features/duel/utils/duel-rules';
import {DUEL_REQUESTS} from '#/features/duel/utils/duel-run';
import {useDuel} from '#/features/duel/views/duel-provider';
import {PackingList} from '#/features/duel/views/packing-list';
import {kitTotals} from '#/features/reservations/utils/kit';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';
import {cn} from '#/utils/cn';
import {formatPrice, formatWeight} from '#/utils/format';

const RIVALS = {
  own: 'my AI',
  free: 'the free AI',
  scripted: 'the script',
} as const;

type PackingPanelProps = Readonly<{place: TripSlug; onPlan: () => void}>;

/** The visitor packs here by tapping, and then their AI does the same. */
export const PackingPanel: FC<PackingPanelProps> = ({place, onPlan}) => {
  const duel = useDuel();
  const answerer = useAnswerer();
  const scripted = useIsScripted();
  const kit = duel.kitFor(place);
  const {budgetUsd, maxWeightGrams} = MISSIONS[place];
  const {priceUsd, weightGrams} = kitTotals(kitItems(kit));
  const busy = duel.status !== 'idle';

  return (
    <div className="flex flex-col gap-3 @3xl/page:col-span-2 @6xl/page:col-span-1">
      <Text className="text-sm">
        A tap packs an instrument. It brings its points at each stop, until it
        gets too cold for it.
      </Text>
      <PackingList
        place={place}
        kit={kit}
        disabled={busy}
        onPack={(next) => duel.pack(place, next)}
      />
      <AiTaskStatus
        status={duel.status}
        running={`${ANSWERER_WORDS[duel.packer ?? 'own'].subject} is packing. It gets the same list, and not your kit`}
        problem={duel.problem}
      />
      <div
        className={cn(
          'sticky z-20 -mx-4.5 flex flex-col gap-2.5 border-t bg-background px-4.5 py-3 md:mx-0 md:px-0',
          // Above the notice of the scripted demo.
          scripted ? 'bottom-14 sm:bottom-16' : 'bottom-0',
        )}
      >
        <div className="flex gap-5">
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
        </div>
        {busy ? null : (
          <AiOffer
            compact
            requests={DUEL_REQUESTS}
            task="game"
            withScript={false}
          />
        )}
        {busy ? (
          <Button
            key="stop"
            variant="outline"
            className="self-start"
            onClick={duel.stop}
          >
            <SquareIcon data-icon="inline-start" />
            Stop
          </Button>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Button
              key="challenge"
              disabled={kit.length === 0}
              onClick={() => duel.challengeAi(place)}
            >
              <BackpackIcon data-icon="inline-start" />
              Now {RIVALS[answerer ?? 'own']} packs
            </Button>
            {kit.length > 0 ? (
              <Text className="text-sm tabular-nums">
                Your kit: up to {mostPoints(place, kit)} points
              </Text>
            ) : null}
          </div>
        )}
      </div>
      {busy ? null : (
        <Text variant="small">
          {scripted ? null : (
            <>
              No AI?{' '}
              <Button
                variant="link"
                className="h-auto p-0 text-sm"
                disabled={kit.length === 0}
                onClick={() => duel.challengeRules(place)}
              >
                Play against fixed rules
              </Button>{' '}
              that take the most points for the money.{' '}
            </>
          )}
          <Button
            variant="link"
            className="h-auto p-0 text-sm"
            onClick={onPlan}
          >
            Have a kit planned instead
          </Button>
        </Text>
      )}
    </div>
  );
};
