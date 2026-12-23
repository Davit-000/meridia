import type {Papers} from '#/features/raid/data/attacks';

import {DEFENCES} from '#/features/raid/data/defences';

/** The channel runs along z, away from the boat. One unit is about a metre. */
const GAP = 42;
/** What the page's own words take of the picture at its foot, in pixels. */
const DECK = 84;
const HALF_OPENING = 5.2;
const TOWER = 3.2;
const TOWER_HEIGHT = 10;
const LINTEL = 7.4;
/** The eye of someone in the boat, and of someone who plans from above. */
const EYE = 2.3;
const LOOKOUT = 17;
const STOREHOUSE = GAP * (DEFENCES.length + 1) + 4;
/** It stands on a cliff, so that it can be seen over the gates. */
const STORE_SCALE = 2.6;
const STORE_BASE = 13;
const FAR = 330;

/** While the boat lies still, about 30 pictures a second are enough. */
const REST_MS = 30;
const TOO_SLOW_MS = 40;

const gateAt = (index: number) => GAP * (index + 1);
const lookoutBefore = (index: number) => gateAt(index) - GAP - 6;

type Rgb = readonly [number, number, number];
const COLOURS = [
  'background',
  'foreground',
  'muted',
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
const mix = (from: Rgb, to: Rgb, share: number): Rgb => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
  from[2] + (to[2] - from[2]) * share,
];
const css = ([red, green, blue]: Rgb, alpha = 1) =>
  `rgb(${red.toFixed(0)} ${green.toFixed(0)} ${blue.toFixed(0)} / ${alpha.toFixed(3)})`;
const BLACK: Rgb = [2, 8, 14];

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

/** The same number for the same input, so that the sea stays where it is. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** The height of the island over its shore, in units. */
const ridge = (x: number) =>
  46 * Math.exp(-((x + 30) ** 2) / 900) +
  34 * Math.exp(-((x - 38) ** 2) / 800) +
  17 * Math.exp(-((x - 84) ** 2) / 520) +
  12 * Math.exp(-((x + 82) ** 2) / 500) +
  2.4 * Math.sin(x * 0.27) * Math.exp(-(x ** 2) / 6000);

/** What the picture shows apart from the boat's own way. */
export type SceneState = Readonly<{
  papers: Papers;
  /** What stands on the deck: how many, and of what. */
  cargo: string;
  /** Units of the loot that are in the shop now. */
  shelf: number;
  /** How many earlier attacks ended at each defence. */
  wrecks: ReadonlyArray<number>;
}>;

type Gate = {open: number; alarm: number; watch: number; passed: boolean};
type Drop = {x: number; y: number; vx: number; vy: number; born: number};

type Tween = {
  begun: number;
  ms: number;
  step: (share: number) => void;
  done: () => void;
};

/**
 * The harbour at night as the thief sees it from the boat, drawn on a flat
 * canvas. It decides nothing: whoever holds it says which gate opens.
 */
