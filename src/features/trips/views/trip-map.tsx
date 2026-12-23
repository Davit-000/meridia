import type {FC, ReactNode} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {MapScene} from '#/features/trips/drawings/map-scene';

import {useId, useRef} from 'react';

import {FRAME, GRID} from '#/features/trips/data/map-frame';
import {useRelief} from '#/features/trips/hooks/use-relief';
import {cn} from '#/utils/cn';

const PAPER = {
  x: GRID.left,
  y: GRID.top,
  width: GRID.columns * GRID.step,
  height: GRID.rows * GRID.step,
};

type TripMapProps = Readonly<{
  trip: RealTrip;
  conditions?: TripConditions;
  scene: MapScene;
  /** Where the drawing lies in its place. The ground goes on around it. */
  className: string;
  /** What the light is at, beside it. */
  note?: ReactNode;
  /** The stop that the note is about, so its name is not written twice. */
  noteAt?: number;
  /** Names to write at a stop, by its number: what is used there. */
  usedAt?: ReadonlyMap<number, ReadonlyArray<string>>;
}>;

/**
 * The real ground of a trip with its path. It is sent as a printed map, and
 * rises to a relief in a browser that can draw one. The table of the stops says
 * the same in words, so this is a picture to screen readers.
 */
export const TripMap: FC<TripMapProps> = ({
  trip,
  conditions,
  scene,
  className,
  note,
  noteAt,
  usedAt,
}) => {
  const place = useRef<HTMLDivElement>(null);
  useRelief(place, trip, scene);
  const fadeId = useId();
  const length = trip.path.at(-1)![2];
  const heights = trip.path.map(([, y]) => y);
  /** Lifts the drawing until the middle of the path is in the middle. */
  const above =
    (Math.min(...heights) + Math.max(...heights)) / 2 / FRAME.height;
  const line = `M${trip.path.map(([x, y]) => `${x} ${y}`).join('L')}`;
  const lit = scene.byAi ? 'stroke-primary' : 'stroke-foreground';

  return (
    <div
      ref={place}
      aria-hidden="true"
      data-testid="trip-map"
      className="group/map absolute inset-0 overflow-hidden mask-t-from-95% mask-b-from-92% select-none @6xl/page:mask-none"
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
          {/* The paper ends softly, as the relief does. */}
          <radialGradient id={`${fadeId}-edge`} r="0.5">
            <stop offset="0.72" stopColor="white" />
            <stop offset="1" stopColor="black" />
          </radialGradient>
          <mask id={fadeId} maskUnits="userSpaceOnUse" {...PAPER}>
            <rect {...PAPER} fill={`url(#${fadeId}-edge)`} />
          </mask>
          <g mask={`url(#${fadeId})`}>
            <rect {...PAPER} className="fill-land" />
            <image href={`/trips/${trip.slug}.svg`} {...PAPER} />
          </g>
          <path
            d={line}
            strokeWidth="7"
            strokeLinejoin="round"
            className="fill-none stroke-background"
          />
          <path
            d={line}
            strokeWidth="3.5"
            strokeLinejoin="round"
            className={cn('fill-none', lit)}
          />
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
              {/* The stage moves it to the side that has room. */}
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
                </text>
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
          <circle r="16" className="fill-current opacity-20" />
          <circle r="10" className="fill-current opacity-30" />
          <circle
            r="6"
            strokeWidth="2.5"
            className={cn(
              'stroke-current',
              scene.byAi ? 'fill-background' : 'fill-lamp',
            )}
          />
        </g>
      </svg>
      {note ? (
        <div
          data-part="note"
          className="pointer-events-none absolute top-0 left-0 hidden w-max max-w-80 group-data-relief/map:block"
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
