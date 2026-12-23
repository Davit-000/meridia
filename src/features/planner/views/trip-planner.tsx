import type {FC, ReactNode} from 'react';
import type {PlanRun} from '#/features/planner/views/planner-provider';

import {useEffect, useRef} from 'react';
import {MapPinXIcon, PencilIcon, SquareIcon} from 'lucide-react';

import {AiTaskStatus} from '#/components/common/ai-task-status';
import {BulletList} from '#/components/common/bullet-list';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';
import {TripForm} from '#/features/planner/forms/trip-form/trip-form';
import {usePlanStage} from '#/features/planner/hooks/use-plan-stage';
import {LeftBehind} from '#/features/planner/views/left-behind';
import {PlanChart} from '#/features/planner/views/plan-chart';
import {PlanCard} from '#/features/planner/views/plan-card';
import {PlanLog, foundIn} from '#/features/planner/views/plan-log';
import {
  BRIEF_PLAN_REQUESTS,
  usePlanner,
} from '#/features/planner/views/planner-provider';
import {kitTotals} from '#/features/reservations/utils/kit';
import {TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';
import {formatPrice, formatWeight} from '#/utils/format';

const limitsOf = ({trip}: PlanRun) =>
  [
    `${trip.days} ${trip.days === 1 ? 'day' : 'days'}`,
    trip.budgetUsd ? `up to ${formatPrice(trip.budgetUsd)}` : null,
    trip.maxWeightGrams ? `up to ${formatWeight(trip.maxWeightGrams)}` : null,
  ]
    .filter(Boolean)
    .join(', ');

/** What just happened on the chart, for a screen reader. */
const newsOf = ({steps, plan}: PlanRun) => {
  if (plan) {
    const {priceUsd, weightGrams} = kitTotals(plan.items);
    const count = plan.items.length;
    return count > 0
      ? `The plan is ready. ${count} ${count === 1 ? 'instrument' : 'instruments'}, ${formatPrice(priceUsd)} and ${formatWeight(weightGrams)} together.`
      : 'No kit suits this trip.';
  }
  const last = steps.findLast(({status}) => status === 'done');
  return last
    ? [TOOL_TITLES[last.name], foundIn(last)].filter(Boolean).join('. ')
    : '';
};

const NoKit: FC<{run: PlanRun}> = ({run}) => (
  <Empty className="border">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <MapPinXIcon />
      </EmptyMedia>
      <EmptyTitle>No kit suits this trip</EmptyTitle>
      <EmptyDescription>
        Give it more room in the budget or the weight, or ask for other
        readings.
      </EmptyDescription>
    </EmptyHeader>
    {run.plan && run.plan.gaps.length > 0 ? (
      <BulletList items={run.plan.gaps} />
    ) : null}
  </Empty>
);

type TripPlannerProps = Readonly<{
  /** The title of the page, above the form. */
  header: ReactNode;
  /** Slugs that the filters of the catalog let through. */
  matching: ReadonlySet<string>;
}>;

/**
 * A trip, and the chart on which its kit is planned. The form gives way to the
 * plan, so on a phone the chart is in view while the AI works.
 */
export const TripPlanner: FC<TripPlannerProps> = ({header, matching}) => {
  const {run, status, problem, makePlan, stop, clear} = usePlanner();
  const stage = usePlanStage(run);
  const working = status === 'running';
  const showsPlan = Boolean(run) && (working || Boolean(run?.plan));
  const playing = Boolean(run?.plan) && !stage.arrived;
  const stopped = run && !showsPlan && !problem && status === 'idle';

  const place = useRef<HTMLDivElement>(null);
  const newsPlace = useRef<HTMLDivElement>(null);
  const chartPlace = useRef<HTMLDivElement>(null);
  const showed = useRef(showsPlan);
  useEffect(() => {
    if (showed.current === showsPlan) return;
    showed.current = showsPlan;
    // The button that was pressed is gone, and the focus would go with it.
    place.current?.focus({preventScroll: true});
    const news = showsPlan ? chartPlace : newsPlace;
    news.current?.scrollIntoView({block: 'nearest'});
  }, [showsPlan]);

  return (
    <div className="grid items-start gap-x-10 gap-y-7 @5xl/page:grid-cols-[5fr_7fr] @5xl/page:grid-rows-[auto_1fr]">
      <div className="flex flex-col gap-6">
        {header}
        <div
          ref={place}
          tabIndex={-1}
          role="group"
          aria-label="Your trip"
          className="flex flex-col gap-4"
        >
          {run && showsPlan ? (
            <Item variant="outline">
              <ItemContent>
                <ItemTitle>Your trip: {limitsOf(run)}</ItemTitle>
                <ItemDescription>{run.trip.description}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Button variant="outline" onClick={working ? stop : clear}>
                  {working ? (
                    <SquareIcon data-icon="inline-start" />
                  ) : (
                    <PencilIcon data-icon="inline-start" />
                  )}
                  {working ? 'Stop' : 'Change the trip'}
                </Button>
              </ItemActions>
            </Item>
          ) : null}
          {/* Hidden and not gone, so that it keeps what was typed. */}
          <div hidden={showsPlan}>
            <TripForm
              waiting={status === 'waiting'}
              onPlan={makePlan}
              onStop={stop}
            />
          </div>
          <div ref={newsPlace} className="scroll-mb-28 empty:hidden">
            <AiTaskStatus
              status={playing ? 'running' : status}
              running={
                playing
                  ? 'The plan is ready. The chart shows how it came about'
                  : `${run ? ANSWERER_WORDS[run.answerer].subject : 'The AI'} is planning your kit`
              }
              problem={problem}
            />
          </div>
          {stopped ? (
            <Text role="status">
              You stopped the plan. The chart shows what was looked at until
              then.
            </Text>
          ) : null}
          {showsPlan ? null : <AiOffer requests={BRIEF_PLAN_REQUESTS} />}
          <Text role="status" className="sr-only">
            {run ? newsOf(run) : null}
          </Text>
        </div>
      </div>

      <div
        ref={chartPlace}
        className="scroll-mt-44 scroll-mb-24 @5xl/page:sticky @5xl/page:top-24 @5xl/page:col-start-2 @5xl/page:row-span-2 @5xl/page:row-start-1"
      >
        <PlanChart run={run} stage={stage} matching={matching} />
      </div>

      {run ? (
        <div className="flex flex-col gap-6">
          {stage.arrived && stage.plan ? (
            <>
              {stage.plan.items.length > 0 ? (
                <PlanCard plan={stage.plan} />
              ) : (
                <NoKit run={run} />
              )}
              <LeftBehind run={run} />
            </>
          ) : null}
          <PlanLog run={run} />
        </div>
      ) : null}
    </div>
  );
};
