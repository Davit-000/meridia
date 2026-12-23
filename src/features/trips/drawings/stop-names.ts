import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {TripStop} from '#/features/trips/utils/trip-stops';

const SIDES = ['right', 'left', 'below', 'above'] as const;

type Side = (typeof SIDES)[number];

const ANCHORS = {right: 'start', left: 'end', below: 'middle', above: 'middle'};

/** From the middle of a stop's circle to its name. */
const BESIDE = 16;
const UNDER = 13;

type Room = Readonly<Record<'left' | 'right' | 'top' | 'bottom', number>>;

const putName = (
  flag: SVGElement,
  name: SVGGraphicsElement,
  side: Side,
  room: Room,
) => {
  const x = side === 'right' ? BESIDE : side === 'left' ? -BESIDE : 0;
  flag.setAttribute('text-anchor', ANCHORS[side]);
  flag.dataset.side = side;
  name.querySelectorAll('text').forEach((text) => {
    text.setAttribute('x', String(x));
  });
  if (x !== 0) {
    name.removeAttribute('transform');
    return;
  }
  const {y, width, height} = name.getBBox();
  const down = side === 'below' ? UNDER - y : -UNDER - y - height;
  name.setAttribute('transform', `translate(0 ${down})`);
  // Over or under its stop, it can slide along to stay on the map.
  const box = name.getBoundingClientRect();
  const over =
    Math.max(0, room.left + 1 - box.left) -
    Math.max(0, box.right + 1 - room.right);
  if (over === 0 || Math.abs(over) > box.width / 2) return;
  const along = (over * width) / box.width;
  name.setAttribute('transform', `translate(${along} ${down})`);
};

/** The side that a name is on, which is the one the page gave it at first. */
const sideOf = (flag: SVGElement) =>
  SIDES.find((side) => side === flag.dataset.side) ??
  (flag.getAttribute('text-anchor') === 'end' ? 'left' : 'right');

const meet = (a: DOMRect, b: DOMRect) =>
  a.right >= b.left &&
  a.left <= b.right &&
  a.bottom >= b.top &&
  a.top <= b.bottom;

/**
 * Writes each name on a side that has room. Where none has, the less important
 * name goes: its number stays, and the table explains it.
 */
export const arrangeNames = (
  map: HTMLElement,
  stops: ReadonlyArray<TripStop>,
  scene: MapScene,
) => {
  const nearest = stops.reduce((a, b) =>
    Math.abs(b.metres - scene.light) < Math.abs(a.metres - scene.light) ? b : a,
  );
  const page = map.getBoundingClientRect();
  // The padding of the map is where words lie over it, or where it fades.
  const padding = getComputedStyle(map);
  const room = {
    left: page.left + parseFloat(padding.paddingLeft),
    right: page.right - parseFloat(padding.paddingRight),
    top: page.top + parseFloat(padding.paddingTop),
    bottom: page.bottom - parseFloat(padding.paddingBottom),
  };
  const flags = [...map.querySelectorAll<SVGElement>('[data-stop]')];
  const numbers = flags.map((flag) => ({
    flag,
    box: flag.querySelector('circle')!.getBoundingClientRect(),
  }));
  // What lies over the map, such as a clock.
  const kept = [
    ...(map.parentElement?.querySelectorAll('[data-keep-clear]') ?? []),
  ].map((part) => part.getBoundingClientRect());
  flags
    .map((flag) => {
      const stop = stops[Number(flag.dataset.stop)]!;
      const name =
        flag.querySelector<SVGGraphicsElement>('[data-part="name"]')!;
      const important =
        (scene.following && stop === nearest ? 4 : 0) +
        (name.dataset.used ? 2 : 0) +
        (stop.kind === 'steepest' ? 0 : 1);
      return {flag, name, important};
    })
    .toSorted((a, b) => b.important - a.important)
    .forEach(({flag, name}) => {
      const taken = [
        ...kept,
        ...numbers.flatMap((other) => (other.flag === flag ? [] : other.box)),
      ];
      const now = sideOf(flag);
      // Where it is comes first, so that it does not jump about.
      const side = [now, ...SIDES.filter((other) => other !== now)].find(
        (candidate) => {
          putName(flag, name, candidate, room);
          const box = name.getBoundingClientRect();
          return (
            box.left > room.left &&
            box.right < room.right &&
            box.top > room.top &&
            box.bottom < room.bottom &&
            !taken.some((other) => meet(box, other))
          );
        },
      );
      const shown = side !== undefined && !flag.dataset.noted;
      name.style.opacity = shown ? '' : '0';
      if (shown) kept.push(name.getBoundingClientRect());
    });
};
