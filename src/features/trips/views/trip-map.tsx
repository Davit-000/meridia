import type {FC, ReactNode} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';
import type {TripConditions} from '#/features/trips/schemas/conditions-schema';
import type {MapScene} from '#/features/trips/drawings/map-scene';

import {useRef} from 'react';

import {FRAME, GRID} from '#/features/trips/data/map-frame';
import {useRelief} from '#/features/trips/hooks/use-relief';
import {pointAt} from '#/features/trips/utils/trip-stops';

type TripMapProps = Readonly<{
  trip: RealTrip;
  conditions?: TripConditions;
  scene: MapScene;
  /** What the light is at, beside it. */
  note?: ReactNode;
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
  note,
  usedAt,
}) => {
  const place = useRef<HTMLDivElement>(null);
  useRelief(place, trip, scene);
  const [lightX, lightY] = pointAt(trip.path, scene.light);
  const line = `M${trip.path.map(([x, y]) => `${x} ${y}`).join('L')}`;

  return (
    // Its drawing reaches past its place, so only the place itself takes clicks.
    <div
      ref={place}
      aria-hidden="true"
      data-testid="trip-map"
      className="group/map relative overflow-hidden select-none @2xl/page:overflow-visible"
    >
      <canvas className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-500 group-data-relief/map:opacity-100 @2xl/page:-top-[8%] @2xl/page:-left-[4%] @2xl/page:h-[114%] @2xl/page:w-[109%]" />
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        className="pointer-events-none relative -ml-[6%] block h-auto w-[112%] max-w-none overflow-hidden group-data-relief/map:overflow-visible @2xl/page:ml-0 @2xl/page:w-full"
      >
        <g className="transition-opacity duration-500 group-data-relief/map:opacity-0">
          <image
            href={`/trips/${trip.slug}.svg`}
            x={GRID.left}
            y={GRID.top}
            width={GRID.columns * GRID.step}
            height={GRID.rows * GRID.step}
          />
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
            className="fill-none stroke-primary"
          />
        </g>
        {trip.stops.map((stop, index) => {
          const weather = conditions?.stops[index];
          // The name goes to the side where the map has more room.
          const left = stop.x > 400;
          const used = usedAt?.get(index) ?? [];
          return (
            <g
              key={stop.kind}
              data-stop={index}
              transform={`translate(${stop.x} ${stop.y})`}
              textAnchor={left ? 'end' : 'start'}
              strokeWidth="4"
              strokeLinejoin="round"
              className="fill-foreground stroke-background text-[1.0625rem] [paint-order:stroke] @2xl/page:text-sm"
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
                <text x={left ? -16 : 16} y="15" className="tabular-nums">
                  {stop.height} m{weather ? `, ${weather.coldestC} °C` : null}
                </text>
                {used.map((name, row) => (
                  <text
                    key={name}
                    x={left ? -16 : 16}
                    y={33 + row * 17}
                    className="animate-in fill-primary font-semibold duration-500 fade-in"
                  >
                    {name}
                  </text>
                ))}
              </g>
            </g>
          );
        })}
        <g data-part="light" transform={`translate(${lightX} ${lightY})`}>
          <path data-part="beam" strokeWidth="1.5" className="stroke-primary" />
          <circle r="16" className="fill-primary opacity-20" />
          <circle r="10" className="fill-primary opacity-30" />
          <circle
            r="6"
            strokeWidth="2.5"
            className="fill-background stroke-primary"
          />
        </g>
      </svg>
      {note ? (
        <div
          data-part="note"
          className="pointer-events-none absolute top-0 left-0 hidden w-max max-w-72 group-data-relief/map:block"
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
