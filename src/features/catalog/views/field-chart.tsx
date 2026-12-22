import type {FC} from 'react';

import {PlainLink} from '#/components/router/plain-link';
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

type Mark = Readonly<{
  slug: string;
  x: number;
  y: number;
  /** Which side of the mark its name goes on. */
  side: 'left' | 'right';
}>;

const MARKS: ReadonlyArray<Mark> = [
  {slug: 'summit-anemometer', x: 460, y: 178, side: 'right'},
  {slug: 'ridge-altimeter', x: 424, y: 142, side: 'left'},
  {slug: 'slope-clinometer', x: 508, y: 222, side: 'right'},
  {slug: 'pocket-seismograph', x: 372, y: 212, side: 'left'},
  {slug: 'outcrop-hardness-kit', x: 330, y: 74, side: 'right'},
  {slug: 'night-compass', x: 552, y: 112, side: 'left'},
  {slug: 'trail-barometer', x: 396, y: 268, side: 'left'},
  {slug: 'canopy-hygrometer', x: 608, y: 318, side: 'left'},
  {slug: 'dusk-lux-meter', x: 604, y: 374, side: 'left'},
  {slug: 'pace-rangefinder', x: 484, y: 428, side: 'right'},
  {slug: 'soil-moisture-probe', x: 432, y: 474, side: 'right'},
  {slug: 'stream-thermometer', x: 458, y: 368, side: 'left'},
  {slug: 'clarity-tube', x: 346, y: 424, side: 'left'},
  {slug: 'tide-gauge-mini', x: 206, y: 288, side: 'left'},
];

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

type FieldChartProps = Readonly<{
  /** Slugs of the instruments the current filters let through. */
  matching: ReadonlySet<string>;
}>;

/** A stretch of coast with each instrument at a place it is used. */
export const FieldChart: FC<FieldChartProps> = ({matching}) => (
  // Too small to read on a phone, where the catalog below lists the same.
  <nav
    aria-label="Instruments by where they are used"
    className="hidden @2xl/page:block"
  >
    <svg viewBox="0 0 720 540" className="block h-auto w-full overflow-visible">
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
      {MARKS.map(({slug, x, y, side}) => (
        <PlainLink
          key={slug}
          to="/instruments/$slug"
          params={{slug}}
          data-faded={!matching.has(slug) || undefined}
          className="group transition-opacity data-faded:opacity-30 data-faded:hover:opacity-100 data-faded:focus-visible:opacity-100"
        >
          <circle
            cx={x}
            cy={y}
            r="14"
            strokeWidth="2.5"
            className="fill-transparent group-focus-visible:stroke-primary"
          />
          <circle
            cx={x}
            cy={y}
            r="5.5"
            strokeWidth="2"
            className="fill-background stroke-primary group-hover:fill-primary"
          />
          <circle cx={x} cy={y} r="1.8" className="fill-primary" />
          <text
            x={side === 'right' ? x + 11 : x - 11}
            y={y + 4.5}
            textAnchor={side === 'right' ? 'start' : 'end'}
            strokeWidth="3.5"
            strokeLinejoin="round"
            className="fill-foreground stroke-land text-sm font-semibold [paint-order:stroke] group-hover:fill-primary group-focus-visible:fill-primary"
          >
            {instrumentBySlug(slug)?.name}
          </text>
        </PlainLink>
      ))}
    </svg>
  </nav>
);
