export type Mark = Readonly<{
  slug: string;
  x: number;
  y: number;
  /** Which side of the mark its name goes on. */
  side: 'left' | 'right' | 'below';
}>;

/** Where on the chart each instrument is used, in the units of its drawing. */
export const MARKS: ReadonlyArray<Mark> = [
  {slug: 'summit-anemometer', x: 460, y: 178, side: 'right'},
  {slug: 'ridge-altimeter', x: 424, y: 142, side: 'left'},
  {slug: 'slope-clinometer', x: 508, y: 222, side: 'right'},
  {slug: 'pocket-seismograph', x: 372, y: 212, side: 'left'},
  {slug: 'outcrop-hardness-kit', x: 330, y: 74, side: 'right'},
  {slug: 'night-compass', x: 552, y: 112, side: 'right'},
  {slug: 'trail-barometer', x: 396, y: 268, side: 'left'},
  {slug: 'canopy-hygrometer', x: 608, y: 318, side: 'left'},
  {slug: 'dusk-lux-meter', x: 604, y: 374, side: 'left'},
  {slug: 'pace-rangefinder', x: 484, y: 428, side: 'right'},
  {slug: 'soil-moisture-probe', x: 432, y: 474, side: 'right'},
  {slug: 'stream-thermometer', x: 458, y: 368, side: 'left'},
  {slug: 'clarity-tube', x: 346, y: 424, side: 'left'},
  {slug: 'tide-gauge-mini', x: 206, y: 288, side: 'below'},
];
