import type {FC, ReactNode} from 'react';

import {useRef} from 'react';
import {BackpackIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {TEST_NIGHTS} from '#/features/duel/data/test-nights';
import {useNightShow} from '#/features/duel/hooks/use-night-show';
import {useShowPart} from '#/features/duel/hooks/use-show-part';
import {clockAt} from '#/features/duel/utils/night-beats';
import {useDuel} from '#/features/duel/views/duel-provider';
import {FailureList} from '#/features/duel/views/failure-list';
import {KitReport} from '#/features/duel/views/kit-report';
import {NightNote} from '#/features/duel/views/night-note';
import {NightPanel} from '#/features/duel/views/night-panel';
import {NightTable} from '#/features/duel/views/night-table';
import {PackingPanel} from '#/features/duel/views/packing-panel';
import {useMapShow} from '#/features/planner/hooks/use-map-show';
import {usePlannerScreen} from '#/features/planner/hooks/use-planner-screen';
import {GuideNote} from '#/features/planner/views/guide-note';
import {PlannerDetails} from '#/features/planner/views/planner-details';
import {PlannerPanel} from '#/features/planner/views/planner-panel';
import {TRIPS} from '#/features/trips/data/trips';
import {fitCheckOf} from '#/features/trips/utils/instrument-checks';
import {StopsTable} from '#/features/trips/views/stops-table';
import {TripStage} from '#/features/trips/views/trip-stage';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {usePanelFocus} from '#/hooks/use-panel-focus';
import {formatDay} from '#/utils/format';

type FirstScreenProps = Readonly<{
  /** Stands last beside the map. */
  tour: ReactNode;
}>;

/**
 * The first screen: a real path, and the game on it. The visitor packs a kit,
 * their AI packs another, and a past night tests both. Having a
 * kit planned without a game happens on the same map.
 */
export const FirstScreen: FC<FirstScreenProps> = ({tour}) => {
  const planner = usePlannerScreen();
  const duel = useDuel();
  const night = useNightShow(duel.run);
  const isPlan = duel.screen === 'plan';
  const trip = duel.run ? TRIPS[duel.run.duel.place] : planner.place;
  const place = trip.slug;
  const {conditions} = planner;

  const map = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const show = useMapShow({
    map,
    trip,
    conditions,
    run: isPlan ? planner.shown : undefined,
    asleep: night !== null,
  });

  const part = night
    ? night.over
      ? 'result'
      : 'night'
    : isPlan
      ? planner.shown
        ? show.plan
          ? 'kit'
          : 'run'
        : 'trip'
      : duel.screen === 'pack' && duel.status === 'running'
        ? 'waiting'
        : duel.screen;
  usePanelFocus(panel, part, part === 'start' || part === 'trip');
  useShowPart(part, {map, panel});

  const checkFit = fitCheckOf(trip, conditions ?? null);
  const rival = duel.run ? ANSWERER_WORDS[duel.run.answerer].subject : '';
  const {called} = trip;
  const words = night
    ? {
        title: `The night of ${formatDay(TEST_NIGHTS[place].date)}`,
        lead: `In a weather model of ten years on ${called}, no other night catches more instruments.`,
      }
    : isPlan
      ? {
          title: `Watch an AI pack for ${called}`,
          lead: 'Your own AI picks the instruments. The shop checks them against real heights and today’s forecast.',
        }
      : duel.screen === 'pack'
        ? {
            title: `Pack for ${called}`,
            lead: duel.knows(place)
              ? 'You have seen this night, so this time the other side is told how cold it gets too.'
              : 'The night that catches the most instruments is coming. Neither of you is told how cold it gets.',
          }
        : {
            title: `Out-pack your AI on ${called}`,
            lead: 'You each pack a kit. A past night tests both: the one that catches the most instruments.',
          };

  return (
    <div className="flex flex-col gap-10">
      <TripStage
        map={map}
        panel={panel}
        trip={trip}
        {...words}
        weather={night ? night.weather : conditions}
        show={
          night
            ? {
                scene: night.scene,
                note:
                  night.over || night.now.stop === undefined ? null : (
                    <NightNote beat={night.now} rival={rival} />
                  ),
                noteAt: night.over ? undefined : night.now.stop,
                failure: night.failure,
                outAt: night.outAt,
                playing: !night.over,
                walk: {onToggle: night.over ? night.again : night.skip},
              }
            : {
                scene: show.scene,
                note: show.note ? <GuideNote {...show.note} /> : null,
                noteAt: show.noteAt,
                usedAt: show.usedAt,
                playing: show.playing,
                walk: show.walk,
              }
        }
        busy={
          planner.working ||
          duel.status !== 'idle' ||
          (night !== null && !night.over)
        }
        onChoose={(next) => {
          duel.clear();
          planner.choose(next);
        }}
        night={night !== null}
        overMap={
          night ? (
            <div
              aria-hidden="true"
              data-keep-clear
              className="absolute top-4 right-4 rounded-lg bg-background/75 px-2 text-right font-display text-3xl tabular-nums @6xl/page:top-10 @6xl/page:right-10 @6xl/page:text-5xl"
            >
              {clockAt(night.now.hour)}
            </div>
          ) : null
        }
        panelLabel={isPlan && !night ? 'Your trip' : 'The game'}
      >
        {night && duel.run ? (
          <NightPanel run={duel.run} night={night} onAgain={duel.clear} />
        ) : isPlan ? (
          <PlannerPanel
            screen={planner}
            plan={show.plan}
            onSkip={show.skip}
            onBack={() => duel.show('start')}
          />
        ) : duel.screen === 'pack' ? (
          <PackingPanel place={place} onPlan={() => duel.show('plan')} />
        ) : (
          <div className="flex flex-col items-start gap-3">
            <Button onClick={() => duel.show('pack')}>
              <BackpackIcon data-icon="inline-start" />
              Pack my kit
            </Button>
            <Button
              variant="link"
              className="h-auto p-0 text-sm"
              onClick={() => duel.show('plan')}
            >
              Or just have a kit planned
            </Button>
            {tour}
          </div>
        )}
      </TripStage>

      <div className="grid items-start gap-x-10 gap-y-7 @5xl/page:grid-cols-2">
        {night && duel.run ? (
          <>
            {night.over ? (
              <div className="@5xl/page:col-span-2">
                <FailureList past={night.past} rival={rival} />
              </div>
            ) : null}
            <div className="flex flex-col gap-7">
              {night.over ? (
                <KitReport
                  run={duel.run}
                  checkFit={checkFit}
                  side="mine"
                  title="Your kit"
                />
              ) : null}
              <NightTable place={place} />
            </div>
            {night.over ? (
              <KitReport
                run={duel.run}
                checkFit={checkFit}
                side="theirs"
                title={`${rival}’s kit`}
              />
            ) : null}
          </>
        ) : null}
        {isPlan && !night ? (
          <PlannerDetails screen={planner} plan={show.plan} />
        ) : null}
        {night ? null : (
          <StopsTable
            trip={planner.place}
            days={planner.days}
            conditions={conditions}
            failed={planner.noForecast}
          />
        )}
      </div>
    </div>
  );
};
