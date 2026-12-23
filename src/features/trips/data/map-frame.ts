/**
 * How the maps are drawn. `scripts/make-trips.ts` writes the files in
 * `public/trips` by these numbers, and the page reads them by the same.
 */

/** The drawing in its own units. The terrain goes on past its edges. */
export const FRAME = {width: 720, height: 540};

/** The terrain: a height, a distance to the shore and a cover for each cell. */
export const GRID = {left: -64, top: -112, step: 4, columns: 213, rows: 187};

export const METRES_PER_DEGREE = 111_195;

/** Metres between two contour lines, on paper and on the relief. */
export const contourStep = (lowest: number, highest: number) =>
  highest - lowest > 900 ? 100 : 25;
