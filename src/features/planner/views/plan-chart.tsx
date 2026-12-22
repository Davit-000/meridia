import type {FC} from 'react';
import type {MarkState} from '#/features/catalog/views/field-chart';
import type {PlanStage} from '#/features/planner/hooks/use-plan-stage';
import type {PlanRun} from '#/features/planner/views/planner-provider';

import {Text} from '#/components/common/text';
import {MARKS} from '#/features/catalog/data/chart-marks';
import {PLAIN_SCENE} from '#/features/catalog/utils/chart-scene';
import {FieldChart} from '#/features/catalog/views/field-chart';
import {GuideNote} from '#/features/planner/views/guide-note';
import {RunMeter} from '#/features/planner/views/run-meter';
import {ShopChecks} from '#/features/planner/views/shop-checks';
import {ReserveKitButton} from '#/features/reservations/views/reserve-kit-button';
import {formatPrice, formatWeight} from '#/utils/format';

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

type PlanChartProps = Readonly<{
  run?: PlanRun;
  stage: PlanStage;
  /** Slugs that the filters of the catalog let through. */
  matching: ReadonlySet<string>;
}>;

/** The chart, the plan on it, and what the plan comes to. */
export const PlanChart: FC<PlanChartProps> = ({run, stage, matching}) => {
  const {trip, plan} = run ?? {};
  const {soFar} = stage;
  const items = stage.plan?.items ?? [];
  const filtered = matching.size < MARKS.length;
  const filteredOut = new Map<string, MarkState>(
    MARKS.flatMap(({slug}) => (matching.has(slug) ? [] : [[slug, 'faded']])),
  );

  return (
    <div className="flex flex-col gap-3">
      <FieldChart
        states={run ? stage.states : filteredOut}
        scene={
          run
            ? stage.scene
            : {...PLAIN_SCENE, fog: filtered, lit: filtered ? matching : NONE}
        }
        note={stage.note ? <GuideNote {...stage.note} /> : null}
      />
      <div className="relative flex flex-col gap-1">
        {trip && items.length > 0 ? (
          <>
            {/* The card of the plan says the same to screen readers, at once. */}
            <Text
              asChild
              variant="price"
              className="flex flex-wrap gap-x-6 text-4xl"
            >
              <div aria-hidden="true" data-testid="kit-total">
                <Total
                  amount={formatPrice(soFar.priceUsd)}
                  limit={
                    trip.budgetUsd ? formatPrice(trip.budgetUsd) : undefined
                  }
                />
                <Total
                  amount={formatWeight(soFar.weightGrams)}
                  limit={
                    trip.maxWeightGrams
                      ? formatWeight(trip.maxWeightGrams)
                      : undefined
                  }
                />
              </div>
            </Text>
            {stage.arrived ? <ShopChecks trip={trip} /> : null}
            {stage.arrived ? (
              <div className="py-3">
                <ReserveKitButton
                  items={items.map(({slug, quantity}) => ({slug, quantity}))}
                  label="Reserve this kit"
                />
              </div>
            ) : null}
          </>
        ) : null}
        {run ? (
          <RunMeter
            key={run.id}
            run={run}
            playing={Boolean(plan) && !stage.arrived}
          />
        ) : (
          <Text variant="small">
            Each instrument stands where it is used. Plan a trip and follow the
            AI’s light across the island.
          </Text>
        )}
        {plan && items.length > 1 ? (
          <Text variant="small">
            The line joins the kit. It is not a way to walk.
          </Text>
        ) : null}
      </div>
    </div>
  );
};

const NONE: ReadonlySet<string> = new Set();
