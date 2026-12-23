import type {FC} from 'react';
import type {Measure} from '#/features/catalog/data/instruments';

const INSET = 14;
const TICKS_PER_STEP = 5;

type MeasureScaleProps = Readonly<{measure: Measure; width?: number}>;

/** The measuring range, drawn the way it is printed on the instrument. */
export const MeasureScale: FC<MeasureScaleProps> = ({measure, width = 280}) => {
  const {quantity, unit, min, max, majorStep} = measure;
  const x = (value: number) =>
    INSET + ((value - min) / (max - min)) * (width - 2 * INSET);
  const step = majorStep / TICKS_PER_STEP;
  const values = Array.from(
    {length: Math.round((max - min) / step) + 1},
    (_, index) => min + index * step,
  );
  const isLabelled = (_: number, index: number) => index % TICKS_PER_STEP === 0;
  const labelled = values.filter(isLabelled);
  const between = values.filter((value, index) => !isLabelled(value, index));
  // One path for all ticks of a kind. A line for each cost the server a lot.
  const ticks = (at: ReadonlyArray<number>, end: number) =>
    at.map((value) => `M${+x(value).toFixed(2)} 1V${end}`).join('');

  return (
    <figure>
      <figcaption className="text-sm text-muted-foreground">
        {quantity}, {unit}
      </figcaption>
      <svg
        viewBox={`0 0 ${width} 34`}
        role="img"
        aria-label={`Reads from ${min} to ${max} ${unit}`}
        className="block h-auto w-full fill-foreground text-[11px] tabular-nums"
      >
        <rect
          x={x(min)}
          y="1"
          width={x(max) - x(min)}
          height="7"
          className="fill-secondary"
        />
        <path
          d={ticks(between, 11)}
          strokeWidth="0.8"
          className="stroke-muted-foreground"
        />
        <path
          d={ticks(labelled, 16)}
          strokeWidth="1.4"
          className="stroke-foreground"
        />
        {labelled.map((value) => (
          <text key={value} x={x(value)} y="30" textAnchor="middle">
            {Math.round(value)}
          </text>
        ))}
      </svg>
    </figure>
  );
};
