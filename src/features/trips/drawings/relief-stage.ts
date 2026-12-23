import type {RealTrip} from '#/features/trips/data/trips';
import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {ChartView} from '#/features/trips/drawings/relief-camera';
import type {Terrain} from '#/features/trips/drawings/terrain';

import {FLAT, MIDDLE, project} from '#/features/trips/drawings/relief-camera';
import {createReliefRenderer} from '#/features/trips/drawings/relief-renderer';
import {pointAt} from '#/features/trips/utils/trip-stops';

type Spot = {x: number; y: number; z: number};

const TILT = 0.92;
const LIGHT_HEIGHT = 16;
const FLAG_HEIGHT = 20;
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

/**
 * Raises the printed map of a trip to its real relief, and moves what lies on
 * it: the stops stay the elements that the page made. A browser that has no
 * WebGL 2, or draws too slowly, keeps the printed map.
 */
export const openReliefStage = (
  map: HTMLElement,
  trip: RealTrip,
  terrain: Terrain,
  still: boolean,
) => {
  const canvas = map.querySelector('canvas')!;
  const svg = map.querySelector('svg')!;
  const part = (name: string) =>
    map.querySelector<HTMLElement>(`[data-part="${name}"]`);
  const renderer = createReliefRenderer(canvas, terrain);
  if (!renderer) return null;

  const length = trip.path.at(-1)![2];
  const onPath = (metres: number, above = 0): Spot => {
    const [x, y] = pointAt(trip.path, Math.min(length, Math.max(0, metres)));
    return {x, y, z: terrain.heightAt(x, y) + above};
  };

  let scene: MapScene = {
    light: 0,
    following: false,
    known: new Set(),
    searching: false,
  };
  let frame = 0;
  let last = 0;
  let time = 0;
  let seen = true;
  let turned = 0;
  let unit = 1;
  let detail = 1;
  let pictures = 0;
  let frameWindow = {left: 0, top: 0, width: 720, height: 540};

  const from = still ? {...FLAT, tilt: TILT, relief: 1} : FLAT;
  const camera = {
    x: new Eased(MIDDLE.x, 1.4),
    y: new Eased(MIDDLE.y, 1.4),
    zoom: new Eased(1, 1.4),
    yaw: new Eased(0, 1.6),
    tilt: new Eased(from.tilt, 1.7),
    relief: new Eased(from.relief, 2),
  };
  const fog = new Eased(0, 0.9);
  const light = new Eased(0, 0.9);
  const lights = trip.stops.map(() => new Eased(0, 0.6));
  const all = [...Object.values(camera), fog, light, ...lights];
  const ping = {since: -9};
  let risen = still;

  const aim = () => {
    const narrow = map.clientWidth < 600;
    light.target = scene.light;
    const goal = onPath(scene.light);
    const share = scene.following ? (narrow ? 0.4 : 0.6) : 0;
    camera.x.target = MIDDLE.x + (goal.x - MIDDLE.x) * share;
    camera.y.target = MIDDLE.y + (goal.y - MIDDLE.y) * share;
    camera.zoom.target = scene.following ? (narrow ? 1.1 : 1.3) : 1.08;
    if (risen) {
      camera.tilt.target = TILT;
      camera.relief.target = 1;
    }
    fog.target = scene.following ? 0.85 : 0;
    lights.forEach((glow, index) => {
      glow.target = scene.known.has(index) ? 1 : 0;
    });
    if (scene.searching && time - ping.since > 1.6) ping.since = time;
  };

  /**
   * Writes each name on the side that has room. Where neither has, the less
   * important name goes: its number stays, and the table explains it.
   */
  const arrangeNames = () => {
    const nearest = trip.stops.reduce((a, b) =>
      Math.abs(b.metres - scene.light) < Math.abs(a.metres - scene.light)
        ? b
        : a,
    );
    const page = map.getBoundingClientRect();
    const flags = [...map.querySelectorAll<SVGElement>('[data-stop]')];
    const numbers = flags.map((flag) => ({
      flag,
      box: flag.querySelector('circle')!.getBoundingClientRect(),
    }));
    const kept: Array<DOMRect> = [];
    flags
      .map((flag) => {
        const stop = trip.stops[Number(flag.dataset.stop)]!;
        const name = flag.querySelector<SVGElement>('[data-part="name"]')!;
        const important =
          (scene.following && stop === nearest ? 4 : 0) +
          (name.dataset.used ? 2 : 0) +
          (stop.kind === 'steepest' ? 0 : 1);
        return {flag, name, important};
      })
      .toSorted((a, b) => b.important - a.important)
      .forEach(({flag, name}) => {
        const texts = name.querySelectorAll('text');
        const right = flag.getAttribute('text-anchor') !== 'end';
        const fits = [right, !right].some((onRight) => {
          flag.setAttribute('text-anchor', onRight ? 'start' : 'end');
          texts.forEach((text) =>
            text.setAttribute('x', onRight ? '16' : '-16'),
          );
          const box = name.getBoundingClientRect();
          return (
            box.left > page.left - 8 &&
            box.right < page.right + 24 &&
            [
              ...kept,
              ...numbers.flatMap((other) =>
                other.flag === flag ? [] : other.box,
              ),
            ].every(
              (other) =>
                box.right < other.left ||
                box.left > other.right ||
                box.bottom < other.top ||
                box.top > other.bottom,
            )
          );
        });
        name.style.opacity = fits ? '' : '0';
        if (fits) kept.push(name.getBoundingClientRect());
      });
  };

  const show = () => {
    const view: ChartView = {
      x: camera.x.value,
      y: camera.y.value,
      zoom: camera.zoom.value,
      yaw: camera.yaw.value,
      tilt: camera.tilt.value,
      relief: camera.relief.value,
    };
    const draw = ({x, y, z}: Spot) => project(view, x, y, z);
    const ground = onPath(light.value);
    const own = {
      ...ground,
      z: ground.z + LIGHT_HEIGHT + (still ? 0 : 1.6 * Math.sin(time * 3)),
    };
    const since = time - ping.since;
    renderer.draw({
      view,
      window: frameWindow,
      time,
      fog: fog.value,
      walked: light.value,
      lights: [
        ...trip.stops.map(({x, y}, index) => ({
          x,
          y,
          strength: lights[index]!.value,
        })),
        {x: own.x, y: own.y, strength: scene.following ? 1 : 0.35},
      ],
      ping: {
        x: own.x,
        y: own.y,
        radius: since * 190,
        strength: still ? 0 : Math.max(0, 1 - since / 1.5),
      },
    });

    map.querySelectorAll<SVGElement>('[data-stop]').forEach((flag) => {
      const {x, y} = trip.stops[Number(flag.dataset.stop)]!;
      const foot = {x, y, z: terrain.heightAt(x, y)};
      const top = draw({...foot, z: foot.z + FLAG_HEIGHT});
      const bottom = draw(foot);
      flag.setAttribute('transform', `translate(${top.x} ${top.y})`);
      flag
        .querySelector('[data-part="pole"]')
        ?.setAttribute('d', `M0 0L${bottom.x - top.x} ${bottom.y - top.y}`);
    });
    // Measuring text is slow, and names do not jump from one picture to the next.
    pictures += 1;
    if (still || pictures % 8 === 1) arrangeNames();
    const at = draw(own);
    part('light')?.setAttribute('transform', `translate(${at.x} ${at.y})`);
    const foot = draw(ground);
    part('beam')?.setAttribute('d', `M0 0L${foot.x - at.x} ${foot.y - at.y}`);
    const note = part('note');
    if (note) {
      const inside =
        svg.getBoundingClientRect().left - map.getBoundingClientRect().left;
      const half = note.offsetWidth / 2 + 4;
      const x = Math.min(
        map.clientWidth - half,
        Math.max(half, inside + at.x * unit),
      );
      const y = Math.max(note.offsetHeight + 4, at.y * unit - 24);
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
    const sharp = Math.min(window.devicePixelRatio, 2) * detail;
    canvas.width = Math.round(sheet.width * sharp);
    canvas.height = Math.round(sheet.height * sharp);
  };

  let slow = 0;
  /** Fewer pixels for a graphics chip that cannot keep up. */
  const spare = (delta: number) => {
    slow = delta > 0.03 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 24 || detail <= 0.4) return;
    slow = 0;
    detail *= 0.7;
    measure();
  };

  let quiet = 0;
  let odd = false;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const delta = Math.min(0.05, (now - last) / 1000);
    quiet = scene.following ? 0 : quiet + delta;
    // At rest, half the frames are enough.
    odd = !odd;
    if (odd && quiet > 4 && delta < 0.03) return;
    last = now;
    time += delta;
    if (scene.following) spare(delta);
    camera.yaw.target = turned + 0.1 * Math.sin(time * 0.2);
    all.forEach((value) => value.step(delta));
    show();
  };

  const showStill = () => {
    all.forEach((value) => value.jump());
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
  map.dataset.relief = 'on';
  // The printed map fades first. Then the mountains come out of it.
  const rise = setTimeout(
    () => {
      risen = true;
      aim();
      refresh();
    },
    still ? 0 : 450,
  );
  wake();

  const sizes = new ResizeObserver(() => {
    measure();
    show();
  });
  sizes.observe(map);
  const views = new IntersectionObserver(([entry]) => {
    seen = entry?.isIntersecting ?? true;
    wake();
  });
  views.observe(map);
  const themes = new MutationObserver(() => {
    renderer.readTheme();
    show();
  });
  themes.observe(document.documentElement, {attributeFilter: ['class']});
  document.addEventListener('visibilitychange', wake);
  const drag = (event: PointerEvent) => {
    // A finger scrolls the page. Only a mouse turns the map.
    if (event.pointerType !== 'mouse' || event.buttons !== 1) return;
    turned -= event.movementX * 0.005;
    camera.yaw.target = turned;
    refresh();
  };
  map.addEventListener('pointermove', drag);

  return {
    show: (next: MapScene) => {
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
      map.removeEventListener('pointermove', drag);
      delete map.dataset.relief;
      renderer.release();
    },
  };
};
