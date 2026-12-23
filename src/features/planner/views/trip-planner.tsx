import type {FC, ReactNode} from 'react';
import type {PlanRun} from '#/features/planner/utils/plan-run';

import {useEffect, useRef, useState} from 'react';

import {AiTaskStatus} from '#/components/common/ai-task-status';
import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {TripForm} from '#/features/planner/forms/trip-form/trip-form';
import {useMapShow} from '#/features/planner/hooks/use-map-show';
import {useTripForm} from '#/features/planner/hooks/use-trip-form';
import {BRIEF_PLAN_REQUESTS} from '#/features/planner/utils/plan-run';
import {GuideNote} from '#/features/planner/views/guide-note';
import {LeftBehind} from '#/features/planner/views/left-behind';
import {PathChoice} from '#/features/planner/views/path-choice';
import {PlanCard} from '#/features/planner/views/plan-card';
import {PlanLog, foundIn} from '#/features/planner/views/plan-log';
import {usePlanner} from '#/features/planner/views/planner-provider';
import {RunMeter} from '#/features/planner/views/run-meter';
import {RunPanel} from '#/features/planner/views/run-panel';
import {TRIPS} from '#/features/trips/data/trips';
import {useConditionsQuery} from '#/features/trips/queries/use-conditions-query';
import {fitCheckOf} from '#/features/trips/utils/instrument-checks';
import {PathPlayer} from '#/features/trips/views/path-player';
import {StopsTable} from '#/features/trips/views/stops-table';
import {TripMap} from '#/features/trips/views/trip-map';
import {kitTotals} from '#/features/reservations/utils/kit';
import {TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';
import {formatPrice, formatWeight} from '#/utils/format';

/** What just happened on the map, for a screen reader. */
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

type TripPlannerProps = Readonly<{
  /** Stands last beside the map. */
  tour: ReactNode;
}>;

/**
 * The first screen: a real path that can be walked, and the button that has a
 * kit planned for it. The map stays where it is from there to the finished plan,
 * and only what stands beside it changes.
 */
export const TripPlanner: FC<TripPlannerProps> = ({tour}) => {
  const {run, status, problem, makePlan, stop, clear} = usePlanner();
  const [open, setOpen] = useState(false);
  const {form, trip, choose} = useTripForm({
    onPlan: (next) => {
      setOpen(false);
      makePlan(next);
    },
    onInvalid: () => setOpen(true),
  });

  const working = status === 'running';
  /** The run on the map: one at work, or one that ended with a plan. */
  const shown = run && (working || run.plan) ? run : undefined;
  const asked = shown?.trip ?? trip;
  const place = TRIPS[asked.place];
  const days = Number.isInteger(asked.days) && asked.days > 0 ? asked.days : 1;
  const {data: conditions, isError} = useConditionsQuery(place.slug, days);

  const map = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const show = useMapShow({map, trip: place, conditions, run: shown});
  const {plan} = show;
  const replaying = shown?.plan !== undefined && !plan;
  const checkFit = shown && fitCheckOf(place, shown.conditions);

  const part = shown ? (plan ? 'kit' : 'run') : 'trip';
  const lastPart = useRef(part);
  useEffect(() => {
    if (lastPart.current === part) return;
    // The button that was pressed is gone, and the focus would go with it.
    const lost =
      document.activeElement === document.body || lastPart.current === 'trip';
    lastPart.current = part;
    if (lost) panel.current?.focus({preventScroll: true});
  }, [part]);

  return (
    <div className="flex flex-col gap-10">
      <div className="relative -mx-4.5 -mt-7 flex flex-col gap-3 px-4.5 pt-4 [--stage:clamp(35rem,100svh-4.875rem,54rem)] md:-mx-10 md:px-10 @3xl/page:-mt-10 @6xl/page:grid @6xl/page:min-h-(--stage) @6xl/page:grid-cols-[27rem_1fr] @6xl/page:grid-rows-[auto_1fr] @6xl/page:gap-x-10 @6xl/page:gap-y-5 @6xl/page:pt-10">
        <div className="relative z-1 flex flex-col gap-3 @6xl/page:gap-4">
          <Heading
            level={1}
            size="stage"
            className="@6xl/page:w-max @6xl/page:max-w-[35rem]"
          >
            Watch an AI pack for {place.called}
          </Heading>
          <Text
            variant="muted"
            className="max-w-none text-sm @3xl/page:text-base"
          >
            Your own AI picks the instruments. The shop checks them against real
            heights and today’s forecast.
          </Text>
          <PathChoice
            place={place.slug}
            disabled={working}
            onChoose={(next) => {
              // The map shows the new place, and not the plan for the last one.
              if (run && run.trip.place !== next) clear();
              choose(next);
            }}
          />
        </div>

        <div
          ref={map}
          className="relative -mx-4.5 -mt-3 h-[clamp(14rem,100svh-35.5rem,34rem)] md:-mx-10 @3xl/page:h-[clamp(15rem,100svh-32rem,40rem)] @6xl/page:absolute @6xl/page:inset-x-0 @6xl/page:top-0 @6xl/page:mx-0 @6xl/page:mt-0 @6xl/page:h-(--stage)"
        >
          <TripMap
            key={place.slug}
            trip={place}
            conditions={conditions}
            scene={show.scene}
            className="top-1/2 left-1/2 w-[min(112%,25rem)] @3xl/page:w-[min(100%,48rem)] @6xl/page:top-[45%] @6xl/page:left-[calc(50%+14rem)] @6xl/page:w-[min(100cqw-30rem,var(--stage)*4/3)]"
            note={show.note ? <GuideNote {...show.note} /> : null}
            noteAt={show.noteAt}
            usedAt={show.usedAt}
          />
          {/* Keeps the words beside the map off its contour lines. */}
          <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[42rem] bg-linear-to-r from-background from-50% to-transparent @6xl/page:block" />
        </div>

        <div className="relative z-1 @6xl/page:col-start-2 @6xl/page:row-start-2 @6xl/page:self-end @6xl/page:pb-6">
          <PathPlayer
            trip={place}
            light={show.scene.light}
            paceMs={show.scene.paceMs}
            byAi={show.scene.byAi}
            playing={show.playing}
            walk={show.walk}
          />
        </div>

        <div
          ref={panel}
          tabIndex={-1}
          role="group"
          aria-label="Your trip"
          className="relative z-1 grid items-start gap-x-10 gap-y-3 @3xl/page:grid-cols-2 @6xl/page:col-start-1 @6xl/page:row-start-2 @6xl/page:grid-cols-1 @6xl/page:content-start"
        >
          <div className="flex flex-col gap-3">
            {shown ? (
              <RunPanel
                run={shown}
                working={working}
                plan={plan}
                onStop={stop}
                onSkip={show.skip}
                onChange={() => {
                  clear();
                  setOpen(true);
                }}
              />
            ) : (
              <TripForm
                form={form}
                trip={trip}
                open={open}
                onOpenChange={setOpen}
                waiting={status === 'waiting'}
                onStop={stop}
              />
            )}
            <AiTaskStatus
              status={replaying ? 'running' : status}
              running={
                replaying
                  ? 'The plan is ready. The map shows how it came about'
                  : `${run ? ANSWERER_WORDS[run.answerer].subject : 'The AI'} is planning your kit`
              }
              problem={problem}
            />
            {run && !shown && !problem && status === 'idle' ? (
              <Text role="status">
                You stopped the plan. Below is what was looked up until then.
              </Text>
            ) : null}
            {run ? (
              <RunMeter key={run.id} run={run} playing={replaying} />
            ) : null}
            <Text role="status" className="sr-only">
              {run ? newsOf(run) : null}
            </Text>
          </div>
          {shown ? null : (
            <div className="flex flex-col gap-3">
              <AiOffer compact requests={BRIEF_PLAN_REQUESTS} />
              {tour}
            </div>
          )}
        </div>
      </div>

      <div className="grid items-start gap-x-10 gap-y-7 @5xl/page:grid-cols-2">
        {run ? (
          <div className="flex flex-col gap-6">
            {plan && plan.items.length > 0 ? (
              <PlanCard
                plan={plan}
                checkOf={(item) => checkFit?.(item)?.text}
              />
            ) : null}
            {plan ? <LeftBehind run={run} /> : null}
            <PlanLog run={run} />
          </div>
        ) : null}
        <StopsTable
          trip={place}
          days={days}
          conditions={conditions}
          failed={isError}
        />
      </div>
    </div>
  );
};
