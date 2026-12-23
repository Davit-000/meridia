import type {HarbourBrush, Rgb} from '#/features/raid/drawings/harbour-brush';
import type {Gate, HarbourView} from '#/features/raid/drawings/harbour-view';

import {DEFENCES} from '#/features/raid/data/defences';
import {clamp, css, mix} from '#/features/raid/drawings/harbour-brush';
import {
  FAR,
  GAP,
  HALF_OPENING,
  LINTEL,
  TOWER,
  TOWER_HEIGHT,
  gateAt,
} from '#/features/raid/drawings/harbour-view';

export const drawBuoys = (
  brush: HarbourBrush,
  view: HarbourView,
  index: number,
  time: number,
) => {
  const {foreground, primary, river, border} = brush.palette;
  const pen = brush.pen;
  for (const share of [0.32, 0.66]) {
    const distance = gateAt(index) - GAP * share - view.boat;
    if (distance < 1.2 || distance > FAR) continue;
    const unit = brush.focal / distance;
    const seen = clamp(1.25 - distance / 130);
    for (const side of [-1, 1]) {
      const bob = 0.14 * Math.sin(time * 1.7 + index * 3 + side + share * 9);
      const x = brush.x(side * 6.4, distance);
      const water = brush.y(bob, distance);
      const top = brush.y(1.7 + bob, distance);
      const colour = side < 0 ? primary : river;
      brush.polygon(
        [
          [x - unit * 0.55, water],
          [x - unit * (side < 0 ? 0.42 : 0.12), top],
          [x + unit * (side < 0 ? 0.42 : 0.12), top],
          [x + unit * 0.55, water],
        ],
        css(mix(border, colour, 0.6), seen),
      );
      const blink = Math.sin(time * 2.4 + index + share * 20) > 0.2 ? 1 : 0.3;
      pen.globalCompositeOperation = 'lighter';
      brush.glow(x, top, unit * 1.7, colour, 0.75 * blink * seen);
      pen.globalCompositeOperation = 'source-over';
      pen.fillStyle = css(foreground, blink * seen);
      pen.fillRect(x - unit * 0.1, top - unit * 0.1, unit * 0.2, unit * 0.2);
    }
  }
};

const drawLamp = (
  brush: HarbourBrush,
  gate: Gate,
  side: number,
  distance: number,
  seen: number,
  time: number,
) => {
  const {contour, foreground, primary, river} = brush.palette;
  const pen = brush.pen;
  const unit = brush.focal / distance;
  const x = brush.x(side * (HALF_OPENING + TOWER / 2), distance);
  const y = brush.y(TOWER_HEIGHT + 1.3, distance);
  const calm = gate.passed ? river : mix(contour, foreground, 0.45);
  const colour = mix(calm, primary, gate.alarm);
  pen.globalCompositeOperation = 'lighter';
  brush.glow(x, y, unit * (2.4 + gate.alarm * 2), colour, 0.85 * seen);
  // Its light on the water.
  const water = brush.y(0, distance);
  const shine = pen.createLinearGradient(0, water, 0, water + unit * 7);
  shine.addColorStop(0, css(colour, 0.26 * seen));
  shine.addColorStop(1, css(colour, 0));
  pen.fillStyle = shine;
  pen.fillRect(x - unit * 0.5, water, unit, unit * 7);

  const watch = Math.max(gate.watch, gate.alarm);
  if (watch > 0) {
    const search = Math.sin(time * 3.4 + side) * brush.width * 0.2;
    const aim = brush.middle + search * (1 - gate.alarm);
    const floor = brush.height * 0.93;
    const spread = brush.width * 0.13;
    const light = pen.createLinearGradient(x, y, aim, floor);
    light.addColorStop(0, css(mix(foreground, primary, gate.alarm), 0.6));
    light.addColorStop(1, css(mix(foreground, primary, gate.alarm), 0.07));
    brush.polygon(
      [
        [x - unit * 0.2, y],
        [x + unit * 0.2, y],
        [aim + spread, floor],
        [aim - spread, floor],
      ],
      light,
    );
  }
  pen.globalCompositeOperation = 'source-over';
  pen.fillStyle = css(mix(colour, foreground, 0.55), seen);
  pen.beginPath();
  pen.arc(x, y, Math.max(1, unit * 0.36), 0, Math.PI * 2);
  pen.fill();
};

