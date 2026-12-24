import type {FC, ReactNode} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {MapScene} from '#/features/trips/drawings/map-scene';

import {useRef} from 'react';

import {FRAME} from '#/features/trips/data/map-frame';
import {useRelief} from '#/features/trips/hooks/use-relief';
import {useStopNames} from '#/features/trips/hooks/use-stop-names';
import {PrintedMap} from '#/features/trips/views/printed-map';
import {cn} from '#/utils/cn';

/** The cold at each stop, from today's forecast or from a past night. */
export type MapWeather = Readonly<{
  stops: ReadonlyArray<Readonly<{coldestC: number}>>;
}>;

/** An instrument that gives up at a stop, right now. */
export type MapFailure = Readonly<{
  at: number;
  /** Another one for each failure, so that each is seen. */
  id: string;
  /** Whose light it was with: the first, the second or both. */
  lights: ReadonlyArray<'left' | 'right'>;
}>;

type TripMapProps = Readonly<{
  trip: RealTrip;
  weather?: MapWeather;
  /** The weather is on its way, so the names keep room for it. */
  weatherLate?: boolean;
  scene: MapScene;
  /** Where the drawing lies in its place. The ground goes on around it. */
  className: string;
  /** What the light is at, beside it. */
  note?: ReactNode;
  /** The stop that the note is about, so its name is not written twice. */
  noteAt?: number;
  /** Names to write at a stop, by its number: what is used there. */
  usedAt?: ReadonlyMap<number, ReadonlyArray<string>>;
  failure?: MapFailure;
  /** How many instruments have stopped at each stop until now. */
  outAt?: ReadonlyMap<number, number>;
}>;

/** Two lights hang over the path side by side, clear of the stop below them. */
const PAIR = {left: {x: -9, y: -26}, right: {x: 9, y: -26}};

/** A light on the path. */
const Lamp: FC<{
  side?: keyof typeof PAIR;
  /** It gutters, as something that it lit has stopped. */
  gutters?: boolean;
  className: string;
}> = ({side, gutters = false, className}) => (
  <g
    transform={side && `translate(${PAIR[side].x} ${PAIR[side].y})`}
    className={cn(className, gutters && 'animate-gutter')}
  >
    <circle r="16" className="fill-current opacity-20" />
    <circle r="10" className="fill-current opacity-30" />
    <circle
      r="6"
      strokeWidth="2.5"
      data-keep-clear={side && true}
      className="stroke-current"
    />
  </g>
);

/**
 * The real ground of a trip with its path. It is sent as a printed map, and
 * rises to a relief in a browser that can draw one. The table of the stops says
 * the same in words, so this is a picture to screen readers.
 */
