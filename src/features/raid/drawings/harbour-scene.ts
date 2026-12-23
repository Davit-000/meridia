import type {
  Drop,
  Gate,
  HarbourView,
  SceneState,
} from '#/features/raid/drawings/harbour-view';

import {DEFENCES} from '#/features/raid/data/defences';
import {
  drawIsland,
  drawRoute,
  drawSea,
  drawSky,
} from '#/features/raid/drawings/harbour-backdrop';
import {
  drawBow,
  drawSpray,
  drawVeil,
} from '#/features/raid/drawings/harbour-boat';
import {
  HarbourBrush,
  clamp,
  noise,
  smooth,
} from '#/features/raid/drawings/harbour-brush';
import {drawBuoys, drawGate} from '#/features/raid/drawings/harbour-gates';
import {
  EYE,
  GAP,
  HALF_OPENING,
  LOOKOUT,
  STOREHOUSE,
  TOWER,
  gateAt,
} from '#/features/raid/drawings/harbour-view';

/** While the boat lies still, about 30 pictures a second are enough. */
const REST_MS = 30;
const TOO_SLOW_MS = 40;

const lookoutBefore = (index: number) => gateAt(index) - GAP - 6;

/** The view as the scene changes it. The brushes only read it. */
type Moving = {
  -readonly [Key in keyof HarbourView]: HarbourView[Key];
} & {gates: Array<Gate>; drops: Array<Drop>};

type Tween = {
  begun: number;
  ms: number;
  step: (share: number) => void;
  done: () => void;
};

/**
 * The harbour at night as the thief sees it from the boat, drawn on a flat
 * canvas. It decides nothing: whoever holds it says which gate opens. Here is
 * what moves and when. How each part looks is in the files beside this one.
 */