/** What is left of the visitor's earlier boats. */
const drawWrecks = (
  brush: HarbourBrush,
  view: HarbourView,
  index: number,
  distance: number,
  unit: number,
  time: number,
) => {
  const {primary, background, contour} = brush.palette;
  const pen = brush.pen;
  const count = Math.min(3, view.state.wrecks[index] ?? 0);
  for (let wreck = 0; wreck < count; wreck += 1) {
    const side = wreck % 2 ? 1 : -1;
    const bob = 0.1 * Math.sin(time * 1.4 + wreck * 2);
    const x = brush.x(side * (3.4 - wreck * 0.5), distance);
    const water = brush.y(bob, distance);
    brush.polygon(
      [
        [x - unit * 1.3, water],
        [x - unit * 0.7, water - unit * 0.75],
        [x + unit * 0.9, water - unit * 0.55],
        [x + unit * 1.4, water],
      ],
      css(mix(contour, background, 0.45)),
    );
    const mast = water - unit * 2.9;
    pen.strokeStyle = css(contour);
    pen.lineWidth = Math.max(0.6, unit * 0.1);
    pen.beginPath();
    pen.moveTo(x, water - unit * 0.6);
    pen.lineTo(x + unit * 0.3, mast);
    pen.stroke();
    const wave = Math.sin(time * 3 + wreck) * unit * 0.12;
    brush.polygon(
      [
        [x + unit * 0.3, mast],
        [x + unit * 1.6, mast + unit * 0.42 + wave],
        [x + unit * 0.24, mast + unit * 0.9],
      ],
      css(primary),
    );
  }
};

