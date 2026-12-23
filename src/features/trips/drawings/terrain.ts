import type {RealTrip} from '#/features/trips/data/trips';

import {pointAt} from '#/features/trips/utils/trip-stops';

/** The grid of the files in `public/trips`: see `scripts/make-trips.ts`. */
const GRID = {left: -64, top: -112, step: 4, columns: 213, rows: 187};
const CELLS = GRID.columns * GRID.rows;

/** On land the shore only has to be near or not. */
const INLAND = 6;

const WOOD = 1;

/** Numbers for each corner: place and shore, then metres, slope and kind. */
export const NUMBERS_PER_CORNER = 8;

/** What a corner belongs to. Woods are a part of the ground's number. */
const KIND = {ground: 0, wooded: 0.4, tree: 1, path: 2};

export type Terrain = Readonly<{
  corners: Float32Array;
  triangles: Uint32Array;
  /** Metres between two contour lines. */
  contour: number;
  /** How high a place is drawn, in the units of the drawing. */
  heightAt: (x: number, y: number) => number;
}>;

/** Always the same tree at the same place. */
const chanceAt = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** The ground of a trip as triangles, with its woods and its path on it. */
export const buildTerrain = (
  file: ArrayBuffer,
  {path, metresPerUnit, lift}: RealTrip,
): Terrain => {
  const view = new DataView(file);
  const metresOf = (index: number) => view.getUint16(index * 2, true) / 10;
  const shoreOf = (index: number) => view.getInt8(CELLS * 2 + index) / 2;
  const coverOf = (index: number) => view.getUint8(CELLS * 3 + index);
  // The middle of the path is at 0, so the drawing turns around it.
  const base =
    path.reduce((sum, [, , , height]) => sum + height, 0) / path.length;
  const drawn = (metres: number) => ((metres - base) / metresPerUnit) * lift;

  const cell = (column: number, row: number) =>
    Math.min(GRID.rows - 1, Math.max(0, row)) * GRID.columns +
    Math.min(GRID.columns - 1, Math.max(0, column));
  const metresAt = (x: number, y: number) => {
    const [u, v] = [(x - GRID.left) / GRID.step, (y - GRID.top) / GRID.step];
    const [column, row] = [Math.floor(u), Math.floor(v)];
    const [s, t] = [u - column, v - row];
    const at = (dx: number, dy: number) =>
      metresOf(cell(column + dx, row + dy));
    return (
      (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) +
      (at(0, 1) * (1 - s) + at(1, 1) * s) * t
    );
  };
  const heightAt = (x: number, y: number) => drawn(metresAt(x, y));

  const corners: Array<number> = [];
  const triangles: Array<number> = [];
  let lowest = Infinity;
  let highest = -Infinity;
  for (let index = 0; index < CELLS; index += 1) {
    const [column, row] = [
      index % GRID.columns,
      Math.floor(index / GRID.columns),
    ];
    const metres = metresOf(index);
    lowest = Math.min(lowest, metres);
    highest = Math.max(highest, metres);
    const cover = coverOf(index);
    const coast = Math.min(shoreOf(index), INLAND);
    const slope = (dx: number, dy: number) =>
      ((metresOf(cell(column + dx, row + dy)) -
        metresOf(cell(column - dx, row - dy))) /
        (2 * GRID.step * metresPerUnit)) *
      lift;
    corners.push(
      GRID.left + column * GRID.step,
      GRID.top + row * GRID.step,
      drawn(metres),
      coast,
      metres,
      slope(1, 0),
      slope(0, 1),
      cover === WOOD ? KIND.wooded : KIND.ground,
    );
    if (column < GRID.columns - 1 && row < GRID.rows - 1) {
      const below = index + GRID.columns;
      triangles.push(index, index + 1, below, index + 1, below + 1, below);
    }
  }

  // Signs for woodland, much larger than real trees, as on a hiking map.
  const SIDES = 5;
  for (let index = 0; index < CELLS; index += 1) {
    if (coverOf(index) !== WOOD || chanceAt(index, 1) > 0.075) continue;
    const x =
      GRID.left + ((index % GRID.columns) + chanceAt(index, 2)) * GRID.step;
    const y =
      GRID.top +
      (Math.floor(index / GRID.columns) + chanceAt(index, 3)) * GRID.step;
    if (path.some(([px, py]) => Math.hypot(px - x, py - y) < 7)) continue;
    const size = 5 + chanceAt(index, 4) * 4;
    const ground = heightAt(x, y);
    const first = corners.length / NUMBERS_PER_CORNER;
    for (let side = 0; side < SIDES; side += 1) {
      const angle = (side / SIDES) * Math.PI * 2;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      corners.push(x + dx * size * 0.4, y + dy * size * 0.4, ground, INLAND);
      // The slope points outwards, so the sun lights one side of the tree.
      corners.push(0, -dx, -dy, KIND.tree);
      triangles.push(first + side, first + ((side + 1) % SIDES), first + SIDES);
    }
    corners.push(x, y, ground + size * 1.6, INLAND, 0, 0, 0, KIND.tree);
  }

  // The path as a ribbon on the ground. Its shore is the way walked so far.
  const length = path.at(-1)![2];
  const PIECES = 320;
  const WIDTH = 1.7;
  for (let piece = 0; piece <= PIECES; piece += 1) {
    const metres = (piece / PIECES) * length;
    const [x, y] = pointAt(path, metres);
    const before = pointAt(path, Math.max(0, metres - length / PIECES));
    const after = pointAt(path, Math.min(length, metres + length / PIECES));
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
    const long = Math.hypot(dx, dy) || 1;
    for (const side of [-1, 1]) {
      const [px, py] = [
        x - (dy / long) * WIDTH * side,
        y + (dx / long) * WIDTH * side,
      ];
      const above = Math.max(heightAt(px, py), heightAt(x, y)) + 1.2;
      corners.push(px, py, above, metres, 0, 0, 0, KIND.path);
    }
    if (piece > 0) {
      const at = corners.length / NUMBERS_PER_CORNER - 4;
      triangles.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
    }
  }

  return {
    corners: new Float32Array(corners),
    triangles: new Uint32Array(triangles),
    contour: highest - lowest > 900 ? 100 : 25,
    heightAt,
  };
};