export class HarbourScene {
  readonly #canvas: HTMLCanvasElement;
  readonly #brush: HarbourBrush;
  readonly #resize: ResizeObserver;
  readonly #seen: IntersectionObserver;
  readonly #view: Moving;
  #shake = 0;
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
    this.#canvas = canvas;
    this.#brush = new HarbourBrush(canvas);
    this.#view = {
      state: {papers: 'none', cargo: '', shelf: 0, wrecks: []},
      boat: lookoutBefore(before),
      lift: 1,
      speed: 0,
      flash: 0,
      dark: 0,
      still: matchMedia('(prefers-reduced-motion: reduce)').matches,
      gates: DEFENCES.map(() => ({open: 0, alarm: 0, watch: 0, passed: false})),
      drops: [],
    };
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
    this.#view.state = state;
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
    this.#hurry = this.#view.still || this.#closed;
    this.turnBack(before);
  }

  /** The same for the next boat of one attack. Who hurries, still does. */
  turnBack(before: number) {
    this.#view.boat = lookoutBefore(before);
    this.#view.lift = 1;
    this.#view.dark = 0;
    this.#view.flash = 0;
    this.#view.gates.forEach((gate) =>
      Object.assign(gate, {open: 0, alarm: 0, watch: 0, passed: false}),
    );
    this.#ask();
  }

  sailTo(index: number, pace = 1) {
    const from = this.#view.boat;
    const to = gateAt(index) - this.#stopDistance();
    const lift = this.#view.lift;
    return this.#tween((lift ? 2100 : 1250) * pace, (share) => {
      this.#view.boat = from + (to - from) * smooth(share);
      this.#view.lift = lift * (1 - smooth(clamp(share * 1.25)));
      this.#view.speed = Math.sin(share * Math.PI);
    });
  }

  /** The searchlight takes a look. It stays on until the gate decides. */
  async inspect(index: number, pace = 1) {
    this.#view.gates[index]!.watch = 1;
    await this.#tween(520 * pace, () => {});
  }

  open(index: number, pace = 1) {
    const gate = this.#view.gates[index]!;
    gate.passed = true;
    return this.#tween(420 * pace, (share) => {
      gate.open = smooth(share);
      gate.watch = 1 - share;
    });
  }

  /** The gate starts to rise, and comes down in front of the bow. */
  async stop(index: number) {
    const gate = this.#view.gates[index]!;
    await this.#tween(620, (share) => {
      gate.open = 0.2 * smooth(share);
    });
    await this.#tween(130, (share) => {
      gate.open = 0.2 * (1 - share * share);
    });
    gate.alarm = 1;
    if (!this.#hurry) {
      this.#shake = 1;
      this.#view.flash = 1;
      this.#splash();
    }
    const from = this.#view.boat;
    await this.#tween(900, (share) => {
      this.#view.boat = from - 2.4 * smooth(share);
    });
  }

  /** The way is free to the storehouse. */
  async arrive() {
    const from = this.#view.boat;
    const to = STOREHOUSE - 58;
    await this.#tween(1500, (share) => {
      this.#view.boat = from + (to - from) * smooth(share);
      this.#view.lift = smooth(clamp(share * 1.6 - 0.6));
      this.#view.speed = Math.sin(share * Math.PI);
    });
    await this.#tween(1100, () => {});
  }

  /** Night falls over the picture, so that the boat can start again. */
  async leave() {
    await this.#tween(350, (share) => {
      this.#view.dark = share;
    });
  }

  #tween(ms: number, step: Tween['step']) {
    if (this.#hurry) {
      step(1);
      this.#view.speed = 0;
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
    const atRest =
      this.#tweens.length === 0 && this.#shake + this.#view.flash === 0;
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
    if (this.#tweens.length === 0) this.#view.speed = 0;
    this.#shake = Math.max(0, this.#shake - passed / 650);
    this.#view.flash = Math.max(0, this.#view.flash - passed / 900);
    if (this.#brush.width > 0) this.#draw(this.#view.still ? 4000 : now);
    this.#drew = true;
    if (
      this.#moves() ||
      this.#tweens.length > 0 ||
      this.#shake + this.#view.flash > 0
    ) {
      this.#again();
    }
  }

  /** Whether the sea moves by itself. */
  #moves() {
    return !this.#view.still && !this.#tired && this.#visible;
  }

  #fit() {
    const {clientWidth: width, clientHeight: height} = this.#canvas;
    const density = this.#tired
      ? 0.75
      : Math.min(2, window.devicePixelRatio || 1);
    this.#canvas.width = Math.round(width * density);
    this.#canvas.height = Math.round(height * density);
    this.#brush.pen.setTransform(density, 0, 0, density, 0, 0);
    this.#brush.width = width;
    this.#brush.height = height;
    this.#brush.focal = Math.min(height * 1.12, width * 1.2);
    this.#ask();
  }

  /** Near enough to fill the view with the gate, whatever its shape. */
  #stopDistance() {
    const halfSpan = HALF_OPENING + TOWER + 0.4;
    return Math.max(
      15.5,
      (this.#brush.focal * halfSpan) / (this.#brush.width / 2),
    );
  }

  #draw(now: number) {
    const brush = this.#brush;
    const view = this.#view;
    const time = now / 1000;
    const sway = view.still ? 0 : 1;
    const jolt = this.#shake ** 2 * 16;
    brush.middle =
      brush.width / 2 +
      Math.sin(time * 0.7) * 5 * sway +
      Math.sin(now * 0.09) * jolt;
    brush.eye = EYE + (LOOKOUT - EYE) * view.lift;
    brush.horizon =
      brush.height * (0.5 - view.lift * 0.09) +
      Math.sin(time * 1.1) * 4 * sway +
      Math.cos(now * 0.11) * jolt;
    view.drops = view.drops.filter(({born}) => now - born < 1100);

    drawSky(brush, time);
    drawSea(brush, view, time);
    drawIsland(brush, view, time);
    drawRoute(brush, view);
    for (let index = DEFENCES.length - 1; index >= 0; index -= 1) {
      drawBuoys(brush, view, index, time);
      drawGate(brush, view, index, time);
    }
    drawSpray(brush, view, now);
    drawBow(brush, view, time);
    drawVeil(brush, view);
  }

  #splash() {
    const now = performance.now();
    this.#view.drops = Array.from({length: 70}, (_, drop) => ({
      x: (noise(drop + now) - 0.5) * this.#brush.width * 0.62,
      y: this.#brush.height * 0.66,
      vx: (noise(drop + 3) - 0.5) * 260,
      vy: -160 - noise(drop + 11) * 420,
      born: now,
    }));
  }
}
