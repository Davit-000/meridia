import type {FC, ReactNode} from 'react';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

import {useEffect, useRef} from 'react';
import {useNavigate} from '@tanstack/react-router';
import {BackpackIcon} from 'lucide-react';

import {TextLink} from '#/components/router/text-link';
import {Button} from '#/components/ui/button';
import {TEST_NIGHTS} from '#/features/duel/data/test-nights';
import {useNightShow} from '#/features/duel/hooks/use-night-show';
import {DUEL_REQUESTS, rivalName} from '#/features/duel/utils/duel-run';
import {dismissGame} from '#/features/duel/utils/game-notice';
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
import {TRIPS} from '#/features/trips/data/trips';
import {
  choosePlace,
  useChosenPlace,
  useStayAt,
} from '#/features/trips/hooks/use-chosen-place';
import {useWalkShow} from '#/features/trips/hooks/use-walk-show';
import {useConditionsQuery} from '#/features/trips/queries/use-conditions-query';
import {fitCheckOf} from '#/features/trips/utils/instrument-checks';
import {LightNote} from '#/features/trips/views/light-note';
import {StopsTable} from '#/features/trips/views/stops-table';
import {TripStage} from '#/features/trips/views/trip-stage';
import {FreeHint} from '#/features/visitor-ai/views/free-hint';
import {usePanelFocus} from '#/hooks/use-panel-focus';
import {formatDay} from '#/utils/format';

type GameScreenProps = Readonly<{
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
 * A real path, and the game on it. The visitor packs a kit, their AI packs
 * another, and a past night tests both. A friend's challenge is the same game
 * against the kit in their link.
 */
export const GameScreen: FC<GameScreenProps> = ({tour, challenge}) => {
  const duel = useDuel();
  const chosen = useChosenPlace();
  const navigate = useNavigate();
  const packsAt = challenge ? undefined : duel.packsAt;
  useStayAt(packsAt);
  const asked = challenge?.place ?? packsAt ?? chosen;
  const game = duel.gameAt(asked, challenge !== undefined);
  // Against a friend, it belongs to exactly this challenge.
  const run =
    challenge && game?.duel.theirs.join() !== challenge.kit?.join()
      ? undefined
      : game;
  const night = useNightShow(run);
  const screen = challenge && duel.screen ? 'pack' : duel.screen;
  const trip = TRIPS[asked];
  const place = trip.slug;
  const {days} = trip.brief;
  const {data: conditions, isError} = useConditionsQuery(place, days);

  // Whoever sees the game needs no message about it.
  const seenAt = run && !challenge ? place : undefined;
  useEffect(() => {
    if (seenAt) dismissGame(seenAt);
  }, [seenAt]);

  const map = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const show = useWalkShow({map, trip, conditions, asleep: night !== null});

  const part = night
    ? night.over
      ? 'result'
      : 'night'
    : screen === 'pack' && !challenge && duel.status === 'running'
      ? 'waiting'
      : screen;
  usePanelFocus(panel, part, part === 'start');
  useShowPart(part, {map, panel});

  const checkFit = fitCheckOf(trip, conditions ?? null);
  const rival = run ? rivalName(run) : '';
  const {called} = trip;
  const words = night
    ? {
        title: `The night of ${formatDay(TEST_NIGHTS[place].date)}`,
        lead: `In a weather model of ten years on ${called}, no other night catches more instruments.`,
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
            lead: 'You each pack a kit, and one past night tests both. Your AI can be ChatGPT, Claude or Gemini. Meridian pays $0 for it and holds no AI key.',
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
                ...show,
                note: show.note ? <LightNote {...show.note} /> : null,
              }
        }
        busy={duel.status !== 'idle' || (night !== null && !night.over)}
        onChoose={
          challenge
            ? undefined
            : (next) => {
                // One on another path stays there until it is seen.
                if (run && next !== place) duel.clear(run);
                choosePlace(next);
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
        panelLabel="The game"
      >
        {night && run ? (
          <NightPanel
            run={run}
            night={night}
            onAgain={() => duel.clear(run)}
            onPlayAi={() => {
              duel.clear(run);
              duel.show('pack');
              choosePlace(place);
              void navigate({to: '/'});
            }}
          />
        ) : challenge ? (
          <ChallengePanel place={place} rival={challenge.kit} />
        ) : screen === 'pack' ? (
          <PackingPanel place={place} />
        ) : (
          <div className="flex flex-col items-start gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Button onClick={() => duel.show('pack')}>
                <BackpackIcon data-icon="inline-start" />
                Pack my kit
              </Button>
              <FreeHint requests={DUEL_REQUESTS} />
            </div>
            <TextLink to="/planner" className="text-sm">
              Or just have a kit planned
            </TextLink>
            {tour}
          </div>
        )}
      </TripStage>

      <div className="grid items-start gap-x-10 gap-y-7 @5xl/page:grid-cols-2">
        {night && run ? (
          <>
            {night.over ? (
              <div className="flex flex-col gap-7 wrap-anywhere @5xl/page:col-span-2">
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
              // The other side can have any name, also one long word.
              <div className="wrap-anywhere">
                <KitReport
                  run={run}
                  checkFit={checkFit}
                  side="theirs"
                  title={`${rival}’s kit`}
                />
              </div>
            ) : null}
          </>
        ) : null}
        {night ? null : (
          <StopsTable
            trip={trip}
            days={days}
            conditions={conditions}
            failed={isError}
          />
        )}
      </div>
    </div>
  );
};
