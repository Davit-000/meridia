import type {FC} from 'react';
import type {RealTrip} from '#/features/trips/data/trips';

import {PauseIcon, PlayIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {Slider} from '#/components/ui/slider';
import {pointAt} from '#/features/trips/utils/trip-stops';
import {formatKilometres} from '#/utils/format';

const WIDTH = 720;
const HEIGHT = 60;

type PathPlayerProps = Readonly<{
  trip: RealTrip;
  /** Metres walked by the light. */
  light: number;
  /** Milliseconds that the light takes to get there. */
  paceMs: number;
  playing: boolean;
  /** The light stands for the AI. */
  byAi: boolean;
  /** Missing while the light belongs to the AI. */
  walk?: Readonly<{
    onToggle: () => void;
    onLeaveAt?: (metres: number) => void;
  }>;
}>;

/** The climb of a path. Its button walks the light, and its slider moves it. */
export const PathPlayer: FC<PathPlayerProps> = ({
  trip: {path, stops, region},
  light,
  paceMs,
  playing,
  byAi,
  walk,
}) => {
  const length = path.at(-1)![2];
  const heights = path.map(([, , , height]) => height);
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  const x = (metres: number) => (metres / length) * WIDTH;
  const y = (height: number) =>
    HEIGHT - 4 - ((height - low) / (high - low || 1)) * (HEIGHT - 8);
  const line = path
    .map(
      ([, , metres, height]) =>
        `${x(metres).toFixed(1)} ${y(height).toFixed(1)}`,
    )
    .join('L');
  const here = Math.round(pointAt(path, light)[3]);
  const next = stops.find(({metres}) => metres === light);
  const words = `${formatKilometres(light)}, about ${here} m above the sea`;

  return (
    <div className="flex items-end gap-3">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={playing ? 'Stop the walk' : 'Walk the path by itself'}
        disabled={!walk}
        onClick={walk?.onToggle}
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </Button>
      <div className="min-w-0 grow">
        <div aria-hidden="true" className="relative h-5 text-xs font-bold">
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
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-7 w-full @6xl/page:h-10"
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
        <Slider
          aria-label="Walk the path"
          aria-valuetext={words}
          min={0}
          max={length}
          step={10}
          value={[light]}
          disabled={!walk?.onLeaveAt}
          onValueChange={([metres = 0]) => walk?.onLeaveAt?.(metres)}
          paceMs={paceMs}
          tone={byAi ? 'primary' : 'foreground'}
          className="-mt-1"
        />
        <Text
          variant="small"
          className="hidden truncate pt-1 tabular-nums @3xl/page:block"
        >
          {region}.{' '}
          {paceMs > 0 && next
            ? `On the way to ${next.name.replace(/^The /, 'the ')}`
            : words}
          .
        </Text>
      </div>
    </div>
  );
};