export class HarbourScene {
  readonly #canvas: HTMLCanvasElement;
  readonly #pen: CanvasRenderingContext2D;
  readonly #palette: Palette;
  readonly #still: boolean;
  readonly #resize: ResizeObserver;
  readonly #seen: IntersectionObserver;
  readonly #gates: Array<Gate> = DEFENCES.map(() => ({
    open: 0,
    alarm: 0,
    watch: 0,
    passed: false,
  }));
  #state: SceneState = {papers: 'none', cargo: '', shelf: 0, wrecks: []};
  #width = 0;
  #height = 0;
  #focal = 0;
  #horizon = 0;
  #middle = 0;
  #boat: number;
  /** 1 on the lookout, 0 in the boat. */
  #lift = 1;
  #eye = LOOKOUT;
  #shake = 0;
  #flash = 0;
  #dark = 0;
  #speed = 0;
  #drops: Array<Drop> = [];
  #tweens: Array<Tween> = [];
  #hurry = false;
  #closed = false;
  #frame = 0;
  #visible = true;
  #asked = false;
  #now = 0;
  #drew = false;
  /** How long a drawn picture has lately kept the page, in milliseconds. */
  #cost = 0;
  /** Set for good once the machine cannot keep up. */
  #tired = false;

  /** `before` is the first defence that the chosen attack meets. */
  constructor(canvas: HTMLCanvasElement, before: number) {
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('This browser draws no canvas');
    this.#canvas = canvas;
    this.#boat = lookoutBefore(before);
    this.#pen = pen;
    const style = getComputedStyle(canvas);
    this.#palette = Object.fromEntries(
      COLOURS.map((name) => [name, rgbOf(style.getPropertyValue(`--${name}`))]),
    ) as Palette;
    this.#still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#resize = new ResizeObserver(() => this.#fit());
    this.#resize.observe(canvas);
    // Nobody pays with their battery for a sea they have scrolled past.
    this.#seen = new IntersectionObserver(([entry]) => {
      this.#visible = entry?.isIntersecting ?? true;
      this.#ask();
    });
    this.#seen.observe(canvas);
    this.#fit();
    // A picture that stands still would keep the names in the wrong letters.
    void document.fonts.ready.then(() => this.#ask());
  }

  close() {
    this.#closed = true;
    cancelAnimationFrame(this.#frame);
    this.#resize.disconnect();
    this.#seen.disconnect();
    this.hurry();
  }

  show(state: SceneState) {
    this.#state = state;
    this.#ask();
  }

  /** Ends every movement now, for a visitor who wants the result. */
  hurry() {
    this.#hurry = true;
    const waiting = this.#tweens;
    this.#tweens = [];
    for (const {step, done} of waiting) {
      step(1);
      done();
    }
    this.#ask();
  }

  /** Back to the lookout before a defence, with every gate shut. */
  reset(before: number) {
    this.#hurry = this.#still || this.#closed;
    this.turnBack(before);
  }

  /** The same for the next boat of one attack. Who hurries, still does. */
  turnBack(before: number) {
    this.#boat = lookoutBefore(before);
    this.#lift = 1;
    this.#dark = 0;
    this.#flash = 0;
    this.#gates.forEach((gate) =>
      Object.assign(gate, {open: 0, alarm: 0, watch: 0, passed: false}),
    );
    this.#ask();
  }

  sailTo(index: number, pace = 1) {
    const from = this.#boat;
    const to = gateAt(index) - this.#stopDistance();
    const lift = this.#lift;
    return this.#tween((lift ? 2100 : 1250) * pace, (share) => {
      this.#boat = from + (to - from) * smooth(share);
      this.#lift = lift * (1 - smooth(clamp(share * 1.25)));
      this.#speed = Math.sin(share * Math.PI);
    });
  }

  /** The searchlight takes a look. It stays on until the gate decides. */
  async inspect(index: number, pace = 1) {
    this.#gates[index]!.watch = 1;
    await this.#tween(520 * pace, () => {});
  }

  open(index: number, pace = 1) {
    const gate = this.#gates[index]!;
    gate.passed = true;
    return this.#tween(420 * pace, (share) => {
      gate.open = smooth(share);
      gate.watch = 1 - share;
    });
  }

  /** The gate starts to rise, and comes down in front of the bow. */
  async stop(index: number) {
    const gate = this.#gates[index]!;
    await this.#tween(620, (share) => {
      gate.open = 0.2 * smooth(share);
    });
    await this.#tween(130, (share) => {
      gate.open = 0.2 * (1 - share * share);
    });
    gate.alarm = 1;
    if (!this.#hurry) {
      this.#shake = 1;
      this.#flash = 1;
      this.#splash();
    }
    const from = this.#boat;
    await this.#tween(900, (share) => {
      this.#boat = from - 2.4 * smooth(share);
    });
  }

  /** The way is free to the storehouse. */
  async arrive() {
    const from = this.#boat;
    const to = STOREHOUSE - 58;
    await this.#tween(1500, (share) => {
      this.#boat = from + (to - from) * smooth(share);
      this.#lift = smooth(clamp(share * 1.6 - 0.6));
      this.#speed = Math.sin(share * Math.PI);
    });
    await this.#tween(1100, () => {});
  }

  /** Night falls over the picture, so that the boat can start again. */
  async leave() {
    await this.#tween(350, (share) => {
      this.#dark = share;
    });
  }

  #tween(ms: number, step: Tween['step']) {
    if (this.#hurry) {
      step(1);
      this.#speed = 0;
      this.#ask();
      return Promise.resolve();
    }
    return new Promise<void>((done) => {
      this.#tweens.push({begun: performance.now(), ms, step, done});
      this.#ask();
    });
  }

  /** Something changed, so that the next picture must not wait. */
  #ask() {
    this.#asked = true;
    this.#again();
  }

  #again() {
    if (this.#closed) return;
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame((now) => this.#turn(now));
  }

  /**
   * The page comes before the sea. A machine that cannot keep up gets fewer
   * dots, and a picture that stands still while the boat does.
   */
  #rest(gap: number) {
    if (!this.#drew || this.#tired || gap > 1000) return;
    this.#cost += (gap - this.#cost) * 0.12;
    if (this.#cost < TOO_SLOW_MS) return;
    this.#tired = true;
    this.#fit();
  }

  #turn(now: number) {
    const gap = now - this.#now;
    const atRest = this.#tweens.length === 0 && this.#shake + this.#flash === 0;
    if (atRest && this.#moves() && !this.#asked && gap < REST_MS) {
      this.#drew = false;
      this.#again();
      return;
    }
    this.#rest(gap);
    this.#asked = false;
    const passed = Math.min(60, gap);
    this.#now = now;
    for (const tween of [...this.#tweens]) {
      const share = clamp((now - tween.begun) / tween.ms);
      tween.step(share);
      if (share < 1) continue;
      this.#tweens.splice(this.#tweens.indexOf(tween), 1);
      tween.done();
    }
    if (this.#tweens.length === 0) this.#speed = 0;
    this.#shake = Math.max(0, this.#shake - passed / 650);
    this.#flash = Math.max(0, this.#flash - passed / 900);
    if (this.#width > 0) this.#draw(this.#still ? 4000 : now);
    this.#drew = true;
    if (
      this.#moves() ||
      this.#tweens.length > 0 ||
      this.#shake + this.#flash > 0
    ) {
      this.#again();
    }
  }

  /** Whether the sea moves by itself. */
  #moves() {
    return !this.#still && !this.#tired && this.#visible;
  }

  #fit() {
    const {clientWidth: width, clientHeight: height} = this.#canvas;
    const density = this.#tired
      ? 0.75
      : Math.min(2, window.devicePixelRatio || 1);
    this.#canvas.width = Math.round(width * density);
    this.#canvas.height = Math.round(height * density);
    this.#pen.setTransform(density, 0, 0, density, 0, 0);
    this.#width = width;
    this.#height = height;
    this.#focal = Math.min(height * 1.12, width * 1.2);
    this.#ask();
  }

  /** Near enough to fill the view with the gate, whatever its shape. */
  #stopDistance() {
    const halfSpan = HALF_OPENING + TOWER + 0.4;
    return Math.max(15.5, (this.#focal * halfSpan) / (this.#width / 2));
  }

  #x(x: number, distance: number) {
    return this.#middle + (this.#focal * x) / distance;
  }

  #y(y: number, distance: number) {
    return this.#horizon - (this.#focal * (y - this.#eye)) / distance;
  }

  #polygon(
    points: ReadonlyArray<readonly [number, number]>,
    fill: string | CanvasGradient,
  ) {
    const pen = this.#pen;
    pen.beginPath();
    points.forEach(([x, y], index) =>
      index ? pen.lineTo(x, y) : pen.moveTo(x, y),
    );
    pen.closePath();
    pen.fillStyle = fill;
    pen.fill();
  }

  #glow(x: number, y: number, radius: number, colour: Rgb, alpha: number) {
    const pen = this.#pen;
    const light = pen.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, css(colour, alpha));
    light.addColorStop(0.25, css(colour, alpha * 0.4));
    light.addColorStop(1, css(colour, 0));
    pen.fillStyle = light;
    pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  #draw(now: number) {
    const time = now / 1000;
    const sway = this.#still ? 0 : 1;
    const jolt = this.#shake ** 2 * 16;
    this.#middle =
      this.#width / 2 +
      Math.sin(time * 0.7) * 5 * sway +
      Math.sin(now * 0.09) * jolt;
    this.#eye = EYE + (LOOKOUT - EYE) * this.#lift;
    this.#horizon =
      this.#height * (0.5 - this.#lift * 0.09) +
      Math.sin(time * 1.1) * 4 * sway +
      Math.cos(now * 0.11) * jolt;

    this.#sky(time);
    this.#sea(time);
    this.#island(time);
    this.#route();
    for (let index = DEFENCES.length - 1; index >= 0; index -= 1) {
      this.#buoys(index, time);
      this.#gate(index, time);
    }
    this.#spray(now);
    this.#bow(time);
    this.#veil();
  }

  #sky(time: number) {
    const {background, foreground, secondary} = this.#palette;
    const pen = this.#pen;
    const sky = pen.createLinearGradient(0, 0, 0, this.#horizon);
    sky.addColorStop(0, css(mix(background, BLACK, 0.55)));
    sky.addColorStop(0.65, css(background));
    sky.addColorStop(1, css(mix(background, secondary, 0.75)));
    pen.fillStyle = sky;
    pen.fillRect(0, 0, this.#width, this.#horizon + 2);
    for (let star = 0; star < 90; star += 1) {
      const y = noise(star + 40) ** 1.4 * this.#horizon * 0.92;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 1.3 + star * 2);
      const size = noise(star + 90) > 0.86 ? 2 : 1.2;
      pen.fillStyle = css(
        foreground,
        (0.18 + noise(star + 7) * 0.55) * twinkle * (1 - y / this.#horizon),
      );
      pen.fillRect(noise(star) * this.#width, y, size, size);
    }
  }

  #island(time: number) {
    const {background, land, contour, foreground, primary} = this.#palette;
    const pen = this.#pen;
    const distance = STOREHOUSE + 40 - this.#boat;
    const haze = mix(background, land, 0.45);
    [1, 0.76, 0.53, 0.31].forEach((share, layer) => {
      const points: Array<readonly [number, number]> = [];
      for (let x = -124; x <= 124; x += 3) {
        points.push([
          this.#x(x * (0.55 + share * 0.45), distance - layer * 3),
          this.#y(ridge(x) * share, distance - layer * 3),
        ]);
      }
      const base = this.#y(-0.4, distance);
      this.#polygon(
        [[points[0]![0], base], ...points, [points.at(-1)![0], base]],
        css(mix(haze, land, layer * 0.34)),
      );
      pen.strokeStyle = css(contour, 0.35 + layer * 0.13);
      pen.lineWidth = Math.max(0.7, this.#focal / distance / 9);
      pen.stroke();
    });

    // The light on the summit, which turns.
    const top = distance;
    const x = this.#x(-30, top);
    const y = this.#y(54, top);
    const unit = this.#focal / top;
    this.#polygon(
      [
        [x - unit * 1.5, this.#y(44, top)],
        [x - unit * 0.8, y],
        [x + unit * 0.8, y],
        [x + unit * 1.5, this.#y(44, top)],
      ],
      css(foreground, 0.8),
    );
    const turn = Math.sin(time * 0.55);
    pen.globalCompositeOperation = 'lighter';
    const reach = this.#width * 0.75;
    const beam = pen.createLinearGradient(x, y, x + turn * reach, y);
    beam.addColorStop(0, css(foreground, 0.1 * Math.abs(turn)));
    beam.addColorStop(1, css(foreground, 0));
    // Several cones in each other, for a light with a soft edge.
    for (const width of [10, 20, 32, 46]) {
      this.#polygon(
        [
          [x, y],
          [x + turn * reach, y - width],
          [x + turn * reach, y + width * 0.7],
        ],
        beam,
      );
    }
    this.#glow(x, y, 14 + unit * 4, foreground, 0.9);
    pen.globalCompositeOperation = 'source-over';

    this.#storehouse(primary);
  }

  /** What the thief came for, lit so that it can be seen from the sea. */
  #storehouse(primary: Rgb) {
    const {background, land, contour, foreground} = this.#palette;
    const pen = this.#pen;
    const distance = STOREHOUSE - this.#boat;
    if (distance < 2) return;
    const unit = (this.#focal * STORE_SCALE) / distance;
    const high = (y: number) => this.#y(STORE_BASE + y * STORE_SCALE, distance);
    const left = this.#middle - unit * 7;
    const right = this.#middle + unit * 7;
    const floor = high(0);
    const eaves = high(6);
    // The cliff, with the steps up from the water.
    const quay = this.#y(-0.5, distance);
    this.#polygon(
      [
        [left - unit * 7, quay],
        [left - unit * 3.4, this.#y(STORE_BASE * 0.6, distance)],
        [left - unit * 2, floor],
        [right + unit * 2, floor],
        [right + unit * 4, this.#y(STORE_BASE * 0.5, distance)],
        [right + unit * 8, quay],
      ],
      css(mix(land, background, 0.3)),
    );
    pen.fillStyle = css(contour, 0.8);
    for (let step = 0; step < 10; step += 1) {
      const y = floor + ((quay - floor) * step) / 10;
      const half = unit * (0.9 + step * 0.14);
      pen.fillRect(this.#middle - half, y, half * 2, (quay - floor) / 20);
    }
    pen.globalCompositeOperation = 'lighter';
    this.#glow(this.#middle, high(3), unit * 15, primary, 0.42);
    pen.globalCompositeOperation = 'source-over';
    pen.fillStyle = css(mix(land, contour, 0.35));
    pen.fillRect(left, eaves, right - left, floor - eaves);
    this.#polygon(
      [
        [left - unit * 0.8, eaves],
        [this.#middle, high(9.4)],
        [right + unit * 0.8, eaves],
      ],
      css(mix(land, background, 0.35)),
    );
    // The open door, with what is on the shelf now.
    const sill = high(0.9);
    const lintel = high(5.1);
    pen.fillStyle = css(mix(foreground, contour, 0.35));
    pen.fillRect(this.#middle - unit * 5, lintel, unit * 10, sill - lintel);
    const {shelf} = this.#state;
    for (let item = 0; item < shelf; item += 1) {
      const x = this.#middle + (item - (shelf - 1) / 2) * 2.9 * unit;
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
  }

  #sea(time: number) {
    const {background, secondary, river, foreground} = this.#palette;
    const pen = this.#pen;
    const sea = pen.createLinearGradient(0, this.#horizon, 0, this.#height);
    const near = clamp(this.#boat / STOREHOUSE);
    sea.addColorStop(0, css(mix(secondary, river, 0.12 + near * 0.2)));
    sea.addColorStop(0.18, css(mix(background, secondary, 0.62 + near * 0.3)));
    sea.addColorStop(1, css(mix(background, BLACK, 0.35)));
    pen.fillStyle = sea;
    pen.fillRect(
      0,
      this.#horizon,
      this.#width,
      this.#height - this.#horizon + 1,
    );

    const first = Math.ceil((this.#boat + 3.5) / 1.8);
    pen.lineCap = 'round';
    for (let row = first + 62; row >= first; row -= 1) {
      const distance = row * 1.8 - this.#boat;
      const fade = clamp(1.1 - distance / 105);
      pen.strokeStyle = css(mix(river, foreground, 0.25), 0.36 * fade);
      pen.lineWidth = Math.min(2.6, 0.5 + 16 / distance);
      const half = (this.#width / 2 / this.#focal) * distance + 2;
      pen.beginPath();
      for (let wave = 0; wave < 7; wave += 1) {
        const seed = row * 13 + wave;
        const x = (noise(seed) * 2 - 1) * half + Math.sin(time * 0.6 + seed);
        const y = 0.12 * Math.sin(time * 1.6 + seed);
        const long = 0.5 + noise(seed + 5) * 1.5;
        pen.moveTo(this.#x(x - long, distance), this.#y(y, distance));
        pen.quadraticCurveTo(
          this.#x(x, distance),
          this.#y(y + 0.22, distance),
          this.#x(x + long, distance),
          this.#y(y, distance),
        );
      }
      pen.stroke();
    }

    // The soundings of a chart, which fall towards the shore.
    pen.textAlign = 'center';
    const mark = Math.ceil((this.#boat + 6) / 11);
    for (let at = mark + 7; at >= mark; at -= 1) {
      const distance = at * 11 - this.#boat;
      const size = (this.#focal * 1.15) / distance;
      const depth = Math.max(2, Math.round(44 - at * 1.25 + noise(at) * 5));
      const x = (noise(at + 3) > 0.5 ? 1 : -1) * (7.5 + noise(at + 9) * 7);
      pen.font = `italic 500 ${size.toFixed(1)}px "Archivo Variable", sans-serif`;
      pen.fillStyle = css(foreground, 0.34 * clamp(1.15 - distance / 80));
      pen.fillText(String(depth), this.#x(x, distance), this.#y(0, distance));
    }
  }

  /** The course to the storehouse, as a plotter draws it. */
  #route() {
    const {primary} = this.#palette;
    const first = Math.ceil((this.#boat + 5) / 5);
    for (let dash = first; dash * 5 < STOREHOUSE - 4; dash += 1) {
      const from = dash * 5 - this.#boat;
      const to = from + 2.6;
      this.#polygon(
        [
          [this.#x(-0.14, from), this.#y(0, from)],
          [this.#x(0.14, from), this.#y(0, from)],
          [this.#x(0.14, to), this.#y(0, to)],
          [this.#x(-0.14, to), this.#y(0, to)],
        ],
        css(primary, 0.75 * clamp(1.2 - from / 170)),
      );
    }
  }

  #buoys(index: number, time: number) {
    const {foreground, primary, river, border} = this.#palette;
    const pen = this.#pen;
    for (const share of [0.32, 0.66]) {
      const distance = gateAt(index) - GAP * share - this.#boat;
      if (distance < 1.2 || distance > FAR) continue;
      const unit = this.#focal / distance;
      const seen = clamp(1.25 - distance / 130);
      for (const side of [-1, 1]) {
        const bob = 0.14 * Math.sin(time * 1.7 + index * 3 + side + share * 9);
        const x = this.#x(side * 6.4, distance);
        const water = this.#y(bob, distance);
        const top = this.#y(1.7 + bob, distance);
        const colour = side < 0 ? primary : river;
        this.#polygon(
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
        this.#glow(x, top, unit * 1.7, colour, 0.75 * blink * seen);
        pen.globalCompositeOperation = 'source-over';
        pen.fillStyle = css(foreground, blink * seen);
        pen.fillRect(x - unit * 0.1, top - unit * 0.1, unit * 0.2, unit * 0.2);
      }
    }
  }

  #gate(index: number, time: number) {
    const {background, land, contour, foreground, border, primary, river} =
      this.#palette;
    const pen = this.#pen;
    const distance = gateAt(index) - this.#boat;
    if (distance < 0.7 || distance > FAR) return;
    const gate = this.#gates[index]!;
    const unit = this.#focal / distance;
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
      const x = this.#x(bar * 1.12, distance);
      pen.moveTo(x, this.#y(foot, distance));
      pen.lineTo(x, this.#y(LINTEL + 0.2, distance));
    }
    for (let rung = foot + 0.8; rung < LINTEL; rung += 1.35) {
      const y = this.#y(rung, distance);
      pen.moveTo(this.#x(-HALF_OPENING, distance), y);
      pen.lineTo(this.#x(HALF_OPENING, distance), y);
    }
    pen.stroke();
    if (gate.alarm > 0) {
      pen.globalCompositeOperation = 'lighter';
      const pulse = 0.2 + 0.1 * Math.sin(time * 5);
      this.#glow(
        this.#middle,
        this.#y(3, distance),
        unit * 9,
        primary,
        pulse * gate.alarm,
      );
      pen.globalCompositeOperation = 'source-over';
    }

    for (const side of [-1, 1]) {
      const inner = side * HALF_OPENING;
      this.#polygon(
        [
          [this.#x(inner, distance), this.#y(-0.6, distance)],
          [this.#x(inner, distance), this.#y(TOWER_HEIGHT, distance)],
          [this.#x(inner, back), this.#y(TOWER_HEIGHT, back)],
          [this.#x(inner, back), this.#y(-0.6, back)],
        ],
        shade(mix(land, background, 0.45)),
      );
      pen.strokeStyle = css(mix(land, background, 0.75), 0.8 * seen);
      pen.lineWidth = Math.min(3, Math.max(0.5, unit * 0.05));
      pen.beginPath();
      for (let course = 0; course < 9; course += 1) {
        const y = course * 1.12 + 0.4;
        pen.moveTo(this.#x(inner, distance), this.#y(y, distance));
        pen.lineTo(this.#x(inner, back), this.#y(y, back));
        const joint = distance + (course % 2 ? 1.6 : 3.2);
        pen.moveTo(this.#x(inner, joint), this.#y(y, joint));
        pen.lineTo(this.#x(inner, joint), this.#y(y + 1.12, joint));
      }
      pen.stroke();
      if (this.#eye > TOWER_HEIGHT) {
        this.#polygon(
          [
            [this.#x(inner, distance), this.#y(TOWER_HEIGHT, distance)],
            [this.#x(side * outer, distance), this.#y(TOWER_HEIGHT, distance)],
            [this.#x(side * outer, back), this.#y(TOWER_HEIGHT, back)],
            [this.#x(inner, back), this.#y(TOWER_HEIGHT, back)],
          ],
          shade(mix(land, contour, 0.62)),
        );
      }
      const x = this.#x(Math.min(inner, side * outer), distance);
      const top = this.#y(TOWER_HEIGHT, distance);
      const wall = unit * TOWER;
      const foundation = this.#y(-0.6, distance);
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
        const y = this.#y(course * 1.12 + 0.4, distance);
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
        this.#y(6.6, distance),
        unit * 0.36,
        unit * 1.4,
      );
      this.#lamp(gate, side, distance, seen, time);
    }

    // The lintel carries the name of the check.
    const high = this.#y(TOWER_HEIGHT - 0.7, distance);
    const low = this.#y(LINTEL, distance);
    if (this.#eye > TOWER_HEIGHT) {
      const behind = this.#y(TOWER_HEIGHT - 0.7, back);
      this.#polygon(
        [
          [this.#x(-HALF_OPENING, distance), high],
          [this.#x(HALF_OPENING, distance), high],
          [this.#x(HALF_OPENING, back), behind],
          [this.#x(-HALF_OPENING, back), behind],
        ],
        shade(mix(land, contour, 0.7)),
      );
    }
    pen.fillStyle = shade(mix(land, contour, 0.42));
    pen.fillRect(
      this.#x(-HALF_OPENING, distance),
      high,
      unit * HALF_OPENING * 2,
      low - high,
    );
    pen.strokeStyle = css(gate.alarm ? primary : contour, seen);
    pen.lineWidth = Math.max(0.6, unit * 0.09);
    pen.strokeRect(
      this.#x(-HALF_OPENING, distance),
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
        this.#middle,
        (high + low) / 2 + unit * 0.05,
      );
      pen.textBaseline = 'alphabetic';
    }
    this.#wrecks(index, distance, unit, time);
  }

  #lamp(
    gate: Gate,
    side: number,
    distance: number,
    seen: number,
    time: number,
  ) {
    const {contour, foreground, primary, river} = this.#palette;
    const pen = this.#pen;
    const unit = this.#focal / distance;
    const x = this.#x(side * (HALF_OPENING + TOWER / 2), distance);
    const y = this.#y(TOWER_HEIGHT + 1.3, distance);
    const calm = gate.passed ? river : mix(contour, foreground, 0.45);
    const colour = mix(calm, primary, gate.alarm);
    pen.globalCompositeOperation = 'lighter';
    this.#glow(x, y, unit * (2.4 + gate.alarm * 2), colour, 0.85 * seen);
    // Its light on the water.
    const water = this.#y(0, distance);
    const shine = pen.createLinearGradient(0, water, 0, water + unit * 7);
    shine.addColorStop(0, css(colour, 0.26 * seen));
    shine.addColorStop(1, css(colour, 0));
    pen.fillStyle = shine;
    pen.fillRect(x - unit * 0.5, water, unit, unit * 7);

    const watch = Math.max(gate.watch, gate.alarm);
    if (watch > 0) {
      const search = Math.sin(time * 3.4 + side) * this.#width * 0.2;
      const aim = this.#middle + search * (1 - gate.alarm);
      const floor = this.#height * 0.93;
      const spread = this.#width * 0.13;
      const light = pen.createLinearGradient(x, y, aim, floor);
      light.addColorStop(0, css(mix(foreground, primary, gate.alarm), 0.6));
      light.addColorStop(1, css(mix(foreground, primary, gate.alarm), 0.07));
      this.#polygon(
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
  }

  /** What is left of the visitor's earlier boats. */
  #wrecks(index: number, distance: number, unit: number, time: number) {
    const {primary, background, contour} = this.#palette;
    const pen = this.#pen;
    const count = Math.min(3, this.#state.wrecks[index] ?? 0);
    for (let wreck = 0; wreck < count; wreck += 1) {
      const side = wreck % 2 ? 1 : -1;
      const bob = 0.1 * Math.sin(time * 1.4 + wreck * 2);
      const x = this.#x(side * (3.4 - wreck * 0.5), distance);
      const water = this.#y(bob, distance);
      this.#polygon(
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
      this.#polygon(
        [
          [x + unit * 0.3, mast],
          [x + unit * 1.6, mast + unit * 0.42 + wave],
          [x + unit * 0.24, mast + unit * 0.9],
        ],
        css(primary),
      );
    }
  }

  #splash() {
    const now = performance.now();
    this.#drops = Array.from({length: 70}, (_, drop) => ({
      x: (noise(drop + now) - 0.5) * this.#width * 0.62,
      y: this.#height * 0.66,
      vx: (noise(drop + 3) - 0.5) * 260,
      vy: -160 - noise(drop + 11) * 420,
      born: now,
    }));
  }

  #spray(now: number) {
    const {foreground, river} = this.#palette;
    const pen = this.#pen;
    this.#drops = this.#drops.filter(({born}) => now - born < 1100);
    for (const {x, y, vx, vy, born} of this.#drops) {
      const age = Math.max(0, now - born) / 1000;
      pen.fillStyle = css(mix(river, foreground, 0.6), 0.85 * (1 - age / 1.1));
      const size = 3.4 - age * 2;
      pen.fillRect(
        this.#middle + x + vx * age,
        y + vy * age + 620 * age * age,
        size,
        size * 1.5,
      );
    }
  }

  /** The bow of the thief's own boat, with what is on board. */
  #bow(time: number) {
    const {background, land, contour, foreground, primary} = this.#palette;
    const pen = this.#pen;
    const {papers, cargo} = this.#state;
    const roll = this.#still ? 0 : Math.sin(time * 1.1 + 0.5) * 0.012;
    const half = Math.min(this.#width * 0.44, 330);
    const tall = Math.min(this.#height * 0.31, half * 0.72);
    pen.save();
    pen.translate(
      this.#width / 2,
      this.#height - DECK - this.#speed * 7 + this.#lift * tall * 2.4,
    );
    pen.rotate(roll);
    const hull = (inset: number) => {
      pen.beginPath();
      pen.moveTo(-half * 1.5 * inset, 120);
      pen.quadraticCurveTo(-half * 1.12 * inset, 30, -half * inset, 0);
      pen.quadraticCurveTo(
        -half * 0.66 * inset,
        -tall * 0.72,
        0,
        -tall * inset,
      );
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
    const flicker = this.#still ? 1 : 0.92 + 0.08 * Math.sin(time * 11);
    this.#glow(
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

    if (cargo) this.#crate(half, tall, cargo);
    if (papers !== 'none') this.#paper(half, tall, papers, primary);
    pen.restore();
  }

  #crate(half: number, tall: number, cargo: string) {
    const {background, contour, land} = this.#palette;
    const pen = this.#pen;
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
  }

  #paper(half: number, tall: number, papers: Papers, primary: Rgb) {
    const {foreground, background, river} = this.#palette;
    const pen = this.#pen;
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
  }

  #veil() {
    const {primary} = this.#palette;
    const pen = this.#pen;
    if (this.#flash > 0) {
      pen.fillStyle = css(primary, 0.4 * this.#flash ** 2);
      pen.fillRect(0, 0, this.#width, this.#height);
    }
    if (this.#dark > 0) {
      pen.fillStyle = css(BLACK, this.#dark);
      pen.fillRect(0, 0, this.#width, this.#height);
    }
  }
}
