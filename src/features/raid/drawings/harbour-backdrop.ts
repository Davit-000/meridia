import type {HarbourBrush} from '#/features/raid/drawings/harbour-brush';
import type {HarbourView} from '#/features/raid/drawings/harbour-view';

import {
  BLACK,
  clamp,
  css,
  mix,
  noise,
} from '#/features/raid/drawings/harbour-brush';
import {
  STOREHOUSE,
  STORE_BASE,
  STORE_SCALE,
} from '#/features/raid/drawings/harbour-view';

/** The height of the island over its shore, in units. */
const ridge = (x: number) =>
  46 * Math.exp(-((x + 30) ** 2) / 900) +
  34 * Math.exp(-((x - 38) ** 2) / 800) +
  17 * Math.exp(-((x - 84) ** 2) / 520) +
  12 * Math.exp(-((x + 82) ** 2) / 500) +
  2.4 * Math.sin(x * 0.27) * Math.exp(-(x ** 2) / 6000);

export const drawSky = (brush: HarbourBrush, time: number) => {
  const {background, foreground, secondary} = brush.palette;
  const pen = brush.pen;
  const sky = pen.createLinearGradient(0, 0, 0, brush.horizon);
  sky.addColorStop(0, css(mix(background, BLACK, 0.55)));
  sky.addColorStop(0.65, css(background));
  sky.addColorStop(1, css(mix(background, secondary, 0.75)));
  pen.fillStyle = sky;
  pen.fillRect(0, 0, brush.width, brush.horizon + 2);
  for (let star = 0; star < 90; star += 1) {
    const y = noise(star + 40) ** 1.4 * brush.horizon * 0.92;
    const twinkle = 0.65 + 0.35 * Math.sin(time * 1.3 + star * 2);
    const size = noise(star + 90) > 0.86 ? 2 : 1.2;
    pen.fillStyle = css(
      foreground,
      (0.18 + noise(star + 7) * 0.55) * twinkle * (1 - y / brush.horizon),
    );
    pen.fillRect(noise(star) * brush.width, y, size, size);
  }
};

export const drawSea = (
  brush: HarbourBrush,
  view: HarbourView,
  time: number,
) => {
  const {background, secondary, river, foreground} = brush.palette;
  const pen = brush.pen;
  const sea = pen.createLinearGradient(0, brush.horizon, 0, brush.height);
  const near = clamp(view.boat / STOREHOUSE);
  sea.addColorStop(0, css(mix(secondary, river, 0.12 + near * 0.2)));
  sea.addColorStop(0.18, css(mix(background, secondary, 0.62 + near * 0.3)));
  sea.addColorStop(1, css(mix(background, BLACK, 0.35)));
  pen.fillStyle = sea;
  pen.fillRect(0, brush.horizon, brush.width, brush.height - brush.horizon + 1);

  const first = Math.ceil((view.boat + 3.5) / 1.8);
  pen.lineCap = 'round';
  for (let row = first + 62; row >= first; row -= 1) {
    const distance = row * 1.8 - view.boat;
    const fade = clamp(1.1 - distance / 105);
    pen.strokeStyle = css(mix(river, foreground, 0.25), 0.36 * fade);
    pen.lineWidth = Math.min(2.6, 0.5 + 16 / distance);
    const half = (brush.width / 2 / brush.focal) * distance + 2;
    pen.beginPath();
    for (let wave = 0; wave < 7; wave += 1) {
      const seed = row * 13 + wave;
      const x = (noise(seed) * 2 - 1) * half + Math.sin(time * 0.6 + seed);
      const y = 0.12 * Math.sin(time * 1.6 + seed);
      const long = 0.5 + noise(seed + 5) * 1.5;
      pen.moveTo(brush.x(x - long, distance), brush.y(y, distance));
      pen.quadraticCurveTo(
        brush.x(x, distance),
        brush.y(y + 0.22, distance),
        brush.x(x + long, distance),
        brush.y(y, distance),
      );
    }
    pen.stroke();
  }

  // The soundings of a chart, which fall towards the shore.
  pen.textAlign = 'center';
  const mark = Math.ceil((view.boat + 6) / 11);
  for (let at = mark + 7; at >= mark; at -= 1) {
    const distance = at * 11 - view.boat;
    const size = (brush.focal * 1.15) / distance;
    const depth = Math.max(2, Math.round(44 - at * 1.25 + noise(at) * 5));
    const x = (noise(at + 3) > 0.5 ? 1 : -1) * (7.5 + noise(at + 9) * 7);
    pen.font = `italic 500 ${size.toFixed(1)}px "Archivo Variable", sans-serif`;
    pen.fillStyle = css(foreground, 0.34 * clamp(1.15 - distance / 80));
    pen.fillText(String(depth), brush.x(x, distance), brush.y(0, distance));
  }
};