export const TripMap: FC<TripMapProps> = ({
  trip,
  weather: conditions,
  weatherLate = false,
  scene,
  className,
  note,
  noteAt,
  usedAt,
  failure,
  outAt,
}) => {
  const place = useRef<HTMLDivElement>(null);
  useRelief(place, trip, scene);
  useStopNames(place, trip, scene);
  const length = trip.path.at(-1)![2];
  const heights = trip.path.map(([, y]) => y);
  /** Lifts the drawing until the middle of the path is in the middle. */
  const above =
    (Math.min(...heights) + Math.max(...heights)) / 2 / FRAME.height;
  const line = `M${trip.path.map(([x, y]) => `${x} ${y}`).join('L')}`;

  return (
    <div
      ref={place}
      aria-hidden="true"
      data-testid="trip-map"
      // No name goes into its padding: see `arrangeNames`.
      className="group/map absolute inset-0 overflow-hidden px-1 pt-2 pb-2.5 mask-t-from-95% mask-b-from-92% select-none @6xl/page:mask-none @6xl/page:pl-132"
    >
      <canvas className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-500 group-data-relief/map:opacity-100" />
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        style={{translate: `-50% ${(-100 * above).toFixed(1)}%`}}
        className={cn(
          'pointer-events-none absolute h-auto max-w-none overflow-visible',
          className,
        )}
      >
        <g className="transition-opacity duration-500 group-data-relief/map:opacity-0">
          <PrintedMap trip={trip} line={line} byAi={scene.byAi} />
        </g>
        {trip.stops.map((stop, index) => {
          const weather = conditions?.stops[index];
          // The name goes to the side where the map has more room, or where the
          // next stop does not have its own.
          const next = trip.stops[index + 1];
          const crowded =
            next && Math.hypot(next.x - stop.x, next.y - stop.y) < 40;
          const left = stop.x > 400 !== Boolean(crowded);
          const used = usedAt?.get(index) ?? [];
          const out = outAt?.get(index) ?? 0;
          return (
            <g
              key={stop.kind}
              data-stop={index}
              data-noted={index === noteAt || undefined}
              transform={`translate(${stop.x} ${stop.y})`}
              textAnchor={left ? 'end' : 'start'}
              strokeWidth="4"
              strokeLinejoin="round"
              className="fill-foreground stroke-background text-xl [paint-order:stroke] @2xl/page:text-sm"
            >
              <path
                data-part="pole"
                strokeWidth="1.8"
                className="stroke-foreground"
              />
              {failure?.at === index ? (
                <g key={failure.id} className="fill-none stroke-destructive">
                  <path
                    d="M0-10a10 10 0 0 1 0 20a10 10 0 0 1 0-20"
                    className="animate-burst [transform-box:fill-box] origin-center"
                  />
                </g>
              ) : null}
              <circle
                r="10"
                strokeWidth="2"
                className="fill-background stroke-foreground"
              />
              <text
                y="4.5"
                textAnchor="middle"
                strokeWidth="0"
                className="text-xs font-bold"
              >
                {index + 1}
              </text>
              {/* `arrangeNames` moves it to a side that has room. */}
              <g
                data-part="name"
                data-used={used.length > 0 || undefined}
                className="transition-opacity duration-200"
              >
                <text x={left ? -16 : 16} y="-1" className="font-semibold">
                  {stop.name}
                </text>
                <text
                  x={left ? -16 : 16}
                  y="-1"
                  dy="1.1em"
                  className="tabular-nums"
                >
                  {stop.height} m{weather ? `, ${weather.coldestC} °C` : null}
                  {weatherLate ? (
                    <tspan className="invisible">, -10 °C</tspan>
                  ) : null}
                </text>
                {out > 0 ? (
                  <text
                    x={left ? -16 : 16}
                    y="-1"
                    dy="2.2em"
                    className="fill-destructive font-semibold"
                  >
                    {out} out here
                  </text>
                ) : null}
                {used.map((name, row) => (
                  <text
                    key={name}
                    x={left ? -16 : 16}
                    y="-1"
                    dy={`${2.3 + row * 1.15}em`}
                    className="animate-in fill-primary font-semibold duration-500 fade-in"
                  >
                    {name}
                  </text>
                ))}
              </g>
            </g>
          );
        })}
        <g
          data-part="light"
          // Along the path, and not straight to its next place.
          style={{
            offsetPath: `path("${line}")`,
            offsetDistance: `${((scene.light / length) * 100).toFixed(2)}%`,
            transitionDuration: `${scene.paceMs || 700}ms`,
          }}
          className={cn(
            'transition-[offset-distance] ease-in-out [offset-rotate:0deg] group-data-relief/map:[offset-path:none]!',
            scene.byAi ? 'text-primary' : 'text-foreground',
          )}
        >
          <path data-part="beam" strokeWidth="1.5" className="stroke-current" />
          {scene.rival ? (
            <>
              <Lamp
                key={`left ${failure?.id}`}
                side="left"
                gutters={failure?.lights.includes('left')}
                className="fill-lamp text-lamp"
              />
              <Lamp
                key={`right ${failure?.id}`}
                side="right"
                gutters={failure?.lights.includes('right')}
                className="fill-background text-primary"
              />
            </>
          ) : (
            <Lamp className={scene.byAi ? 'fill-background' : 'fill-lamp'} />
          )}
        </g>
      </svg>
      {note ? (
        <div
          data-part="note"
          data-keep-clear={noteAt !== undefined || undefined}
          // The printed map has the notes of a night, which nothing else shows.
          data-on-paper={scene.rival}
          className="pointer-events-none absolute top-0 left-0 hidden w-max max-w-72 group-data-relief/map:block data-on-paper:block @3xl/page:max-w-80"
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
