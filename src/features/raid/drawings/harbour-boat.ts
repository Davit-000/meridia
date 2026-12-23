import type {Papers} from '#/features/raid/data/attacks';
import type {HarbourBrush} from '#/features/raid/drawings/harbour-brush';
import type {HarbourView} from '#/features/raid/drawings/harbour-view';

import {BLACK, css, mix} from '#/features/raid/drawings/harbour-brush';
import {DECK} from '#/features/raid/drawings/harbour-view';

const drawCrate = (
  brush: HarbourBrush,
  half: number,
  tall: number,
  cargo: string,
) => {
  const {background, contour, land} = brush.palette;
  const pen = brush.pen;
  const width = half * 0.62;
  const height = tall * 0.42;
  const x = -half * 0.62;
  const y = -tall * 0.56;
  pen.fillStyle = css(mix(land, contour, 0.7));
  pen.fillRect(x, y, width, height);
  pen.strokeStyle = css(mix(contour, background, 0.6));
  pen.lineWidth = 2;
  pen.strokeRect(x, y, width, height);
  pen.strokeRect(x + 4, y + 4, width - 8, height - 8);
  pen.fillStyle = css(background);
  pen.textAlign = 'center';
  pen.font = `640 ${Math.max(9, width * 0.092).toFixed(1)}px "Archivo Variable", sans-serif`;
  pen.fillText(cargo, x + width / 2, y + height / 2 + 4, width - 14);
};

const drawPaper = (
  brush: HarbourBrush,
  half: number,
  tall: number,
  papers: Papers,
) => {
  const {foreground, background, river, primary} = brush.palette;
  const pen = brush.pen;
  pen.save();
  pen.translate(half * 0.3, -tall * 0.34);
  if (papers === 'bottle') {
    pen.rotate(-0.5);
    pen.fillStyle = css(river, 0.55);
    pen.beginPath();
    pen.roundRect(-half * 0.2, -tall * 0.1, half * 0.32, tall * 0.2, 9);
    pen.roundRect(half * 0.1, -tall * 0.045, half * 0.12, tall * 0.09, 3);
    pen.fill();
    pen.fillStyle = css(foreground);
    pen.fillRect(-half * 0.14, -tall * 0.05, half * 0.2, tall * 0.1);
    pen.restore();
    return;
  }
  const forged = papers === 'forged';
  pen.rotate(forged ? 0.2 : 0.1);
  const width = half * 0.36;
  const height = tall * 0.48;
  pen.fillStyle = css(mix(foreground, background, forged ? 0.2 : 0.04));
  pen.fillRect(-width / 2, -height / 2, width, height);
  pen.fillStyle = css(background, 0.55);
  for (let line = 0; line < 4; line += 1) {
    pen.fillRect(
      -width * 0.38,
      -height * 0.36 + line * height * 0.13,
      width * (line === 3 ? 0.4 : 0.72),
      2,
    );
  }
  pen.beginPath();
  pen.arc(width * 0.22, height * 0.27, height * 0.15, 0, Math.PI * 2);
  if (forged) {
    pen.strokeStyle = css(mix(primary, background, 0.3));
    pen.lineWidth = 2;
    pen.setLineDash([4, 3]);
    pen.stroke();
    pen.setLineDash([]);
  } else {
    pen.fillStyle = css(mix(primary, background, 0.15));
    pen.fill();
  }
  pen.restore();
};

/** The bow of the thief's own boat, with what is on board. */
export const drawBow = (
  brush: HarbourBrush,
  view: HarbourView,
  time: number,
) => {
  const {background, land, contour, foreground} = brush.palette;
  const pen = brush.pen;
  const {papers, cargo} = view.state;
  const roll = view.still ? 0 : Math.sin(time * 1.1 + 0.5) * 0.012;
  const half = Math.min(brush.width * 0.44, 330);
  const tall = Math.min(brush.height * 0.31, half * 0.72);
  pen.save();
  pen.translate(
    brush.width / 2,
    brush.height - DECK - view.speed * 7 + view.lift * tall * 2.4,
  );
  pen.rotate(roll);
  const hull = (inset: number) => {
    pen.beginPath();
    pen.moveTo(-half * 1.5 * inset, 120);
    pen.quadraticCurveTo(-half * 1.12 * inset, 30, -half * inset, 0);
    pen.quadraticCurveTo(-half * 0.66 * inset, -tall * 0.72, 0, -tall * inset);
    pen.quadraticCurveTo(half * 0.66 * inset, -tall * 0.72, half * inset, 0);
    pen.quadraticCurveTo(half * 1.12 * inset, 30, half * 1.5 * inset, 120);
    pen.closePath();
  };
  hull(1);
  pen.fillStyle = css(mix(land, background, 0.25));
  pen.fill();
  pen.strokeStyle = css(contour, 0.9);
  pen.lineWidth = 3;
  pen.stroke();
  pen.save();
  hull(0.9);
  pen.fillStyle = css(mix(land, background, 0.62));
  pen.fill();
  pen.clip();
  pen.strokeStyle = css(contour, 0.28);
  pen.lineWidth = 1;
  pen.beginPath();
  for (let plank = -5; plank <= 5; plank += 1) {
    pen.moveTo((plank * half) / 3.6, 120);
    pen.lineTo((plank * half) / 14, -tall);
  }
  pen.stroke();
  pen.restore();

  pen.globalCompositeOperation = 'lighter';
  const flicker = view.still ? 1 : 0.92 + 0.08 * Math.sin(time * 11);
  brush.glow(
    0,
    -tall * 0.94,
    half * 0.55,
    mix(contour, foreground, 0.4),
    0.5 * flicker,
  );
  pen.globalCompositeOperation = 'source-over';
  pen.fillStyle = css(mix(contour, foreground, 0.75));
  pen.beginPath();
  pen.arc(0, -tall * 0.94, 5, 0, Math.PI * 2);
  pen.fill();

  if (cargo) drawCrate(brush, half, tall, cargo);
  if (papers !== 'none') drawPaper(brush, half, tall, papers);
  pen.restore();
};

export const drawSpray = (
  brush: HarbourBrush,
  view: HarbourView,
  now: number,
) => {
  const {foreground, river} = brush.palette;
  const pen = brush.pen;
  for (const {x, y, vx, vy, born} of view.drops) {
    const age = Math.max(0, now - born) / 1000;
    pen.fillStyle = css(mix(river, foreground, 0.6), 0.85 * (1 - age / 1.1));
    const size = 3.4 - age * 2;
    pen.fillRect(
      brush.middle + x + vx * age,
      y + vy * age + 620 * age * age,
      size,
      size * 1.5,
    );
  }
};

/** The light of an alarm over everything, and the night between two boats. */
export const drawVeil = (brush: HarbourBrush, view: HarbourView) => {
  const {primary} = brush.palette;
  const pen = brush.pen;
  if (view.flash > 0) {
    pen.fillStyle = css(primary, 0.4 * view.flash ** 2);
    pen.fillRect(0, 0, brush.width, brush.height);
  }
  if (view.dark > 0) {
    pen.fillStyle = css(BLACK, view.dark);
    pen.fillRect(0, 0, brush.width, brush.height);
  }
};
