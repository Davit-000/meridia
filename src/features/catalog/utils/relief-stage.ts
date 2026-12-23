import type {Mark} from '#/features/catalog/data/chart-marks';
import type {ChartScene} from '#/features/catalog/utils/chart-scene';
import type {ChartView} from '#/features/catalog/utils/relief-camera';

import {MARKS} from '#/features/catalog/data/chart-marks';
import {PLAIN_SCENE} from '#/features/catalog/utils/chart-scene';
import {heightAt} from '#/features/catalog/utils/relief';
import {FLAT, MIDDLE, project} from '#/features/catalog/utils/relief-camera';
import {createReliefRenderer} from '#/features/catalog/utils/relief-renderer';

type Spot = {x: number; y: number; z: number};

const PIN = 26;
const GUIDE_HEIGHT = 34;
/** The guide comes in from the sea. */
const HARBOUR = {x: 150, y: 330};
const TILT = 0.68;
/** Without a graphics chip, one picture takes longer and holds up the page. */
const TOO_SLOW_MS = 40;

/** Moves a number to its target and slows down before it, at any frame rate. */
class Eased {
  value: number;
  target: number;
  private speed = 0;

  constructor(
    value: number,
    /** Seconds it takes, about. */
    private readonly seconds: number,
  ) {
    this.value = value;
    this.target = value;
  }

  jump(to = this.target) {
    this.value = this.target = to;
    this.speed = 0;
  }

  step(delta: number) {
    const pull = 2 / this.seconds;
    const x = pull * delta;
    const slow = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const away = this.value - this.target;
    const push = (this.speed + pull * away) * delta;
    this.speed = (this.speed - pull * push) * slow;
    this.value = this.target + (away + push) * slow;
  }
}

const places = new Map(
  MARKS.map(({slug, x, y}) => [slug, {x, y, z: heightAt(x, y)}] as const),
);

/** The chart rises off the page once. Later it is found as it was left. */
let hasRisen = false;

/**
 * Turns the printed chart into an island. The marks stay the links that they
 * are, and the stage moves them to where the island has them. A browser that
 * has no WebGL 2, or draws too slowly, keeps the printed chart.
 */
