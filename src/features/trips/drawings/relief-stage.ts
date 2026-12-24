import type {RealTrip} from '#/features/trips/data/trips';
import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {MapView} from '#/features/trips/drawings/relief-camera';
import type {Terrain} from '#/features/trips/drawings/terrain';

import {FRAME} from '#/features/trips/data/map-frame';
import {Eased} from '#/features/trips/drawings/eased';
import {watchPace} from '#/features/trips/drawings/frame-pace';
import {FLAT, MIDDLE, project} from '#/features/trips/drawings/relief-camera';
import {createReliefRenderer} from '#/features/trips/drawings/relief-renderer';
import {placeNote} from '#/features/trips/drawings/note-place';
import {arrangeNames} from '#/features/trips/drawings/stop-names';
import {pointAt} from '#/features/trips/utils/trip-stops';
import {onTheWay} from '#/features/trips/utils/walk-beats';

type Spot = {x: number; y: number; z: number};

const TILT = 0.92;
/** Lower over the ground, for a walk along the path. */
const LOW_TILT = 1.04;
const LIGHT_HEIGHT = 16;
/** How long the ring of a search is seen. */
const PING_SECONDS = 1.5;

const FLAG_HEIGHT = 20;
/** Higher than any path, so nothing on the map is frozen. */
const NO_FROST = 9000;
/** Without a graphics chip, one picture takes longer and holds up the page. */
const TOO_SLOW_MS = 40;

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
  /** The browser took the graphics away. The map is a printed one again. */
  onLost: () => void,
) => {
  const canvas = map.querySelector('canvas')!;
  const svg = map.querySelector('svg')!;
  const part = (name: string) =>
    map.querySelector<HTMLElement>(`[data-part="${name}"]`);
  const renderer = createReliefRenderer(canvas, terrain);
  if (!renderer) return null;

  const length = trip.path.at(-1)![2];
  const highest = Math.max(...trip.stops.map(({height}) => height)) + 60;
  const onPath = (metres: number, above = 0): Spot => {
    const [x, y] = pointAt(trip.path, Math.min(length, Math.max(0, metres)));
    return {x, y, z: terrain.heightAt(x, y) + above};
  };

  let scene: MapScene = {
    light: 0,
    paceMs: 0,
    byAi: false,
    following: false,
    near: false,
    moving: false,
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
  let frameWindow = {left: 0, top: 0, ...FRAME};

  const from = still ? {...FLAT, tilt: TILT, relief: 1} : FLAT;
  const camera = {
    x: new Eased(MIDDLE.x, 1.4, 1),
    y: new Eased(MIDDLE.y, 1.4, 1),
    zoom: new Eased(1, 1.4),
    yaw: new Eased(0, 1.6),
    tilt: new Eased(from.tilt, 1.7),
    relief: new Eased(from.relief, 2),
  };
  const fog = new Eased(0, 0.9, 0.01);
  // In metres, both of them.
  const light = new Eased(0, 0.9, 1);
  const frost = new Eased(NO_FROST, 1.6, 2);
  const ai = new Eased(0, 0.8, 0.01);
  const lights = trip.stops.map(() => new Eased(0, 0.6, 0.01));
  const all = [...Object.values(camera), fog, light, ai, frost, ...lights];
  const ping = {since: -9};
  /** The walk to the next stop, at the pace of the slider below the map. */
  const way = {
    from: 0,
    to: -1,
    since: 0,
    seconds: 1,
    restart(start: number, {light: to, paceMs}: MapScene) {
      Object.assign(this, {
        from: start,
        to,
        since: 0,
        seconds: paceMs / 1000,
      });
    },
    step(delta: number) {
      this.since += delta;
      light.jump(onTheWay(this.from, this.to, this.since / this.seconds));
    },
  };
  let risen = still;

  /** The camera goes where the light is now, or where the AI sent it. */
  const follow = () => {
    const narrow = map.clientWidth < 600;
    const goal = onPath(scene.following ? scene.light : light.value);
    const share = scene.following ? (narrow ? 0.4 : 0.6) : scene.near ? 0.6 : 0;
    camera.x.target = MIDDLE.x + (goal.x - MIDDLE.x) * share;
    camera.y.target = MIDDLE.y + (goal.y - MIDDLE.y) * share;
  };

  const aim = () => {
    const narrow = map.clientWidth < 600;
    if (scene.paceMs === 0) way.to = -1;
    if (scene.paceMs === 0 || still) light.target = scene.light;
    else if (scene.light !== way.to) way.restart(light.value, scene);
    ai.target = scene.byAi ? 1 : 0;
    frost.target = scene.freezingAbove ?? NO_FROST;
    // The AI is quick. A walk and a night take their time, and a walk that was
    // stopped is soon at rest.
    const stopped = !scene.moving && !scene.rival;
    const calm = scene.following ? 1.4 : stopped ? 1.2 : 2.6;
    camera.x.seconds = camera.y.seconds = camera.zoom.seconds = calm;
    const close = scene.following ? 1.3 : scene.near ? 1.42 : 1.08;
    camera.zoom.target = narrow ? 1 + (close - 1) * 0.6 : close;
    if (risen) {
      camera.tilt.target = scene.near ? LOW_TILT : TILT;
      camera.relief.target = 1;
    }
    follow();
    fog.target = scene.following ? 0.85 : 0;
    lights.forEach((glow, index) => {
      glow.target = scene.known.has(index) ? 1 : 0;
    });
    if (scene.searching && time - ping.since > 1.6) ping.since = time;
  };

  const isNoted = () => map.querySelector('[data-noted]') !== null;
  /** Finds room for the note and the names, where the stops are now. */
  const arrange = () => {
    if (isNoted()) placeNote(map);
    arrangeNames(map, trip.stops, scene);
  };

  const show = () => {
    const view: MapView = {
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
      ai: ai.value,
      walked: light.value,
      frost: frost.value,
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
        strength: still ? 0 : Math.max(0, 1 - since / PING_SECONDS),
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
    const at = draw(own);
    part('light')?.setAttribute('transform', `translate(${at.x} ${at.y})`);
    const foot = draw(ground);
    part('beam')?.setAttribute('d', `M0 0L${foot.x - at.x} ${foot.y - at.y}`);
    const note = part('note');
    if (still || pictures % 8 === 1) arrange();
    if (note && !isNoted()) {
      const inside =
        svg.getBoundingClientRect().left - map.getBoundingClientRect().left;
      const half = note.offsetWidth / 2 + 4;
      const x = Math.min(
        map.clientWidth - half,
        Math.max(half, inside + at.x * unit),
      );
      const top =
        svg.getBoundingClientRect().top - map.getBoundingClientRect().top;
      const height = note.offsetHeight;
      const over = top + at.y * unit - 24;
      // Without room above the light, it goes below.
      const y = over > height + 4 ? over : over + 48 + height;
      note.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
    }
  };

  const measure = () => {
    const paper = svg.getBoundingClientRect();
    const sheet = canvas.getBoundingClientRect();
    if (paper.width === 0) return;
    unit = paper.width / FRAME.width;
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

  const timeOnce = () => {
    renderer.finish();
    const started = performance.now();
    show();
    renderer.finish();
    return performance.now() - started;
  };
  const isTooSlow = watchPace(timeOnce);
  /** Fewer pixels for a graphics chip that cannot keep up. */
  const spare = (delta: number) => {
    if (detail <= 0.4 || !isTooSlow(delta)) return;
    detail *= 0.7;
    measure();
  };

  const tick = (now: number) => {
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    const ringing = time - ping.since < PING_SECONDS;
    const alive = scene.moving || scene.following || ringing;
    if (alive) {
      time += delta;
      spare(delta);
    }
    follow();
    camera.yaw.target = turned + 0.3 * Math.sin(time * 0.13);
    all.forEach((value) => value.step(delta));
    if (scene.paceMs > 0 && alive) way.step(delta);
    show();
    // With nothing left to move, the graphics chip can rest.
    const resting = !alive && risen && all.every(({settled}) => settled);
    frame = resting ? 0 : requestAnimationFrame(tick);
  };

  const showStill = () => {
    light.jump();
    follow();
    camera.yaw.target = turned;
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

  /** Puts back what `show` moved, to where the page had put it on the paper. */
  const layFlat = () => {
    trip.stops.forEach(({x, y}, index) => {
      const flag = map.querySelector(`[data-stop="${index}"]`);
      flag?.setAttribute('transform', `translate(${x} ${y})`);
      flag?.querySelector('[data-part="pole"]')?.removeAttribute('d');
    });
    part('light')?.removeAttribute('transform');
    part('beam')?.removeAttribute('d');
    part('note')?.style.removeProperty('transform');
  };

  measure();
  renderer.readTheme();
  aim();
  show();
  renderer.finish();
  let cost = timeOnce();
  if (still && cost > TOO_SLOW_MS) {
    // A picture now and then may take longer, but not much.
    detail = 0.5;
    measure();
    cost = timeOnce() / 4;
  }
  if (cost > TOO_SLOW_MS) {
    renderer.release();
    layFlat();
    return null;
  }
  map.dataset.relief = 'on';
  // The printed map fades first. Then the mountains come out of it.
  const rise = setTimeout(
    () => {
      risen = true;
      aim();
      refresh();
      wake();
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
    refresh();
    wake();
  };
  map.addEventListener('pointermove', drag);

  const leave = () => {
    clearTimeout(rise);
    cancelAnimationFrame(frame);
    sizes.disconnect();
    views.disconnect();
    themes.disconnect();
    document.removeEventListener('visibilitychange', wake);
    map.removeEventListener('pointermove', drag);
    canvas.removeEventListener('webglcontextlost', lose);
    delete map.dataset.relief;
  };
  const lose = (event: Event) => {
    // Only then does the browser give the graphics back when it can.
    event.preventDefault();
    leave();
    layFlat();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lose);

  return {
    /** For words that changed at a stop. They take another room at once. */
    arrange,
    show: (next: MapScene) => {
      const turns =
        (scene.freezingAbove === undefined) !==
        (next.freezingAbove === undefined);
      scene = next;
      if (turns) {
        // The night has colours of its own, which the page has put on by now.
        renderer.readTheme();
        // Its frost comes from the top of the mountain and not from the sky.
        if (next.freezingAbove === undefined) frost.jump(NO_FROST);
        else frost.jump(Math.max(next.freezingAbove, highest));
      }
      aim();
      show();
      refresh();
      wake();
    },
    close: () => {
      leave();
      renderer.release();
    },
  };
};
