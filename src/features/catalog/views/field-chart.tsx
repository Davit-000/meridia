import type {FC} from 'react';
import type {Mark} from '#/features/catalog/data/chart-marks';

import {PlainLink} from '#/components/router/plain-link';
import {MARKS} from '#/features/catalog/data/chart-marks';
import {instrumentBySlug} from '#/features/catalog/data/instruments';

const COAST =
  'M250 40 C330 8 470 14 560 52 C628 82 650 170 640 260 C632 350 646 430 590 486 C530 536 430 520 372 494 C330 474 318 440 332 404 C344 372 318 352 280 350 C232 346 196 318 206 276 C214 240 246 232 236 196 C226 156 172 78 250 40 Z';
const CONTOURS = [
  'M300 84 C372 52 490 58 548 104 C604 150 604 250 580 318 C552 372 470 352 412 318 C352 286 330 262 322 214 C314 164 246 116 300 84 Z',
  'M356 112 C416 88 494 100 530 144 C562 190 552 256 516 278 C470 296 414 268 386 232 C360 196 312 136 356 112 Z',
  'M404 134 C446 118 494 134 508 168 C520 204 498 238 464 236 C430 232 412 206 402 184 C394 164 384 144 404 134 Z',
  'M438 154 C460 146 484 158 486 178 C488 200 468 212 450 204 C434 196 424 162 438 154 Z',
];
const RIVER =
  'M474 262 C452 300 486 330 462 364 C440 396 396 380 374 408 C360 426 350 424 332 420';

/** Depths, as x, y and metres. */
const SOUNDINGS: ReadonlyArray<readonly [number, number, number]> = [
  [60, 90, 42],
  [128, 148, 31],
  [70, 222, 38],
  [150, 214, 18],
  [96, 330, 27],
  [58, 420, 44],
  [168, 388, 14],
  [240, 452, 11],
  [140, 486, 33],
  [222, 398, 6],
  [158, 66, 19],
];

/** The flare that a printed chart puts at a light. Its tip is at 0, 0. */
const FLARE = 'M0 0 C-3 -13 -11 -27 -21 -29 C-31 -30 -30 -19 -22 -13 Z';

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
  left: {dx: -11, dy: 4.5, anchor: 'end'},
  right: {dx: 11, dy: 4.5, anchor: 'start'},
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
  const lit = state && state !== 'faded' && state !== 'passed';

  return (
    <PlainLink
      to="/instruments/$slug"
      params={{slug}}
      aria-label={state ? name + STATE_WORDS[state] : undefined}
      data-state={state}
      className="group transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 data-[state=faded]:opacity-30 data-[state=passed]:opacity-50"
    >
      <circle
        cx={x}
        cy={y}
        r="17"
        strokeWidth="2.5"
        className="fill-transparent group-focus-visible:stroke-primary"
      />
      {lit ? (
        <g
          transform={`translate(${x} ${y}) scale(${side === 'left' ? -1 : 1} 1)`}
        >
          <path
            d={FLARE}
            className="origin-bottom-right animate-in fill-primary duration-500 zoom-in-0 fade-in [transform-box:fill-box]"
          />
        </g>
      ) : null}
      <circle
        cx={x}
        cy={y}
        r={state === 'chosen' ? 8 : 5.5}
        strokeWidth="2"
        className="fill-background stroke-primary transition-[r] duration-300 group-hover:fill-primary group-data-[state=chosen]:fill-primary group-data-[state=looking]:animate-pulse"
      />
      <circle
        cx={x}
        cy={y}
        r={state === 'chosen' ? 3 : 1.8}
        className="fill-primary group-data-[state=chosen]:fill-background"
      />
      <text
        x={x + dx}
        y={y + dy}
        textAnchor={anchor}
        strokeWidth="3.5"
        strokeLinejoin="round"
        className="fill-foreground stroke-land text-[1.0625rem] font-semibold [paint-order:stroke] group-hover:fill-primary group-focus-visible:fill-primary group-data-[state=chosen]:fill-primary @2xl/page:text-sm"
      >
        {name}
      </text>
    </PlainLink>
  );
};

type FieldChartProps = Readonly<{
  /** Slugs that need something other than a plain mark. */
  states?: ReadonlyMap<string, MarkState>;
  /** Marks to join with a line, in this order. */
  route?: ReadonlyArray<Mark>;
}>;

/** A stretch of coast with each instrument at a place it is used. */
export const FieldChart: FC<FieldChartProps> = ({states, route = []}) => (
  // A narrow page loses some of the open sea, so that the names stay readable.
  <nav
    aria-label="Instruments by where they are used"
    className="overflow-hidden @2xl/page:overflow-visible"
  >
    <svg
      viewBox="0 0 720 540"
      className="-ml-[37.5%] block h-auto w-[148%] max-w-none overflow-visible @2xl/page:ml-0 @2xl/page:w-full"
    >
      <g aria-hidden="true" strokeLinejoin="round">
        <path d={COAST} strokeWidth="88" className="fill-muted stroke-muted" />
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
        {SOUNDINGS.map(([x, y, depth]) => (
          <text
            key={`${x},${y}`}
            x={x}
            y={y}
            className="fill-muted-foreground text-xs italic"
          >
            {depth}
          </text>
        ))}
      </g>
      <g aria-hidden="true" strokeLinecap="round">
        {route.slice(1).map((to, index) => {
          const from = route[index]!;
          const line = {x1: from.x, y1: from.y, x2: to.x, y2: to.y};
          return (
            <g key={to.slug}>
              <line
                {...line}
                strokeWidth="7"
                className="animate-in stroke-background duration-300 fade-in"
              />
              <line
                {...line}
                strokeWidth="3"
                pathLength="1"
                className="animate-draw stroke-primary"
              />
            </g>
          );
        })}
      </g>
      {MARKS.map((mark) => (
        <ChartMark key={mark.slug} {...mark} state={states?.get(mark.slug)} />
      ))}
    </svg>
  </nav>
);
