import type {FC, ReactNode} from 'react';
import type {Mark} from '#/features/catalog/data/chart-marks';
import type {ChartScene} from '#/features/catalog/utils/chart-scene';

import {useRef} from 'react';

import {PlainLink} from '#/components/router/plain-link';
import {MARKS} from '#/features/catalog/data/chart-marks';
import {COAST, CONTOURS, RIVER, SOUNDINGS} from '#/features/catalog/data/coast';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {useRelief} from '#/features/catalog/hooks/use-relief';
import {PLAIN_SCENE} from '#/features/catalog/utils/chart-scene';

/** What the page shows of an instrument. Without a state it is a plain mark. */
export type MarkState = 'looking' | 'seen' | 'chosen' | 'passed' | 'faded';

const STATE_WORDS: Record<MarkState, string> = {
  looking: ', being looked at',
  seen: ', looked at',
  chosen: ', in the kit',
  passed: ', looked at and left out',
  faded: '',
};

const LABEL = {
  left: {dx: -12, dy: 4.5, anchor: 'end'},
  right: {dx: 12, dy: 4.5, anchor: 'start'},
  below: {dx: -14, dy: 27, anchor: 'start'},
} as const;

const ChartMark: FC<Mark & Readonly<{state?: MarkState}>> = ({
  slug,
  x,
  y,
  side,
  state,
}) => {
  const name = instrumentBySlug(slug)?.name ?? slug;
  const {dx, dy, anchor} = LABEL[side];

  return (
    <PlainLink
      to="/instruments/$slug"
      params={{slug}}
      aria-label={state ? name + STATE_WORDS[state] : undefined}
      data-state={state}
      className="group transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 data-[state=faded]:opacity-35 data-[state=passed]:opacity-60"
    >
      <g data-mark={slug} transform={`translate(${x} ${y})`}>
        <circle
          r="17"
          strokeWidth="2.5"
          className="fill-transparent group-focus-visible:stroke-primary"
        />
        {state === 'looking' ? (
          <circle
            r="13"
            strokeWidth="2"
            className="origin-center animate-ping fill-none stroke-primary [transform-box:fill-box]"
          />
        ) : null}
        <circle
          r={state === 'chosen' ? 9 : 5.5}
          strokeWidth="2"
          className="fill-background stroke-primary transition-[r] duration-300 group-hover:fill-primary group-data-[state=chosen]:fill-primary group-data-[state=looking]:fill-primary group-data-[state=seen]:fill-primary"
        />
        <circle
          r={state === 'chosen' ? 3.4 : 1.8}
          className="fill-primary group-data-[state=chosen]:fill-background"
        />
        <text
          x={dx}
          y={dy}
          textAnchor={anchor}
          strokeWidth="3.5"
          strokeLinejoin="round"
          className="fill-foreground stroke-background text-[1.0625rem] font-semibold transition-opacity duration-200 [paint-order:stroke] in-data-crowded:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-hover:fill-primary group-focus-visible:fill-primary group-data-[state=chosen]:fill-primary @2xl/page:text-sm"
        >
          {name}
        </text>
      </g>
    </PlainLink>
  );
};

type FieldChartProps = Readonly<{
  /** Slugs that need something other than a plain mark. */
  states?: ReadonlyMap<string, MarkState>;
  /** What the island shows. The printed chart shows the route of it. */
  scene?: ChartScene;
  /** What the guide is doing, beside its light. */
  note?: ReactNode;
}>;

/**
 * A stretch of coast with each instrument at a place it is used. It is sent as
 * a printed chart, and rises to an island in a browser that can draw one.
 */
export const FieldChart: FC<FieldChartProps> = ({
  states,
  scene = PLAIN_SCENE,
  note,
}) => {
  const place = useRef<HTMLElement>(null);
  useRelief(place, scene);
  const {route, guide} = scene;

  return (
    // A narrow page loses some of the open sea, so that the names stay readable.
    <nav
      ref={place}
      aria-label="Instruments by where they are used"
      className="group/chart relative overflow-hidden select-none @2xl/page:overflow-visible"
    >
      <canvas
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-500 group-data-relief/chart:opacity-100 @2xl/page:-top-[14%] @2xl/page:-left-[16%] @2xl/page:h-[124%] @2xl/page:w-[121%]"
      />
      <svg
        viewBox="0 0 720 540"
        className="relative -ml-[37.5%] block h-auto w-[148%] max-w-none overflow-visible @2xl/page:ml-0 @2xl/page:w-full"
      >
        <g
          aria-hidden="true"
          strokeLinejoin="round"
          className="transition-opacity duration-500 group-data-relief/chart:opacity-0"
        >
          <path
            d={COAST}
            strokeWidth="88"
            className="fill-muted stroke-muted"
          />
          <path
            d={COAST}
            strokeWidth="34"
            className="fill-secondary stroke-secondary"
          />
          <path
            d={COAST}
            strokeWidth="1.6"
            className="fill-land stroke-foreground"
          />
          {CONTOURS.map((path) => (
            <path key={path} d={path} className="fill-none stroke-contour" />
          ))}
          <path
            d={RIVER}
            strokeWidth="3"
            strokeLinecap="round"
            className="fill-none stroke-river"
          />
        </g>
        <g aria-hidden="true">
          {SOUNDINGS.map(([x, y, depth]) => (
            <text
              key={`${x},${y}`}
              data-at={`${x} ${y}`}
              transform={`translate(${x} ${y})`}
              className="fill-muted-foreground text-xs italic transition-opacity"
            >
              {depth}
            </text>
          ))}
        </g>
        {route.length > 0 ? (
          <g aria-hidden="true" strokeLinecap="round" className="fill-none">
            <path
              data-part="stems"
              strokeWidth="2.5"
              className="stroke-primary"
            />
            {route.slice(1).map((to, index) => {
              const from = route[index]!;
              const leg = {
                'data-leg': `${from.slug} ${to.slug}`,
                d: `M${from.x} ${from.y}L${to.x} ${to.y}`,
              };
              return (
                <g key={to.slug}>
                  <path
                    {...leg}
                    strokeWidth="8"
                    className="animate-in stroke-background duration-300 fade-in"
                  />
                  <path
                    {...leg}
                    strokeWidth="3.5"
                    pathLength="1"
                    className="animate-draw stroke-primary"
                  />
                </g>
              );
            })}
          </g>
        ) : null}
        {MARKS.map((mark) => (
          <ChartMark key={mark.slug} {...mark} state={states?.get(mark.slug)} />
        ))}
        {guide ? (
          <g
            aria-hidden="true"
            className="pointer-events-none hidden group-data-relief/chart:block"
          >
            <path
              data-part="trail"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="fill-none stroke-primary opacity-35"
            />
            <path
              data-part="beam"
              strokeWidth="1.5"
              strokeDasharray="2 4"
              className="fill-none stroke-primary"
            />
            <g data-part="guide">
              <circle r="17" className="fill-primary opacity-20" />
              <circle r="11" className="fill-primary opacity-30" />
              <circle
                r="6.5"
                strokeWidth="2.5"
                className="fill-background stroke-primary"
              />
            </g>
          </g>
        ) : null}
      </svg>
      {guide && note ? (
        <div
          data-part="note"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 hidden w-max max-w-64 group-data-relief/chart:block"
        >
          {note}
        </div>
      ) : null}
    </nav>
  );
};
