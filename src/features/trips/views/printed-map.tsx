import type {FC} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';

import {useId} from 'react';

import {GRID} from '#/features/trips/data/map-frame';
import {cn} from '#/utils/cn';

const PAPER = {
  x: GRID.left,
  y: GRID.top,
  width: GRID.columns * GRID.step,
  height: GRID.rows * GRID.step,
};

/** How far out the water is shallow, on both sides of the shore's line. */
const SHALLOWS = 34;

/** The sea south of a shore, down to the edge of the paper. */
const seaBelow = (coast: NonNullable<RealTrip['coast']>) =>
  `M${coast.map(([x, y]) => `${x} ${y}`).join('L')}V${PAPER.y + PAPER.height}H${coast[0]![0]}Z`;

type PrintedMapProps = Readonly<{
  trip: RealTrip;
  /** The path, as it is written for a drawing. */
  line: string;
  /** The path is the AI's, and in its colour. */
  byAi: boolean;
}>;

/** The ground as it is sent, for the time before the relief or without one. */
export const PrintedMap: FC<PrintedMapProps> = ({trip, line, byAi}) => {
  const id = useId();
  const sea = trip.coast && seaBelow(trip.coast);

  return (
    <>
      {/* The paper ends softly, as the relief does. */}
      <radialGradient id={`${id}-edge`} r="0.5">
        <stop offset="0.72" stopColor="white" />
        <stop offset="1" stopColor="black" />
      </radialGradient>
      <mask id={`${id}-paper`} maskUnits="userSpaceOnUse" {...PAPER}>
        <rect {...PAPER} fill={`url(#${id}-edge)`} />
      </mask>
      <g mask={`url(#${id}-paper)`}>
        <rect {...PAPER} className="fill-land" />
        {sea ? (
          <>
            <clipPath id={`${id}-sea`}>
              <path d={sea} />
            </clipPath>
            <path
              data-part="sea"
              d={sea}
              strokeWidth={SHALLOWS}
              strokeLinejoin="round"
              clipPath={`url(#${id}-sea)`}
              className="fill-muted stroke-secondary"
            />
          </>
        ) : null}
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
        className={cn(
          'fill-none',
          byAi ? 'stroke-primary' : 'stroke-foreground',
        )}
      />
    </>
  );
};
