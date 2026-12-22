import type {FC, ReactNode} from 'react';
import type {MarkState} from '#/features/catalog/views/field-chart';
import type {PlanRun} from '#/features/planner/views/planner-provider';

import {Text} from '#/components/common/text';
import {useReveal} from '#/components/common/use-reveal';
import {MARKS} from '#/features/catalog/data/chart-marks';
import {chartRoute} from '#/features/catalog/utils/chart-route';
import {FieldChart} from '#/features/catalog/views/field-chart';
import {findingsOf} from '#/features/planner/utils/plan-findings';
import {RunMeter} from '#/features/planner/views/run-meter';
import {ReserveKitButton} from '#/features/reservations/views/reserve-kit-button';
import {kitTotals} from '#/features/reservations/utils/kit';
import {formatPrice, formatWeight} from '#/utils/format';

const LEG_MS = 450;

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

type PlanChartProps = Readonly<{run: PlanRun}>;

/** The chart while a plan is made: every state on it comes from the run. */
export const PlanChart: FC<PlanChartProps> = ({run}) => {
  const {trip, steps, plan} = run;
  const items = plan?.items ?? [];
  const route = chartRoute(
    MARKS.filter(({slug}) => items.some((item) => item.slug === slug)),
  );
  const joined = route.slice(0, useReveal(route.length, LEG_MS));
  const reached = new Set(joined.map(({slug}) => slug));
  const soFar = kitTotals(items.filter(({slug}) => reached.has(slug)));

  const states = new Map<string, MarkState>(
    plan ? MARKS.map(({slug}) => [slug, 'faded']) : [],
  );
  for (const {slug, state} of findingsOf(steps, trip, plan)) {
    const waits = state === 'chosen' && !reached.has(slug);
    states.set(slug, waits ? 'seen' : state);
  }

  return (
    <ChartFrame
      chart={<FieldChart states={states} route={joined} />}
      caption={
        <>
          {items.length > 0 ? (
            // The card of the plan says the same to screen readers, at once.
            <Text
              asChild
              variant="price"
              className="flex flex-wrap gap-x-6 text-3xl"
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
          ) : null}
          {items.length > 0 ? (
            <div className="py-3">
              <ReserveKitButton
                items={items.map(({slug, quantity}) => ({slug, quantity}))}
                label="Reserve this kit"
              />
            </div>
          ) : null}
          <RunMeter run={run} />
          {items.length > 1 ? (
            <Text variant="small">
              The line joins the kit. It is not a way to walk.
            </Text>
          ) : null}
        </>
      }
    />
  );
};

type ChartFrameProps = Readonly<{chart: ReactNode; caption: ReactNode}>;

export const ChartFrame: FC<ChartFrameProps> = ({chart, caption}) => (
  <div className="flex flex-col gap-3">
    {chart}
    <div className="flex flex-col gap-1">{caption}</div>
  </div>
);
