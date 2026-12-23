import type {MapScene} from '#/features/trips/drawings/map-scene';
import type {TripStop} from '#/features/trips/utils/trip-stops';

/**
 * Writes each name on the side that has room. Where neither has, the less
 * important name goes: its number stays, and the table explains it.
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
  const flags = [...map.querySelectorAll<SVGElement>('[data-stop]')];
  const numbers = flags.map((flag) => ({
    flag,
    box: flag.querySelector('circle')!.getBoundingClientRect(),
  }));
  const kept: Array<DOMRect> = [];
  flags
    .map((flag) => {
      const stop = stops[Number(flag.dataset.stop)]!;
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
        texts.forEach((text) => text.setAttribute('x', onRight ? '16' : '-16'));
        const box = name.getBoundingClientRect();
        return (
          box.left > page.left - 8 &&
          box.right < page.right + 24 &&
          box.top > page.top + 4 &&
          box.bottom < page.bottom - 4 &&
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
      const shown = fits && !flag.dataset.noted;
      name.style.opacity = shown ? '' : '0';
      if (shown) kept.push(name.getBoundingClientRect());
    });
};
