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
  const ticks = Array.from(
    {length: Math.round((max - min) / step) + 1},
    (_, index) => ({
      value: min + index * step,
      labelled: index % TICKS_PER_STEP === 0,
    }),
  );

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
        {ticks.map(({value, labelled}) => (
          <g key={value}>
            <line
              x1={x(value)}
              x2={x(value)}
              y1="1"
              y2={labelled ? 16 : 11}
              strokeWidth={labelled ? 1.4 : 0.8}
              className={
                labelled ? 'stroke-foreground' : 'stroke-muted-foreground'
              }
            />
            {labelled ? (
              <text x={x(value)} y="30" textAnchor="middle">
                {Math.round(value)}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
    </figure>
  );
};
