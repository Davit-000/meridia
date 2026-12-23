import {LOOKOUT} from '#/features/raid/drawings/harbour-view';

export type Rgb = readonly [number, number, number];
const COLOURS = [
  'background',
  'foreground',
  'secondary',
  'border',
  'land',
  'contour',
  'river',
  'primary',
] as const;
type Palette = Record<(typeof COLOURS)[number], Rgb>;

const rgbOf = (hex: string): Rgb => {
  const value = Number.parseInt(hex.trim().slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};
export const mix = (from: Rgb, to: Rgb, share: number): Rgb => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share,
];
export const css = ([red, green, blue]: Rgb, alpha = 1) =>
  `rgb(${red.toFixed(0)} ${green.toFixed(0)} ${blue.toFixed(0)} / ${alpha.toFixed(3)})`;
export const BLACK: Rgb = [2, 8, 14];

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (value: number) => value * value * (3 - 2 * value);

/** The same number for the same input, so that the sea stays where it is. */
export const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** Draws on the canvas in the units of the channel, as the eye sees them. */
export class HarbourBrush {
  readonly pen: CanvasRenderingContext2D;
  readonly palette: Palette;
  width = 0;
  height = 0;
  focal = 0;
  horizon = 0;
  middle = 0;
  eye = LOOKOUT;

  constructor(canvas: HTMLCanvasElement) {
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('This browser draws no canvas');
    this.pen = pen;
    const style = getComputedStyle(canvas);
    this.palette = Object.fromEntries(
      COLOURS.map((name) => [name, rgbOf(style.getPropertyValue(`--${name}`))]),
    ) as Palette;
  }

  x(x: number, distance: number) {
    return this.middle + (this.focal * x) / distance;
  }

  y(y: number, distance: number) {
    return this.horizon - (this.focal * (y - this.eye)) / distance;
  }

  polygon(
    points: ReadonlyArray<readonly [number, number]>,
    fill: string | CanvasGradient,
  ) {
    const pen = this.pen;
    pen.beginPath();
    points.forEach(([x, y], index) =>
      index ? pen.lineTo(x, y) : pen.moveTo(x, y),
    );
    pen.closePath();
    pen.fillStyle = fill;
    pen.fill();
  }

  glow(x: number, y: number, radius: number, colour: Rgb, alpha: number) {
    const pen = this.pen;
    const light = pen.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, css(colour, alpha));
    light.addColorStop(0.25, css(colour, alpha * 0.4));
    light.addColorStop(1, css(colour, 0));
    pen.fillStyle = light;
    pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}
