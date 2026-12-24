import type {FC, ReactNode, RefObject} from 'react';
import type {RealTrip, TripSlug} from '#/features/trips/data/trips';
import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {MapFailure, MapWeather} from '#/features/trips/views/trip-map';

import {ShieldCheckIcon} from 'lucide-react';

import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {PathChoice} from '#/features/trips/views/path-choice';
import {PathPlayer} from '#/features/trips/views/path-player';
import {TripMap} from '#/features/trips/views/trip-map';
import {cn} from '#/utils/cn';

/** What the map shows, and who has its light. */
export type StageShow = Readonly<{
  scene: MapScene;
  /** What the light is at, beside it. */
  note?: ReactNode;
  noteAt?: number;
  usedAt?: ReadonlyMap<number, ReadonlyArray<string>>;
  failure?: MapFailure;
  outAt?: ReadonlyMap<number, number>;
  playing: boolean;
  walk?: Readonly<{
    onToggle: () => void;
    /** Missing where the light cannot be put somewhere. */
    onLeaveAt?: (metres: number) => void;
  }>;
}>;

type TripStageProps = Readonly<{
  /** Its element, to know whether it is in view. */
  map: RefObject<HTMLDivElement | null>;
  trip: RealTrip;
  title: string;
  lead: string;
  /** The one thing to remember, after the lead. */
  promise?: string;
  weather?: MapWeather;
  weatherLate?: boolean;
  show: StageShow;
  /** Another path cannot be chosen now. */
  busy: boolean;
  /** Missing where the path is given. */
  onChoose?: (place: TripSlug) => void;
  /** The past night is on the map, and not today's forecast. */
  night?: boolean;
  /** Lies over the map. */
  overMap?: ReactNode;
  panel: RefObject<HTMLDivElement | null>;
  /** The name of the part beside the map, for a screen reader. */
  panelLabel: string;
  children: ReactNode;
}>;

/**
 * The first screen: a title, the paths, the map and one part beside it. The map
 * stays where it is whatever happens, and only that part changes.
 */
export const TripStage: FC<TripStageProps> = ({
  map,
  trip,
  title,
  lead,
  promise,
  weather,
  weatherLate,
  show,
  busy,
  onChoose,
  night = false,
  overMap,
  panel,
  panelLabel,
  children,
}) => (
  <div
    data-testid="stage"
    className={cn(
      'relative -mx-4.5 -mt-7 flex flex-col gap-3 px-4.5 pt-4 [--stage:clamp(35rem,100svh-4.875rem-var(--notice-room),54rem)] md:-mx-10 md:px-10 @3xl/page:-mt-10 @6xl/page:grid @6xl/page:min-h-(--stage) @6xl/page:grid-cols-[27rem_1fr] @6xl/page:grid-rows-[auto_1fr] @6xl/page:gap-x-10 @6xl/page:gap-y-5 @6xl/page:pt-10',
      night &&
        'night overflow-clip bg-background pb-5 text-foreground @6xl/page:rounded-b-2xl',
    )}
  >
    <div className="relative z-1 flex flex-col gap-3 @6xl/page:gap-4">
      <Heading
        level={1}
        size="stage"
        // Room for the longest text of each, so that the map stays where it is.
        className="min-h-[2lh] @3xl/page:min-h-0 @6xl/page:w-max @6xl/page:max-w-[35rem]"
      >
        {title}
      </Heading>
      <div
        className={cn(
          'text-sm @3xl/page:text-base @6xl/page:min-h-0',
          // A night has no promise, and its map gets that line.
          night
            ? 'min-h-[3lh] @lg/page:min-h-[2lh]'
            : 'min-h-[4lh] @lg/page:min-h-[3lh]',
        )}
      >
        <Text variant="muted" className="max-w-none">
          {lead}
        </Text>
        {promise ? (
          <Text className="flex items-center gap-1.5 font-semibold">
            <ShieldCheckIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-primary"
            />
            {promise}
          </Text>
        ) : null}
      </div>
      {onChoose ? (
        // Beside the map, a night at work needs this room for its score.
        <div className={cn(night && busy && '@6xl/page:hidden')}>
          <PathChoice place={trip.slug} disabled={busy} onChoose={onChoose} />
        </div>
      ) : null}
    </div>

    <div
      ref={map}
      className={cn(
        'relative -mx-4.5 -mt-3 md:-mx-10 @6xl/page:absolute @6xl/page:inset-x-0 @6xl/page:top-0 @6xl/page:mx-0 @6xl/page:mt-0 @6xl/page:h-(--stage)',
        night
          ? 'h-[clamp(14rem,100svh-35.5rem,34rem)] @3xl/page:h-[clamp(15rem,100svh-32rem,40rem)]'
          : // In a low window too, so that the button below stays on the screen.
            'h-[clamp(12.75rem,100svh-37rem,34rem)] @3xl/page:h-[clamp(13.5rem,100svh-33.5rem,40rem)]',
      )}
    >
      <TripMap
        key={trip.slug}
        trip={trip}
        weather={weather}
        weatherLate={weatherLate}
        scene={show.scene}
        className="top-1/2 left-1/2 w-[min(112%,25rem)] @3xl/page:w-[min(100%,48rem)] @6xl/page:top-[45%] @6xl/page:left-[calc(50%+14rem)] @6xl/page:w-[min(100cqw-30rem,var(--stage)*4/3)]"
        note={show.note}
        noteAt={show.noteAt}
        usedAt={show.usedAt}
        failure={show.failure}
        outAt={show.outAt}
      />
      {/* Keeps the words beside the map off its contour lines. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[42rem] bg-linear-to-r from-background from-50% to-transparent @6xl/page:block" />
      {overMap}
    </div>

    {night ? (
      // Keeps the words of the player off the snow.
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-var(--stage))] hidden h-52 bg-linear-to-t from-background from-40% to-transparent @6xl/page:block" />
    ) : null}
    {/* At the lower edge of the map, also when the part beside it is longer. */}
    <div className="relative z-1 @6xl/page:absolute @6xl/page:right-10 @6xl/page:bottom-[calc(100%-var(--stage)+1.5rem)] @6xl/page:left-[32rem]">
      <PathPlayer
        trip={trip}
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
      aria-label={panelLabel}
      className="relative z-1 grid items-start gap-x-10 gap-y-3 @3xl/page:grid-cols-2 @6xl/page:col-start-1 @6xl/page:row-start-2 @6xl/page:grid-cols-1 @6xl/page:content-start"
    >
      {children}
    </div>
  </div>
);
