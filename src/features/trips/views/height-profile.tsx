import type {FC} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';

import {Text} from '#/components/common/text';
import {Slider} from '#/components/ui/slider';
import {pointAt} from '#/features/trips/utils/trip-stops';

const WIDTH = 720;
const HEIGHT = 74;

const kilometres = (metres: number) => `${(metres / 1000).toFixed(1)} km`;

type HeightProfileProps = Readonly<{
  trip: RealTrip;
  /** Metres walked by the light. */
  light: number;
  /** Missing while the light goes by itself. */
  onWalk?: (metres: number) => void;
}>;

/** The climb of a path from its start to its end. Its slider walks the light. */
export const HeightProfile: FC<HeightProfileProps> = ({
  trip: {path, stops},
  light,
  onWalk,
}) => {
  const length = path.at(-1)![2];
  const heights = path.map(([, , , height]) => height);
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  const x = (metres: number) => (metres / length) * WIDTH;
  const y = (height: number) =>
    HEIGHT - 6 - ((height - low) / (high - low || 1)) * (HEIGHT - 10);
  const line = path
    .map(
      ([, , metres, height]) =>
        `${x(metres).toFixed(1)} ${y(height).toFixed(1)}`,
    )
    .join('L');
  const here = Math.round(pointAt(path, light)[3]);
  const words = `${kilometres(light)}, about ${here} m above the sea`;

  return (
    <div className="flex flex-col gap-1">
      <div aria-hidden="true" className="relative h-6 text-xs font-bold">
        {stops.map(({kind, metres}, index) => (
          <span
            key={kind}
            style={{left: `${(metres / length) * 100}%`}}
            className="absolute bottom-0 grid size-5 -translate-x-1/2 place-items-center rounded-full border border-foreground bg-background"
          >
            {index + 1}
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="block h-auto w-full overflow-visible"
      >
        <path
          d={`M0 ${HEIGHT}L${line}L${WIDTH} ${HEIGHT}Z`}
          className="fill-muted"
        />
        <path
          d={`M${line}`}
          strokeWidth="2"
          className="fill-none stroke-foreground"
        />
        <path
          d={`M${x(light).toFixed(1)} ${HEIGHT}V${y(here).toFixed(1)}`}
          strokeWidth="2.5"
          className="stroke-primary transition-[d] duration-700"
        />
      </svg>
      <Slider
        aria-label="Walk the path"
        aria-valuetext={words}
        min={0}
        max={length}
        step={10}
        value={[light]}
        disabled={!onWalk}
        onValueChange={([metres = 0]) => onWalk?.(metres)}
        className="py-2"
      />
      <Text variant="small" className="tabular-nums">
        {words}. {onWalk ? 'Drag to walk the path.' : null}
      </Text>
    </div>
  );
};
