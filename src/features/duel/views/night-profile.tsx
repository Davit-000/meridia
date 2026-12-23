import type {FC} from 'react';
import type {NightBeat} from '#/features/duel/utils/night-beats';
import type {TripSlug} from '#/features/trips/data/trips';

import {Text} from '#/components/common/text';
import {arrivalsC} from '#/features/duel/utils/duel-rules';
import {TRIPS} from '#/features/trips/data/trips';
import {cn} from '#/utils/cn';

const WIDTH = 720;
const HEIGHT = 90;

type NightProfileProps = Readonly<{
  place: TripSlug;
  past: ReadonlyArray<NightBeat>;
}>;

/** The climb of a path, how cold each stop was, and where something stopped. */
export const NightProfile: FC<NightProfileProps> = ({place, past}) => {
  const {path, stops} = TRIPS[place];
  const degrees = arrivalsC(place);
  const length = path.at(-1)![2];
  const heights = path.map(([, , , height]) => height);
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  const x = (metres: number) => metres / length;
  /** From 0 at the top to 1. */
  const y = (height: number) =>
    0.9 - ((height - low) / (high - low || 1)) * 0.75;
  const isOut = (stop: number) =>
    past.some((beat) => beat.failed && beat.stop === stop);
  const line = path
    .map(
      ([, , metres, height]) =>
        `${(x(metres) * WIDTH).toFixed(1)} ${(y(height) * HEIGHT).toFixed(1)}`,
    )
    .join('L');

  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden="true" className="relative h-16">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          <path
            d={`M0 ${HEIGHT}L${line}L${WIDTH} ${HEIGHT}Z`}
            className="fill-secondary"
          />
          <path
            d={`M${line}`}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            className="fill-none stroke-foreground"
          />
        </svg>
        {stops.map(({kind, metres, height}, index) => (
          <span
            key={kind}
            style={{left: `${x(metres) * 100}%`, top: `${y(height) * 100}%`}}
            className={cn(
              'absolute size-3 -translate-1/2 rounded-full border-2 border-background',
              isOut(index) ? 'bg-destructive' : 'bg-foreground',
            )}
          />
        ))}
      </div>
      <div
        role="list"
        aria-label="How cold it was at each stop"
        className="flex justify-between gap-2"
      >
        {stops.map(({kind, name}, index) => (
          <Text
            asChild
            key={kind}
            className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap tabular-nums"
          >
            <div role="listitem">
              <span
                className={cn(
                  'grid size-4.5 place-items-center rounded-full',
                  isOut(index)
                    ? 'bg-destructive text-destructive-foreground'
                    : 'bg-foreground text-background',
                )}
              >
                {index + 1}
              </span>
              <span className="sr-only">{name}: </span>
              {degrees[index]} °C
            </div>
          </Text>
        ))}
      </div>
    </div>
  );
};