export const drawGate = (
  brush: HarbourBrush,
  view: HarbourView,
  index: number,
  time: number,
) => {
  const {background, land, contour, foreground, border, primary, river} =
    brush.palette;
  const pen = brush.pen;
  const distance = gateAt(index) - view.boat;
  if (distance < 0.7 || distance > FAR) return;
  const gate = view.gates[index]!;
  const unit = brush.focal / distance;
  const seen = clamp(1.35 - distance / 175) * 0.72 + 0.28;
  const shade = (colour: Rgb) =>
    css(mix(mix(background, colour, 0.3), colour, seen));
  const outer = HALF_OPENING + TOWER;
  const back = distance + 5;

  // The bars, behind the arch that they rise into.
  const foot = -0.5 + gate.open * (LINTEL + 0.4);
  const bars = mix(border, primary, gate.alarm * 0.85);
  pen.strokeStyle = css(bars, 0.35 + seen * 0.65);
  pen.lineWidth = Math.max(0.8, unit * 0.17);
  pen.lineCap = 'butt';
  pen.beginPath();
  for (let bar = -4; bar <= 4; bar += 1) {
    const x = brush.x(bar * 1.12, distance);
    pen.moveTo(x, brush.y(foot, distance));
    pen.lineTo(x, brush.y(LINTEL + 0.2, distance));
  }
  for (let rung = foot + 0.8; rung < LINTEL; rung += 1.35) {
    const y = brush.y(rung, distance);
    pen.moveTo(brush.x(-HALF_OPENING, distance), y);
    pen.lineTo(brush.x(HALF_OPENING, distance), y);
  }
  pen.stroke();
  if (gate.alarm > 0) {
    pen.globalCompositeOperation = 'lighter';
    const pulse = 0.2 + 0.1 * Math.sin(time * 5);
    brush.glow(
      brush.middle,
      brush.y(3, distance),
      unit * 9,
      primary,
      pulse * gate.alarm,
    );
    pen.globalCompositeOperation = 'source-over';
  }

  for (const side of [-1, 1]) {
    const inner = side * HALF_OPENING;
    brush.polygon(
      [
        [brush.x(inner, distance), brush.y(-0.6, distance)],
        [brush.x(inner, distance), brush.y(TOWER_HEIGHT, distance)],
        [brush.x(inner, back), brush.y(TOWER_HEIGHT, back)],
        [brush.x(inner, back), brush.y(-0.6, back)],
      ],
      shade(mix(land, background, 0.45)),
    );
    pen.strokeStyle = css(mix(land, background, 0.75), 0.8 * seen);
    pen.lineWidth = Math.min(3, Math.max(0.5, unit * 0.05));
    pen.beginPath();
    for (let course = 0; course < 9; course += 1) {
      const y = course * 1.12 + 0.4;
      pen.moveTo(brush.x(inner, distance), brush.y(y, distance));
      pen.lineTo(brush.x(inner, back), brush.y(y, back));
      const joint = distance + (course % 2 ? 1.6 : 3.2);
      pen.moveTo(brush.x(inner, joint), brush.y(y, joint));
      pen.lineTo(brush.x(inner, joint), brush.y(y + 1.12, joint));
    }
    pen.stroke();
    if (brush.eye > TOWER_HEIGHT) {
      brush.polygon(
        [
          [brush.x(inner, distance), brush.y(TOWER_HEIGHT, distance)],
          [brush.x(side * outer, distance), brush.y(TOWER_HEIGHT, distance)],
          [brush.x(side * outer, back), brush.y(TOWER_HEIGHT, back)],
          [brush.x(inner, back), brush.y(TOWER_HEIGHT, back)],
        ],
        shade(mix(land, contour, 0.62)),
      );
    }
    const x = brush.x(Math.min(inner, side * outer), distance);
    const top = brush.y(TOWER_HEIGHT, distance);
    const wall = unit * TOWER;
    const foundation = brush.y(-0.6, distance);
    const stone = pen.createLinearGradient(0, top, 0, foundation);
    stone.addColorStop(0, shade(mix(land, contour, 0.5)));
    stone.addColorStop(0.5, shade(mix(land, contour, 0.12)));
    stone.addColorStop(1, shade(mix(land, background, 0.6)));
    pen.fillStyle = stone;
    pen.fillRect(x, top, wall, foundation - top);
    for (let merlon = 0; merlon < 3; merlon += 1) {
      pen.fillRect(
        x + (wall * merlon) / 2.6,
        top - unit * 0.8,
        wall / 4.4,
        unit * 0.85,
      );
    }
    pen.strokeStyle = css(mix(land, background, 0.5), 0.75 * seen);
    pen.lineWidth = Math.max(0.5, unit * 0.06);
    pen.beginPath();
    for (let course = 0; course < 9; course += 1) {
      const y = brush.y(course * 1.12 + 0.4, distance);
      pen.moveTo(x, y);
      pen.lineTo(x + wall, y);
      for (let block = 0; block < 3; block += 1) {
        const joint = x + (wall * (block + (course % 2 ? 0.5 : 0.95))) / 3;
        pen.moveTo(joint, y);
        pen.lineTo(joint, y - unit * 1.12);
      }
    }
    pen.stroke();
    pen.fillStyle = css(contour, 0.9 * seen);
    pen.fillRect(
      x + wall / 2 - unit * 0.18,
      brush.y(6.6, distance),
      unit * 0.36,
      unit * 1.4,
    );
    drawLamp(brush, gate, side, distance, seen, time);
  }

  // The lintel carries the name of the check.
  const high = brush.y(TOWER_HEIGHT - 0.7, distance);
  const low = brush.y(LINTEL, distance);
  if (brush.eye > TOWER_HEIGHT) {
    const behind = brush.y(TOWER_HEIGHT - 0.7, back);
    brush.polygon(
      [
        [brush.x(-HALF_OPENING, distance), high],
        [brush.x(HALF_OPENING, distance), high],
        [brush.x(HALF_OPENING, back), behind],
        [brush.x(-HALF_OPENING, back), behind],
      ],
      shade(mix(land, contour, 0.7)),
    );
  }
  pen.fillStyle = shade(mix(land, contour, 0.42));
  pen.fillRect(
    brush.x(-HALF_OPENING, distance),
    high,
    unit * HALF_OPENING * 2,
    low - high,
  );
  pen.strokeStyle = css(gate.alarm ? primary : contour, seen);
  pen.lineWidth = Math.max(0.6, unit * 0.09);
  pen.strokeRect(
    brush.x(-HALF_OPENING, distance),
    high,
    unit * HALF_OPENING * 2,
    low - high,
  );
  if (unit > 5) {
    pen.font = `640 ${(unit * 1.02).toFixed(1)}px "Archivo Variable", sans-serif`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillStyle = css(
      gate.passed ? mix(foreground, river, 0.5) : foreground,
      clamp((unit - 5) / 6),
    );
    pen.fillText(
      DEFENCES[index]!.name,
      brush.middle,
      (high + low) / 2 + unit * 0.05,
    );
    pen.textBaseline = 'alphabetic';
  }
  drawWrecks(brush, view, index, distance, unit, time);
};
