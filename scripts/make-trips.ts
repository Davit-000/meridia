// Makes the terrain and the paths of the trips from open data. Run it by hand
// when a trip changes: `node scripts/make-trips.ts`. It asks public servers that
// are not for apps, so the site itself never does.
import {mkdir, writeFile} from 'node:fs/promises';
import {inflateSync} from 'node:zlib';

import {
  FRAME,
  GRID,
  METRES_PER_DEGREE,
  contourStep,
} from '../src/features/trips/data/map-frame.ts';

const AGENT = {'User-Agent': 'meridian-demo-build-script'};

type LonLat = readonly [number, number];
type Source = Readonly<{
  slug: string;
  /** Start, places on the way, end. A public router finds the real path. */
  through: ReadonlyArray<LonLat>;
  centre: LonLat;
  metresPerUnit: number;
  /** Of the terrain. One more is twice as fine. */
  zoom: number;
}>;

const SOURCES: ReadonlyArray<Source> = [
  {
    slug: 'aragats',
    through: [
      [44.1816, 40.4722],
      [44.1831881, 40.5056166],
    ],
    centre: [44.186, 40.4945],
    metresPerUnit: 11,
    zoom: 13,
  },
  {
    slug: 'seven-sisters',
    through: [
      [0.15, 50.7594],
      [0.2022, 50.7432],
    ],
    centre: [0.1755, 50.7525],
    metresPerUnit: 8,
    zoom: 15,
  },
  {
    slug: 'hornisgrinde',
    through: [
      [8.201, 48.5975],
      [8.2021233, 48.6057023],
      [8.2173377, 48.5956193],
    ],
    centre: [8.2075, 48.5995],
    metresPerUnit: 5.6,
    zoom: 14,
  },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const ask = async (url: string, body?: string): Promise<Response> => {
  for (let pause = 4_000; ; pause *= 2) {
    const response = await fetch(url, {
      headers: AGENT,
      ...(body && {method: 'POST', body: new URLSearchParams({data: body})}),
    });
    if (response.ok) return response;
    if (pause > 40_000) throw new Error(`${response.status} from ${url}`);
    await wait(pause);
  }
};

/** Reads the 8-bit PNG files that the terrain comes in. */
const readPng = (file: Buffer) => {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const channels = file[25] === 6 ? 4 : 3;
  const parts: Array<Buffer> = [];
  for (let at = 8; at < file.length;) {
    const length = file.readUInt32BE(at);
    if (file.toString('ascii', at + 4, at + 8) === 'IDAT') {
      parts.push(file.subarray(at + 8, at + 8 + length));
    }
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const row = width * channels;
  const pixels = Buffer.alloc(row * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x += 1) {
      const left = x >= channels ? pixels[y * row + x - channels]! : 0;
      const up = y > 0 ? pixels[(y - 1) * row + x]! : 0;
      const corner =
        x >= channels && y > 0 ? pixels[(y - 1) * row + x - channels]! : 0;
      const guess = left + up - corner;
      const [a, b, c] = [left, up, corner].map((v) => Math.abs(guess - v));
      const paeth = a! <= b! && a! <= c! ? left : b! <= c! ? up : corner;
      const add = [0, left, up, (left + up) >> 1, paeth][filter!]!;
      pixels[y * row + x] = raw[y * (row + 1) + 1 + x]! + add;
    }
  }
  return {width, channels, pixels};
};

const tiles = new Map<string, Promise<ReturnType<typeof readPng>>>();

const heightOfPixel = async (zoom: number, column: number, row: number) => {
  const name = `${zoom}/${column >> 8}/${row >> 8}`;
  if (!tiles.has(name)) {
    tiles.set(
      name,
      ask(
        `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${name}.png`,
      ).then(async (response) =>
        readPng(Buffer.from(await response.arrayBuffer())),
      ),
    );
  }
  const {width, channels, pixels} = await tiles.get(name)!;
  const at = ((row & 255) * width + (column & 255)) * channels;
  return pixels[at]! * 256 + pixels[at + 1]! + pixels[at + 2]! / 256 - 32_768;
};

/** Metres above the sea, between the four pixels around a place. */
const heightAt = async ([lon, lat]: LonLat, zoom: number) => {
  const size = 256 * 2 ** zoom;
  const angle = (lat * Math.PI) / 180;
  const x = ((lon + 180) / 360) * size - 0.5;
  const y =
    ((1 - Math.log(Math.tan(angle) + 1 / Math.cos(angle)) / Math.PI) / 2) *
      size -
    0.5;
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [a, b, c, d] = await Promise.all([
    heightOfPixel(zoom, left, top),
    heightOfPixel(zoom, left + 1, top),
    heightOfPixel(zoom, left, top + 1),
    heightOfPixel(zoom, left + 1, top + 1),
  ]);
  const [u, v] = [x - left, y - top];
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};

/** Between the world and the drawing. North is up, and a unit is `metresPerUnit`. */
const mapOf = ({centre, metresPerUnit}: Source) => {
  const across =
    (METRES_PER_DEGREE * Math.cos((centre[1] * Math.PI) / 180)) / metresPerUnit;
  const down = METRES_PER_DEGREE / metresPerUnit;
  return {
    toDrawing: ([lon, lat]: LonLat) => ({
      x: FRAME.width / 2 + (lon - centre[0]) * across,
      y: FRAME.height / 2 - (lat - centre[1]) * down,
    }),
    toWorld: (x: number, y: number): LonLat => [
      centre[0] + (x - FRAME.width / 2) / across,
      centre[1] - (y - FRAME.height / 2) / down,
    ],
  };
};

type Point = Readonly<{x: number; y: number}>;
type Line = ReadonlyArray<Point>;

const isInside = (line: Line, {x, y}: Point) => {
  let inside = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i, i += 1) {
    const [a, b] = [line[i]!, line[j]!];
    if (
      a.y > y !== b.y > y &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
};

/**
 * The distance to a line, and the side of it: above 0 on its left. Two pieces
 * that meet are equally near to a place outside their corner. There, the one
 * that the place lies more beside of is right.
 */
const besideLine = (line: Line, {x, y}: Point) => {
  let best = {distance: Infinity, beside: 0};
  for (let i = 1; i < line.length; i += 1) {
    const [a, b] = [line[i - 1]!, line[i]!];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const long = Math.hypot(dx, dy);
    if (long === 0) continue;
    const along = ((x - a.x) * dx + (y - a.y) * dy) / (long * long);
    const t = Math.min(1, Math.max(0, along));
    const distance = Math.hypot(x - a.x - t * dx, y - a.y - t * dy);
    const beside = -(dx * (y - a.y) - dy * (x - a.x)) / long;
    const nearer = distance < best.distance - 1e-6;
    const clearer =
      distance < best.distance + 1e-6 &&
      Math.abs(beside) > Math.abs(best.beside);
    if (nearer || clearer) best = {distance, beside};
  }
  return best;
};

type Element = Readonly<{
  type: string;
  tags?: Record<string, string>;
  geometry?: ReadonlyArray<{lat: number; lon: number} | null>;
  members?: ReadonlyArray<{
    role: string;
    geometry?: ReadonlyArray<{lat: number; lon: number} | null>;
  }>;
}>;

/** Joins the open ways of a relation to rings. */
const ringsOf = (ways: Array<Line>) => {
  const rings: Array<Array<Point>> = [];
  const open = ways.map((way) => [...way]);
  const meet = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 0.01;
  while (open.length > 0) {
    const ring = open.pop()!;
    for (let found = true; found && !meet(ring[0]!, ring.at(-1)!);) {
      found = false;
      for (const [index, way] of open.entries()) {
        if (meet(way[0]!, ring.at(-1)!)) ring.push(...way.slice(1));
        else if (meet(way.at(-1)!, ring.at(-1)!))
          ring.push(...way.toReversed().slice(1));
        else continue;
        open.splice(index, 1);
        found = true;
        break;
      }
    }
    rings.push(ring);
  }
  return rings;
};

/**
 * The pieces of a coast as one line, with fewer points than the shore has. Each
 * piece starts where another ends, since OpenStreetMap has land on their left.
 */
const coastOf = (ways: ReadonlyArray<Line>) => {
  const same = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 0.01;
  const starts = ways.find(
    (way) => !ways.some((other) => same(other.at(-1)!, way[0]!)),
  );
  if (!starts) return undefined;
  const line = [...starts];
  for (;;) {
    const next = ways.find((way) => same(way[0]!, line.at(-1)!));
    if (!next) break;
    line.push(...next.slice(1));
  }
  return simpler(line).map(({x, y}) => [Math.round(x), Math.round(y)] as const);
};

/** Leaves out the points that lie less than a unit beside the line. */
const simpler = (line: Line): Line => {
  const [first, last] = [line[0]!, line.at(-1)!];
  let far = {index: 0, distance: 0};
  for (const [index, point] of line.entries()) {
    const {distance} = besideLine([first, last], point);
    if (distance > far.distance) far = {index, distance};
  }
  if (far.distance < 1) return [first, last];
  return [
    ...simpler(line.slice(0, far.index + 1)).slice(0, -1),
    ...simpler(line.slice(far.index)),
  ];
};

const landOf = async (source: Source) => {
  const map = mapOf(source);
  const [west, north] = map.toWorld(GRID.left, GRID.top);
  const [east, south] = map.toWorld(
    GRID.left + GRID.step * GRID.columns,
    GRID.top + GRID.step * GRID.rows,
  );
  const box = `(${south},${west},${north},${east})`;
  const response = await ask(
    'https://overpass-api.de/api/interpreter',
    `[out:json][timeout:80];(way[natural~"^(wood|water|coastline)$"]${box};way[landuse=forest]${box};relation[natural~"^(wood|water)$"]${box};relation[landuse=forest]${box};);out geom;`,
  );
  const {elements} = (await response.json()) as {elements: Array<Element>};
  const lineOf = (geometry: Element['geometry'] = []) =>
    geometry.flatMap((place) =>
      place ? map.toDrawing([place.lon, place.lat]) : [],
    );
  const areas = (
    test: (tags: Record<string, string>) => boolean,
    inner = false,
  ) =>
    elements
      .filter(({tags = {}}) => test(tags))
      .flatMap(({type, geometry, members}) => {
        if (type !== 'relation') return inner ? [] : [lineOf(geometry)];
        // Without its members, a whole forest would be missing unnoticed.
        if (!members?.length) throw new Error('An area came without its lines');
        return ringsOf(
          members
            .filter(({role}) => (role === 'inner') === inner)
            .map((member) => lineOf(member.geometry))
            .filter(({length}) => length > 1),
        );
      });
  const isWood = (tags: Record<string, string>) =>
    tags.natural === 'wood' || tags.landuse === 'forest';
  return {
    woods: areas(isWood),
    clearings: areas(isWood, true),
    waters: areas((tags) => tags.natural === 'water'),
    coast: areas((tags) => tags.natural === 'coastline'),
  };
};

const pathOf = async (source: Source) => {
  const map = mapOf(source);
  const through = source.through.map((place) => place.join(',')).join('|');
  const response = await ask(
    `https://brouter.de/brouter?lonlats=${through}&profile=hiking-mountain&alternativeidx=0&format=geojson`,
  );
  const {features} = (await response.json()) as {
    features: [{geometry: {coordinates: Array<[number, number, number]>}}];
  };
  let metres = 0;
  const points: Array<readonly [number, number, number, number]> = [];
  let before: LonLat | undefined;
  for (const [lon, lat] of features[0].geometry.coordinates) {
    if (before) {
      const east =
        (lon - before[0]) * Math.cos((lat * Math.PI) / 180) * METRES_PER_DEGREE;
      metres += Math.hypot(east, (lat - before[1]) * METRES_PER_DEGREE);
    }
    before = [lon, lat];
    const {x, y} = map.toDrawing(before);
    points.push([
      +x.toFixed(1),
      +y.toFixed(1),
      Math.round(metres),
      Math.round(await heightAt(before, source.zoom)),
    ]);
  }
  return points;
};

/** Lines of equal height, for browsers that draw no relief. */
const contoursOf = (heights: ReadonlyArray<number>, every: number) => {
  const at = (column: number, row: number) =>
    heights[row * GRID.columns + column]!;
  const lines: Array<string> = [];
  const place = (column: number, row: number) =>
    `${Math.round(GRID.left + column * GRID.step)} ${Math.round(GRID.top + row * GRID.step)}`;
  const highest = Math.max(...heights);
  for (let level = every; level < highest; level += every) {
    for (let row = 0; row < GRID.rows - 1; row += 1) {
      for (let column = 0; column < GRID.columns - 1; column += 1) {
        const corners = [
          [column, row],
          [column + 1, row],
          [column + 1, row + 1],
          [column, row + 1],
        ] as const;
        const cuts = corners.flatMap(([c, r], index) => {
          const [d, s] = corners[(index + 1) % 4]!;
          const [a, b] = [at(c, r), at(d, s)];
          if (a < level === b < level) return [];
          const t = (level - a) / (b - a);
          return place(c + (d - c) * t, r + (s - r) * t);
        });
        for (let index = 0; index + 1 < cuts.length; index += 2) {
          lines.push(`M${cuts[index]}L${cuts[index + 1]}`);
        }
      }
    }
  }
  return lines.join('');
};

const make = async (source: Source) => {
  const map = mapOf(source);
  const land = await landOf(source);
  const path = await pathOf(source);
  const cells = GRID.columns * GRID.rows;
  const heights: Array<number> = [];
  const file = Buffer.alloc(cells * 4);
  for (let index = 0; index < cells; index += 1) {
    const spot = {
      x: GRID.left + (index % GRID.columns) * GRID.step,
      y: GRID.top + Math.floor(index / GRID.columns) * GRID.step,
    };
    const height = await heightAt(map.toWorld(spot.x, spot.y), source.zoom);
    const shore = land.coast
      .map((line) => besideLine(line, spot))
      .reduce(
        (a, b) =>
          b.distance < a.distance - 1e-6 ||
          (b.distance < a.distance + 1e-6 &&
            Math.abs(b.beside) > Math.abs(a.beside))
            ? b
            : a,
        {distance: Infinity, beside: 1},
      );
    const isSea = shore.beside < 0;
    const isLake =
      !isSea &&
      land.waters.some((ring) => ring.length > 3 && isInside(ring, spot));
    const isWood =
      !isSea &&
      !isLake &&
      land.woods.some((ring) => isInside(ring, spot)) &&
      !land.clearings.some((ring) => isInside(ring, spot));
    const lakeShore = Math.min(
      ...land.waters.map((ring) => besideLine(ring, spot).distance),
      Infinity,
    );
    const away = isLake
      ? -lakeShore
      : isSea
        ? -shore.distance
        : Math.min(shore.distance, lakeShore);
    const level = isSea ? 0 : Math.max(0, height);
    heights.push(level);
    file.writeUInt16LE(Math.round(level * 10), index * 2);
    // Half units to the shore of a sea or a lake, and below 0 on the water.
    const halves = Math.round(Math.min(63, Math.max(-63, away)) * 2);
    file.writeInt8(halves, cells * 2 + index);
    file.writeUInt8(isWood ? 1 : 0, cells * 3 + index);
  }

  const every = contourStep(Math.min(...heights), Math.max(...heights));
  // An area can be far larger than the map.
  const inFrame = (value: number, low: number, long: number) =>
    Math.min(low + long + 40, Math.max(low - 40, value));
  const near = (areas: ReadonlyArray<Line>) =>
    areas
      .map((line) =>
        line.map(({x, y}) => ({
          x: inFrame(x, GRID.left, GRID.columns * GRID.step),
          y: inFrame(y, GRID.top, GRID.rows * GRID.step),
        })),
      )
      .filter((line) =>
        line.some(
          ({x, y}) => x > GRID.left && y > GRID.top && x < 800 && y < 640,
        ),
      );
  const ring = (points: Line) =>
    `M${points.map(({x, y}) => `${Math.round(x)} ${Math.round(y)}`).join('L')}Z`;
  const {left, top, step, columns, rows} = GRID;
  await writeFile(`public/trips/${source.slug}.bin`, file);
  await writeFile(
    `public/trips/${source.slug}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${columns * step} ${rows * step}"><path fill="#7fa06a" fill-opacity=".28" fill-rule="evenodd" d="${near(
      [...land.woods, ...land.clearings],
    )
      .map(ring)
      .join(
        '',
      )}"/><path fill="none" stroke="#a98f4d" stroke-width=".7" stroke-opacity=".7" d="${contoursOf(heights, every)}"/><path fill="#4d9fbe" fill-opacity=".55" d="${near(land.waters).map(ring).join('')}"/><path fill="none" stroke="#4d9fbe" stroke-width="2" d="${land.coast.map((line) => ring(line).slice(0, -1)).join('')}"/></svg>\n`,
  );
  const wooded = file.subarray(cells * 3).filter((cover) => cover === 1).length;
  console.log(
    `${source.slug}: ${Math.round((wooded / cells) * 100)}% woods, ${path.length} points, ${path.at(-1)![2]} m, ${Math.min(...path.map((p) => p[3]))} to ${Math.max(...path.map((p) => p[3]))} m high`,
  );
  const {slug, metresPerUnit, centre} = source;
  const coast = coastOf(land.coast);
  return {slug, metresPerUnit, centre, path, ...(coast && {coast})};
};

await mkdir('public/trips', {recursive: true});
const only = process.argv[2];
const made: Array<Awaited<ReturnType<typeof make>>> = [];
for (const source of SOURCES.filter(({slug}) => !only || slug === only)) {
  made.push(await make(source));
}
if (!only) {
  await writeFile(
    'src/features/trips/data/trip-paths.ts',
    `/**
 * Written by scripts/make-trips.ts. Paths © OpenStreetMap contributors, ODbL.
 * Each point is x and y on the drawing, metres walked, and metres above the sea.
 */
export type PathPoint = readonly [number, number, number, number];

export const TRIP_PATHS: Readonly<
  Record<string, {
    metresPerUnit: number;
    /** Longitude and latitude of the middle of the drawing. */
    centre: readonly [number, number];
    path: ReadonlyArray<PathPoint>;
    /** The shore from west to east. The sea is south of it. */
    coast?: ReadonlyArray<readonly [number, number]>;
  }>
> = ${JSON.stringify(Object.fromEntries(made.map(({slug, ...rest}) => [slug, rest])))};
`,
  );
}
