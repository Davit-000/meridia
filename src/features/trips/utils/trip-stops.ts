import type {PathPoint} from '#/features/trips/data/trip-paths';

/** A place on the path where something can be measured. */
export type TripStop = Readonly<{
  kind: 'start' | 'steepest' | 'highest' | 'end';
  name: string;
  x: number;
  y: number;
  /** Metres walked, and metres above the sea. */
  metres: number;
  height: number;
  /** How steep the path is here, in degrees. */
  slope: number;
  /** At a lake or the sea. */
  atWater?: boolean;
  /** At the sea, where there is a tide. */
  onShore?: boolean;
}>;

export type StopNames = Readonly<{
  start: string;
  highest: string;
  /** Missing where the path ends at its highest point. */
  end?: string;
  /** The surveyed height, where the terrain rounds the top off. */
  highestMetres?: number;
}>;

/** Shorter pieces say more about the data than about the path. */
const SHORTEST_CLIMB = 90;

const degrees = (rise: number, run: number) =>
  Math.round((Math.atan2(Math.abs(rise), run) * 180) / Math.PI);

/** The point after so many metres, between the two points around it. */
export const pointAt = (
  path: ReadonlyArray<PathPoint>,
  metres: number,
): PathPoint => {
  const after = path.findIndex(([, , walked]) => walked >= metres);
  if (after <= 0) return path[after === 0 ? 0 : path.length - 1]!;
  const [a, b] = [path[after - 1]!, path[after]!];
  const t = (metres - a[2]) / (b[2] - a[2] || 1);
  const between = (axis: 0 | 1 | 2 | 3) => a[axis] + (b[axis] - a[axis]) * t;
  return [between(0), between(1), metres, Math.round(between(3))];
};

const steepestPart = (path: ReadonlyArray<PathPoint>) => {
  let best = {slope: -1, middle: 0};
  for (const [index, from] of path.entries()) {
    const to = path
      .slice(index + 1)
      .find((point) => point[2] - from[2] >= SHORTEST_CLIMB);
    if (!to) break;
    const slope = degrees(to[3] - from[3], to[2] - from[2]);
    if (slope > best.slope) best = {slope, middle: (from[2] + to[2]) / 2};
  }
  return best;
};

/** The stops of a path, in the order of the walk. The path alone decides them. */
export const stopsAlong = (
  path: ReadonlyArray<PathPoint>,
  names: StopNames,
): ReadonlyArray<TripStop> => {
  const steepest = steepestPart(path);
  const top = path.reduce((a, b) => (b[3] > a[3] ? b : a));
  const last = path.at(-1)!;
  const stop = (
    kind: TripStop['kind'],
    name: string,
    [x, y, metres, height]: PathPoint,
    slope = 0,
  ): TripStop => ({kind, name, x, y, metres, height, slope});

  return [
    stop('start', names.start, path[0]!),
    stop(
      'steepest',
      'The steepest part',
      pointAt(path, steepest.middle),
      steepest.slope,
    ),
    {
      ...stop('highest', names.highest, top),
      height: names.highestMetres ?? top[3],
    },
    ...(names.end ? [stop('end', names.end, last)] : []),
  ].toSorted((a, b) => a.metres - b.metres);
};