/** What the thief came for, lit so that it can be seen from the sea. */
const drawStorehouse = (brush: HarbourBrush, view: HarbourView) => {
  const {background, land, contour, foreground, primary} = brush.palette;
  const pen = brush.pen;
  const distance = STOREHOUSE - view.boat;
  if (distance < 2) return;
  const unit = (brush.focal * STORE_SCALE) / distance;
  const high = (y: number) => brush.y(STORE_BASE + y * STORE_SCALE, distance);
  const left = brush.middle - unit * 7;
  const right = brush.middle + unit * 7;
  const floor = high(0);
  const eaves = high(6);
  // The cliff, with the steps up from the water.
  const quay = brush.y(-0.5, distance);
  brush.polygon(
    [
      [left - unit * 7, quay],
      [left - unit * 3.4, brush.y(STORE_BASE * 0.6, distance)],
      [left - unit * 2, floor],
      [right + unit * 2, floor],
      [right + unit * 4, brush.y(STORE_BASE * 0.5, distance)],
      [right + unit * 8, quay],
    ],
    css(mix(land, background, 0.3)),
  );
  pen.fillStyle = css(contour, 0.8);
  for (let step = 0; step < 10; step += 1) {
    const y = floor + ((quay - floor) * step) / 10;
    const half = unit * (0.9 + step * 0.14);
    pen.fillRect(brush.middle - half, y, half * 2, (quay - floor) / 20);
  }
  pen.globalCompositeOperation = 'lighter';
  brush.glow(brush.middle, high(3), unit * 15, primary, 0.42);
  pen.globalCompositeOperation = 'source-over';
  pen.fillStyle = css(mix(land, contour, 0.35));
  pen.fillRect(left, eaves, right - left, floor - eaves);
  brush.polygon(
    [
      [left - unit * 0.8, eaves],
      [brush.middle, high(9.4)],
      [right + unit * 0.8, eaves],
    ],
    css(mix(land, background, 0.35)),
  );
  // The open door, with what is on the shelf now.
  const sill = high(0.9);
  const lintel = high(5.1);
  pen.fillStyle = css(mix(foreground, contour, 0.35));
  pen.fillRect(brush.middle - unit * 5, lintel, unit * 10, sill - lintel);
  const {shelf} = view.state;
  for (let item = 0; item < shelf; item += 1) {
    const x = brush.middle + (item - (shelf - 1) / 2) * 2.9 * unit;
    const y = high(1.1);
    pen.fillStyle = css(background);
    pen.fillRect(x - unit, y - unit * 2.6, unit * 2, unit * 2.6);
    pen.fillStyle = css(primary);
    pen.fillRect(x - unit * 0.7, y - unit * 2.2, unit * 1.4, unit * 1.1);
    pen.strokeStyle = css(background);
    pen.lineWidth = Math.max(0.5, unit * 0.12);
    pen.beginPath();
    [0, 0.25, -0.35, 0.4, -0.15, 0].forEach((swing, at) => {
      const tick = [
        x - unit * 0.6 + unit * 0.24 * at,
        y - unit * (1.65 + swing),
      ] as const;
      if (at) pen.lineTo(...tick);
      else pen.moveTo(...tick);
    });
    pen.stroke();
  }
};

export const drawIsland = (
  brush: HarbourBrush,
  view: HarbourView,
  time: number,
) => {
  const {background, land, contour, foreground} = brush.palette;
  const pen = brush.pen;
  const distance = STOREHOUSE + 40 - view.boat;
  const haze = mix(background, land, 0.45);
  [1, 0.76, 0.53, 0.31].forEach((share, layer) => {
    const points: Array<readonly [number, number]> = [];
    for (let x = -124; x <= 124; x += 3) {
      points.push([
        brush.x(x * (0.55 + share * 0.45), distance - layer * 3),
        brush.y(ridge(x) * share, distance - layer * 3),
      ]);
    }
    const base = brush.y(-0.4, distance);
    brush.polygon(
      [[points[0]![0], base], ...points, [points.at(-1)![0], base]],
      css(mix(haze, land, layer * 0.34)),
    );
    pen.strokeStyle = css(contour, 0.35 + layer * 0.13);
    pen.lineWidth = Math.max(0.7, brush.focal / distance / 9);
    pen.stroke();
  });

  // The light on the summit, which turns.
  const top = distance;
  const x = brush.x(-30, top);
  const y = brush.y(54, top);
  const unit = brush.focal / top;
  brush.polygon(
    [
      [x - unit * 1.5, brush.y(44, top)],
      [x - unit * 0.8, y],
      [x + unit * 0.8, y],
      [x + unit * 1.5, brush.y(44, top)],
    ],
    css(foreground, 0.8),
  );
  const turn = Math.sin(time * 0.55);
  pen.globalCompositeOperation = 'lighter';
  const reach = brush.width * 0.75;
  const beam = pen.createLinearGradient(x, y, x + turn * reach, y);
  beam.addColorStop(0, css(foreground, 0.1 * Math.abs(turn)));
  beam.addColorStop(1, css(foreground, 0));
  // Several cones in each other, for a light with a soft edge.
  for (const width of [10, 20, 32, 46]) {
    brush.polygon(
      [
        [x, y],
        [x + turn * reach, y - width],
        [x + turn * reach, y + width * 0.7],
      ],
      beam,
    );
  }
  brush.glow(x, y, 14 + unit * 4, foreground, 0.9);
  pen.globalCompositeOperation = 'source-over';

  drawStorehouse(brush, view);
};

/** The course to the storehouse, as a plotter draws it. */
export const drawRoute = (brush: HarbourBrush, view: HarbourView) => {
  const {primary} = brush.palette;
  const first = Math.ceil((view.boat + 5) / 5);
  for (let dash = first; dash * 5 < STOREHOUSE - 4; dash += 1) {
    const from = dash * 5 - view.boat;
    const to = from + 2.6;
    brush.polygon(
      [
        [brush.x(-0.14, from), brush.y(0, from)],
        [brush.x(0.14, from), brush.y(0, from)],
        [brush.x(0.14, to), brush.y(0, to)],
        [brush.x(-0.14, to), brush.y(0, to)],
      ],
      css(primary, 0.75 * clamp(1.2 - from / 170)),
    );
  }
};
