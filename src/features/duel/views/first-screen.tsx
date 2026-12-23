import type {FC, ReactNode} from 'react';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {DuelRun} from '#/features/duel/utils/duel-run';
import type {TripSlug} from '#/features/trips/data/trips';

import {useRef} from 'react';
import {useNavigate} from '@tanstack/react-router';
import {BackpackIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {TEST_NIGHTS} from '#/features/duel/data/test-nights';
import {useNightShow} from '#/features/duel/hooks/use-night-show';
import {rivalName} from '#/features/duel/utils/duel-run';
import {useShowPart} from '#/features/duel/hooks/use-show-part';
import {ChallengePanel} from '#/features/duel/views/challenge-panel';
import {useDuel} from '#/features/duel/views/duel-provider';
import {FailureList} from '#/features/duel/views/failure-list';
import {KitReport} from '#/features/duel/views/kit-report';
import {NightClock} from '#/features/duel/views/night-clock';
import {NightNote} from '#/features/duel/views/night-note';
import {NightPanel} from '#/features/duel/views/night-panel';
import {NightTable} from '#/features/duel/views/night-table';
import {NoteReport} from '#/features/duel/views/note-report';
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
import {usePanelFocus} from '#/hooks/use-panel-focus';
import {formatDay} from '#/utils/format';

type FirstScreenProps = Readonly<{
  /** Stands last beside the map. */
  tour?: ReactNode;
  /** From a friend's link. The visitor packs for this path, against this kit. */
  challenge?: Readonly<{
    place: TripSlug;
    /** Missing until the browser has read the link. */
    kit?: DuelKit;
  }>;
}>;

/**
 * The first screen: a real path, and the game on it. The visitor packs a kit,
 * their AI packs another, and a past night tests both. Having a
 * kit planned without a game happens on the same map, and so does a friend's
 * challenge.
 */
export const FirstScreen: FC<FirstScreenProps> = ({tour, challenge}) => {
  const planner = usePlannerScreen(challenge?.place);
  const duel = useDuel();
  const navigate = useNavigate();
  // A game against an AI is on the home page, and one against a friend on the
  // page of exactly this challenge.
  const isHere = (one: DuelRun) =>
    challenge
      ? one.rival === 'friend' &&
        one.duel.place === challenge.place &&
        one.duel.theirs.join() === challenge.kit?.join()
      : one.rival !== 'friend';
  const run = duel.run && isHere(duel.run) ? duel.run : undefined;
  const night = useNightShow(run);
  const screen = challenge && duel.screen ? 'pack' : duel.screen;
  const isPlan = screen === 'plan';
  const trip = run ? TRIPS[run.duel.place] : planner.place;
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
      : screen === 'pack' && duel.status === 'running'
        ? 'waiting'
        : screen;
  usePanelFocus(panel, part, part === 'start' || part === 'trip');
  useShowPart(part, {map, panel});

  const checkFit = fitCheckOf(trip, conditions ?? null);
  const rival = run ? rivalName(run.rival) : '';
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
      : challenge
        ? {
            title: `Out-pack your friend on ${called}`,
            lead: 'Their kit stays hidden until yours is packed. They may know how cold the night gets.',
          }
        : screen === 'pack'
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
        onChoose={
          challenge
            ? undefined
            : (next) => {
                duel.clear();
                planner.choose(next);
              }
        }
        night={night !== null}
        overMap={
          night ? (
            <NightClock
              hour={night.now.hour}
              className="absolute top-10 right-10 hidden rounded-lg bg-background/75 px-2 text-5xl @6xl/page:block"
            />
          ) : null
        }
        panelLabel={isPlan && !night ? 'Your trip' : 'The game'}
      >
        {night && run ? (
          <NightPanel
            run={run}
            night={night}
            onAgain={duel.clear}
            onPlayAi={() => {
              duel.clear();
              duel.show('pack');
              planner.choose(place);
              void navigate({to: '/'});
            }}
          />
        ) : challenge ? (
          <ChallengePanel place={place} rival={challenge.kit} />
        ) : isPlan ? (
          <PlannerPanel
            screen={planner}
            plan={show.plan}
            onSkip={show.skip}
            onBack={() => duel.show('start')}
          />
        ) : screen === 'pack' ? (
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
        {night && run ? (
          <>
            {night.over ? (
              <div className="flex flex-col gap-7 @5xl/page:col-span-2">
                {run.note ? <NoteReport {...run} note={run.note} /> : null}
                <FailureList past={night.past} rival={rival} />
              </div>
            ) : null}
            <div className="flex flex-col gap-7">
              {night.over ? (
                <KitReport
                  run={run}
                  checkFit={checkFit}
                  side="mine"
                  title="Your kit"
                />
              ) : null}
              <NightTable place={place} />
            </div>
            {night.over ? (
              <KitReport
                run={run}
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