export const openReliefStage = (chart: HTMLElement, still: boolean) => {
  const canvas = chart.querySelector('canvas')!;
  const svg = chart.querySelector('svg')!;
  const part = (name: string) =>
    chart.querySelector<HTMLElement>(`[data-part="${name}"]`);
  const renderer = createReliefRenderer(canvas);
  if (!renderer) return null;

  let scene = PLAIN_SCENE;
  let frame = 0;
  let last = 0;
  let time = 0;
  let seen = true;
  let begun: number | undefined;
  let turned = 0;
  let unit = 1;
  let rightEdge = 720;
  const names = new Map<
    string,
    Pick<Mark, 'slug' | 'side'> & {
      mark: SVGElement;
      text: SVGTextElement;
      width: number;
    }
  >();
  let detail = 1;
  let frameWindow = {left: 0, top: 0, width: 720, height: 540};

  const from = hasRisen || still ? {...FLAT, tilt: TILT, relief: 1} : FLAT;
  const camera = {
    x: new Eased(MIDDLE.x, 1.1),
    y: new Eased(MIDDLE.y, 1.1),
    zoom: new Eased(1, 1.1),
    yaw: new Eased(0, 1.4),
    tilt: new Eased(from.tilt, 1.7),
    relief: new Eased(from.relief, 2),
  };
  const fog = new Eased(0, 0.9);
  const guide = {
    x: new Eased(HARBOUR.x, 0.45),
    y: new Eased(HARBOUR.y, 0.45),
    z: new Eased(GUIDE_HEIGHT, 0.4),
    strength: new Eased(0, 0.4),
  };
  const lights = new Map(MARKS.map(({slug}) => [slug, new Eased(0, 0.5)]));
  const pins = new Map(MARKS.map(({slug}) => [slug, new Eased(0, 0.6)]));
  const all = [
    ...Object.values(camera),
    fog,
    ...Object.values(guide),
    ...lights.values(),
    ...pins.values(),
  ];
  const trail: Array<Spot> = [];
  const ping = {since: 0, on: false};

  const aim = () => {
    const narrow = chart.clientWidth < 600;
    const target = scene.guide?.slug ? places.get(scene.guide.slug) : undefined;
    const goTo = (x: number, y: number, share: number, zoom: number) => {
      // A narrow page has no room beside the island to move it into.
      const moved = narrow ? share * 0.3 : share;
      camera.x.target = MIDDLE.x + (x - MIDDLE.x) * moved;
      camera.y.target = MIDDLE.y + (y - MIDDLE.y) * moved;
      camera.zoom.target = narrow ? 0.9 + (zoom - 1) * 0.3 : zoom;
    };
    if (scene.guide) {
      if (target) {
        guide.x.target = target.x;
        guide.y.target = target.y;
        guide.z.target = target.z + GUIDE_HEIGHT;
      }
      goTo(
        guide.x.target,
        guide.y.target,
        scene.guide.close ? 0.7 : 0.3,
        scene.guide.close ? 1.28 : 1.14,
      );
    } else if (scene.route.length > 0) {
      const count = scene.route.length;
      const sum = (axis: 'x' | 'y') =>
        scene.route.reduce((total, mark) => total + mark[axis], 0) / count;
      goTo(sum('x'), sum('y'), 0.45, 1.2);
    } else {
      goTo(MIDDLE.x, MIDDLE.y, 0, 1.1);
    }
    if (begun !== undefined) {
      camera.tilt.target = TILT;
      camera.relief.target = 1;
    }
    guide.strength.target = scene.guide ? 1 : 0;
    // Once the route is there, the rest of the island comes back a little.
    fog.target = scene.fog ? (scene.guide ? 1 : 0.8) : 0;
    lights.forEach((light, slug) => {
      light.target = scene.lit.has(slug) ? 1 : 0;
    });
    pins.forEach((pin, slug) => {
      pin.target = scene.raised.has(slug) ? 1 : 0;
    });
  };

  /**
   * Keeps the names readable: one that would leave the page changes its side,
   * and one that would cover a more important name goes.
   */
  const arrangeNames = (
    draw: (spot: Spot) => {x: number; y: number},
    topOf: (slug: string) => Spot,
  ) => {
    const rank = (slug: string) => {
      if (scene.raised.has(slug)) return 2;
      return scene.lit.has(slug) || scene.guide?.slug === slug ? 1 : 0;
    };
    const kept: Array<{left: number; right: number; y: number}> = [];
    [...names.values()]
      .sort((a, b) => rank(b.slug) - rank(a.slug))
      .forEach(({slug, side, mark, text, width}) => {
        const {x, y: middle} = draw(topOf(slug));
        const flips = side === 'right' && x + 14 + width > rightEdge;
        if (side === 'right') {
          text.setAttribute('x', flips ? '-12' : '12');
          text.setAttribute('text-anchor', flips ? 'end' : 'start');
        }
        const y = side === 'below' ? middle + 22 : middle;
        const left =
          side === 'below'
            ? x - 14
            : side === 'left' || flips
              ? x - 12 - width
              : x + 12;
        const crowded = kept.some(
          (box) =>
            Math.abs(box.y - y) < 14 &&
            left < box.right + 2 &&
            left + width > box.left - 2,
        );
        mark.toggleAttribute('data-crowded', crowded);
        if (!crowded) kept.push({left, right: left + width, y});
      });
  };

  const viewNow = (): ChartView => ({
    x: camera.x.value,
    y: camera.y.value,
    zoom: camera.zoom.value,
    yaw: camera.yaw.value,
    tilt: camera.tilt.value,
    relief: camera.relief.value,
  });

  const show = () => {
    const view = viewNow();
    const draw = ({x, y, z}: Spot) => project(view, x, y, z);
    const path = (spots: ReadonlyArray<Spot>) =>
      spots
        .map((spot, index) => {
          const {x, y} = draw(spot);
          return `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join('');
    const topOf = (slug: string) => {
      const place = places.get(slug)!;
      return {...place, z: place.z + PIN * pins.get(slug)!.value};
    };

    const sway =
      scene.guide && !scene.guide.slug
        ? {x: 16 * Math.cos(time * 1.9), y: 10 * Math.sin(time * 1.9)}
        : {x: 0, y: 0};
    const own: Spot = {
      x: guide.x.value + sway.x,
      y: guide.y.value + sway.y,
      z: guide.z.value + (still ? 0 : 3 * Math.sin(time * 3)),
    };
    const since = time - ping.since;
    renderer.draw({
      view,
      window: frameWindow,
      time,
      fog: fog.value,
      lights: [
        ...MARKS.map(({slug, x, y}) => ({
          x,
          y,
          strength: lights.get(slug)!.value,
        })),
        {x: own.x, y: own.y, strength: guide.strength.value * 0.8},
      ],
      ping: {
        x: own.x,
        y: own.y,
        radius: since * 210,
        strength: ping.on && !still ? Math.max(0, 1 - since / 1.5) : 0,
      },
    });

    chart.querySelectorAll<SVGElement>('[data-mark]').forEach((mark) => {
      const {x, y} = draw(topOf(mark.dataset.mark!));
      mark.setAttribute('transform', `translate(${x} ${y})`);
    });
    arrangeNames(draw, topOf);
    chart.querySelectorAll<SVGElement>('[data-at]').forEach((thing) => {
      const [x = 0, y = 0] = thing.dataset.at!.split(' ').map(Number);
      const drawn = draw({x, y, z: 0});
      thing.setAttribute('transform', `translate(${drawn.x} ${drawn.y})`);
      // Further west, the page has its text.
      thing.style.opacity = drawn.x < 24 ? '0' : '';
    });
    part('stems')?.setAttribute(
      'd',
      MARKS.filter(({slug}) => pins.get(slug)!.value > 0.02)
        .map(({slug}) => path([places.get(slug)!, topOf(slug)]))
        .join(''),
    );
    chart.querySelectorAll<SVGElement>('[data-leg]').forEach((leg) => {
      const [first = '', second = ''] = leg.dataset.leg!.split(' ');
      const [a, b] = [topOf(first), topOf(second)];
      const rise = 26 + Math.hypot(b.x - a.x, b.y - a.y) * 0.2;
      const spots = Array.from({length: 25}, (_, index) => {
        const t = index / 24;
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: a.z + (b.z - a.z) * t + rise * Math.sin(Math.PI * t),
        };
      });
      leg.setAttribute('d', path(spots));
    });

    trail.unshift(own);
    trail.length = Math.min(trail.length, 26);
    const light = draw(own);
    part('guide')?.setAttribute(
      'transform',
      `translate(${light.x} ${light.y})`,
    );
    part('trail')?.setAttribute('d', path(trail));
    part('beam')?.setAttribute(
      'd',
      path([own, {...own, z: heightAt(own.x, own.y)}]),
    );
    const note = part('note');
    if (note) {
      const left = svg.getBoundingClientRect().left;
      const inside = left - chart.getBoundingClientRect().left;
      const half = note.offsetWidth / 2 + 4;
      const x = Math.min(
        chart.clientWidth - half,
        Math.max(half, inside + light.x * unit),
      );
      const y = Math.max(note.offsetHeight + 4, light.y * unit - 22);
      note.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  };

  const measure = () => {
    const paper = svg.getBoundingClientRect();
    const sheet = canvas.getBoundingClientRect();
    if (paper.width === 0) return;
    unit = paper.width / 720;
    frameWindow = {
      left: (sheet.left - paper.left) / unit,
      top: (sheet.top - paper.top) / unit,
      width: sheet.width / unit,
      height: sheet.height / unit,
    };
    const page = chart.getBoundingClientRect();
    const beside = chart.clientWidth < 600 ? 0 : 32;
    rightEdge = (page.right + beside - paper.left) / unit;
    names.clear();
    for (const {slug, side} of MARKS) {
      const mark = chart.querySelector<SVGElement>(`[data-mark="${slug}"]`);
      const text = mark?.querySelector('text');
      if (!mark || !text) continue;
      const width = text.getComputedTextLength();
      names.set(slug, {slug, side, mark, text, width});
    }
    const sharp = Math.min(window.devicePixelRatio, 2) * detail;
    canvas.width = Math.round(sheet.width * sharp);
    canvas.height = Math.round(sheet.height * sharp);
  };

  let odd = false;
  let slow = 0;
  /** Fewer pixels for a graphics chip that cannot keep up. */
  const spare = (delta: number) => {
    slow = delta > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 24 || detail <= 0.4) return;
    slow = 0;
    detail *= 0.7;
    measure();
  };
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const delta = Math.min(0.05, (now - last) / 1000);
    // At rest, half the frames are enough for the waves.
    odd = !odd;
    if (odd && !scene.guide && now - (begun ?? now) > 4000 && delta < 0.03) {
      return;
    }
    last = now;
    time += delta;
    if (scene.guide) spare(delta);
    if (scene.guide?.searching && time - ping.since > 1.5) {
      ping.since = time;
      ping.on = true;
    } else if (!scene.guide?.searching && time - ping.since > 1.5) {
      ping.on = false;
    }
    camera.yaw.target = turned + 0.13 * Math.sin(time * 0.22);
    all.forEach((value) => value.step(delta));
    show();
  };

  const showStill = () => {
    all.forEach((value) => value.jump());
    trail.length = 0;
    show();
  };
  const refresh = () => {
    if (!still) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(showStill);
  };

  const wake = () => {
    if (still) return;
    cancelAnimationFrame(frame);
    if (!seen || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  measure();
  renderer.readTheme();
  aim();
  show();
  renderer.finish();
  const timeOnce = () => {
    const started = performance.now();
    show();
    renderer.finish();
    return performance.now() - started;
  };
  let cost = timeOnce();
  if (still && cost > TOO_SLOW_MS) {
    // A picture now and then may take longer, but not much.
    detail = 0.5;
    measure();
    cost = timeOnce() / 4;
  }
  if (cost > TOO_SLOW_MS) {
    renderer.release();
    return null;
  }
  chart.dataset.relief = 'on';
  // The printed chart fades first. Then the island comes out of it.
  const rise = setTimeout(
    () => {
      begun = performance.now();
      hasRisen = true;
      aim();
      refresh();
    },
    from === FLAT ? 500 : 0,
  );
  wake();

  const sizes = new ResizeObserver(() => {
    measure();
    show();
  });
  sizes.observe(chart);
  const views = new IntersectionObserver(([entry]) => {
    seen = entry?.isIntersecting ?? true;
    wake();
  });
  views.observe(chart);
  const themes = new MutationObserver(() => {
    renderer.readTheme();
    show();
  });
  themes.observe(document.documentElement, {attributeFilter: ['class']});
  document.addEventListener('visibilitychange', wake);

  const drag = (event: PointerEvent) => {
    // A finger scrolls the page. Only a mouse turns the island.
    if (event.pointerType !== 'mouse' || event.buttons !== 1) return;
    turned = Math.min(0.9, Math.max(-0.9, turned - event.movementX * 0.004));
    camera.yaw.target = turned;
    refresh();
  };
  chart.addEventListener('pointermove', drag);

  return {
    show: (next: ChartScene) => {
      if (next.guide && !scene.guide) {
        guide.x.jump(HARBOUR.x);
        guide.y.jump(HARBOUR.y);
        guide.z.jump(GUIDE_HEIGHT);
        trail.length = 0;
      }
      scene = next;
      aim();
      refresh();
    },
    close: () => {
      clearTimeout(rise);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      themes.disconnect();
      document.removeEventListener('visibilitychange', wake);
      chart.removeEventListener('pointermove', drag);
      delete chart.dataset.relief;
      renderer.release();
    },
  };
};
