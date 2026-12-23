import {COAST, RIVER} from '#/features/catalog/data/coast';

type Point = readonly [number, number];

/** The points along a path of absolute curves. */
const pointsOf = (path: string, perCurve = 10): ReadonlyArray<Point> => {
  const numbers = (path.match(/-?[\d.]+/g) ?? []).map(Number);
  const pairs = Array.from({length: numbers.length / 2}, (_, index): Point => [
    numbers[index * 2]!,
    numbers[index * 2 + 1]!,
  ]);
  const points = [pairs[0]!];
  for (let start = 0; start + 3 < pairs.length; start += 3) {
    const [a, b, c, d] = pairs.slice(start, start + 4) as [
      Point,
      Point,
      Point,
      Point,
    ];
    for (let step = 1; step <= perCurve; step += 1) {
      const t = step / perCurve;
      const u = 1 - t;
      const along = (axis: 0 | 1) =>
        u ** 3 * a[axis] +
        3 * u * u * t * b[axis] +
        3 * u * t * t * c[axis] +
        t ** 3 * d[axis];
      points.push([along(0), along(1)]);
    }
  }
  return points;
};

const COASTLINE = pointsOf(COAST);
const RIVERBED = pointsOf(RIVER);

const distanceTo = (line: ReadonlyArray<Point>, x: number, y: number) => {
  let nearest = Infinity;
  for (let index = 1; index < line.length; index += 1) {
    const [ax, ay] = line[index - 1]!;
    const [bx, by] = line[index]!;
    const [dx, dy] = [bx - ax, by - ay];
    const along = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1);
    const t = Math.min(1, Math.max(0, along));
    const [ex, ey] = [x - ax - t * dx, y - ay - t * dy];
    nearest = Math.min(nearest, ex * ex + ey * ey);
  }
  return Math.sqrt(nearest);
};

const isLand = (x: number, y: number) => {
  let inside = false;
  for (let index = 1; index < COASTLINE.length; index += 1) {
    const [ax, ay] = COASTLINE[index - 1]!;
    const [bx, by] = COASTLINE[index]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  }
  return inside;
};

/** How far the coast is: above 0 on land, below 0 at sea. */
export const coastDistance = (x: number, y: number) =>
  distanceTo(COASTLINE, x, y) * (isLand(x, y) ? 1 : -1);

/** Mountains and hills: x, y, height and how wide they spread. */
const PEAKS: ReadonlyArray<readonly [number, number, number, number]> = [
  [462, 172, 58, 44],
  [420, 140, 30, 32],
  [512, 212, 26, 36],
  [366, 206, 26, 34],
  [548, 116, 22, 32],
  [326, 84, 17, 34],
  [400, 262, 14, 40],
  [590, 220, 10, 36],
];

/** The same number between 0 and 1 for the same place, and no pattern in it. */
const chanceAt = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const softNoise = (x: number, y: number) => {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [ease(x - left), ease(y - top)];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(
    mix(chanceAt(left, top), chanceAt(left + 1, top), u),
    mix(chanceAt(left, top + 1), chanceAt(left + 1, top + 1), u),
    v,
  );
};

/** Hills and dents of the land, between -1 and 1. */
const roughness = (x: number, y: number) =>
  1.3 * softNoise(x / 46, y / 46) +
  0.5 * softNoise(x / 21, y / 21) +
  0.2 * softNoise(x / 11, y / 11) -
  1;

const landHeight = (x: number, y: number, inland: number) => {
  const mountains = PEAKS.reduce((sum, [px, py, height, spread]) => {
    const away = ((x - px) ** 2 + (y - py) ** 2) / (spread * spread);
    // Steeper at the top than a round hill.
    return sum + height * Math.exp(-(away ** 0.8));
  }, 0);
  const shore = 1 - Math.exp(-inland / 14);
  const bumps = roughness(x, y) * (3.4 + mountains * 0.16);
  const valley = Math.min(1, 0.25 + distanceTo(RIVERBED, x, y) / 34);
  return Math.max(0.4, shore * (6 + (mountains + bumps) * valley));
};

export const heightAt = (x: number, y: number) => {
  const inland = coastDistance(x, y);
  return inland <= 0 ? 0 : landHeight(x, y, inland);
};

/** Values of one corner of the mesh, in this order. */
export const CORNER = [
  'x',
  'y',
  'z',
  'coast',
  'river',
  'slopeX',
  'slopeY',
  'tree',
];

const EDGES = {left: -60, top: -110, right: 780, bottom: 630};
const STEP = 5;

type Mesh = Readonly<{corners: Float32Array; triangles: Uint32Array}>;

/** The south-east is woodland. The forest instruments stand in it. */
const treePlaces = () =>
  Array.from({length: 520}, (_, index) => ({
    x: 440 + chanceAt(index, 1) * 200,
    y: 255 + chanceAt(index, 2) * 230,
    size: 5 + chanceAt(index, 3) * 5,
  })).filter(({x, y}) => {
    const thick =
      Math.hypot((x - 590) / 1.1, y - 340) < 45 + 50 * chanceAt(x, y);
    return thick && coastDistance(x, y) > 8 && distanceTo(RIVERBED, x, y) > 12;
  });

let built: Mesh | undefined;

/** The island and the sea around it as triangles, made once per page. */
export const reliefMesh = (): Mesh => {
  if (built) return built;
  const across = (EDGES.right - EDGES.left) / STEP + 1;
  const down = (EDGES.bottom - EDGES.top) / STEP + 1;
  const places = Array.from({length: across * down}, (_, index) => {
    const x = EDGES.left + (index % across) * STEP;
    const y = EDGES.top + Math.floor(index / across) * STEP;
    const coast = coastDistance(x, y);
    return {x, y, coast, z: coast <= 0 ? 0 : landHeight(x, y, coast)};
  });
  const heightOf = (column: number, row: number) =>
    places[
      Math.min(down - 1, Math.max(0, row)) * across +
        Math.min(across - 1, Math.max(0, column))
    ]!.z;

  const corners = places.flatMap(({x, y, z, coast}, index) => {
    const [column, row] = [index % across, Math.floor(index / across)];
    const river = coast > -8 ? distanceTo(RIVERBED, x, y) : 99;
    return [
      x,
      y,
      z,
      coast,
      river,
      (heightOf(column + 1, row) - heightOf(column - 1, row)) / (2 * STEP),
      (heightOf(column, row + 1) - heightOf(column, row - 1)) / (2 * STEP),
      0,
    ];
  });
  const triangles: Array<number> = [];
  for (let row = 0; row < down - 1; row += 1) {
    for (let column = 0; column < across - 1; column += 1) {
      const a = row * across + column;
      const c = a + across;
      triangles.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }

  const SIDES = 5;
  for (const {x, y, size} of treePlaces()) {
    const ground = heightAt(x, y);
    const first = corners.length / CORNER.length;
    for (let side = 0; side < SIDES; side += 1) {
      const angle = (side / SIDES) * Math.PI * 2;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const wide = size * 0.42;
      // The slope points outwards, so the sun lights one side of the tree.
      corners.push(x + dx * wide, y + dy * wide, ground, 50, 99, -dx, -dy, 1);
      triangles.push(first + side, first + ((side + 1) % SIDES), first + SIDES);
    }
    corners.push(x, y, ground + size * 1.7, 50, 99, 0, 0, 1);
  }

  built = {
    corners: new Float32Array(corners),
    triangles: new Uint32Array(triangles),
  };
  return built;
};
