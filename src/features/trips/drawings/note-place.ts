type Box = Readonly<Record<'left' | 'right' | 'top' | 'bottom', number>>;

/** Between the note and the stop that it is about. */
const GAP = 10;

const meet = (a: Box, b: Box) =>
  a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;

const around = (boxes: ReadonlyArray<Box>): Box => ({
  left: Math.min(...boxes.map(({left}) => left)),
  right: Math.max(...boxes.map(({right}) => right)),
  top: Math.min(...boxes.map(({top}) => top)),
  bottom: Math.max(...boxes.map(({bottom}) => bottom)),
});

/**
 * Puts the note beside its stop, on the side where it covers the least of the
 * other stops, or in a corner where every side is taken.
 */
export const placeNote = (map: HTMLElement) => {
  const note = map.querySelector<HTMLElement>('[data-part="note"]');
  const stop = map.querySelector('[data-noted] > circle');
  if (!note || !stop || note.offsetWidth === 0) return;
  const boxesOf = (parts: string) =>
    [...(map.parentElement?.querySelectorAll(parts) ?? [])]
      .map((part) => part.getBoundingClientRect())
      .filter(({width: shown}) => shown > 0);
  const page = map.getBoundingClientRect();
  const padding = parseFloat(getComputedStyle(map).paddingLeft);
  const room: Box = {
    left: page.left + padding + 4,
    right: page.right - 4,
    top: page.top + 4,
    bottom: page.bottom - 4,
  };
  const own = around([
    stop.getBoundingClientRect(),
    ...boxesOf('[data-part="light"] [data-keep-clear]'),
  ]);
  const stops = boxesOf('[data-stop]:not([data-noted]) > circle');
  const names = boxesOf(
    '[data-stop]:not([data-noted]) > [data-part="name"]:not([style*="opacity: 0"])',
  );
  const clock = boxesOf('[data-part="clock"]');

  const {offsetWidth: width, offsetHeight: height} = note;
  const middle = {
    x: (own.left + own.right - width) / 2,
    y: (own.top + own.bottom - height) / 2,
  };
  const inside = (value: number, least: number, most: number) =>
    Math.max(least, Math.min(most, value));
  const places = [
    [middle.x, own.top - GAP - height],
    [middle.x, own.bottom + GAP],
    [own.right + GAP, middle.y],
    [own.left - GAP - width, middle.y],
    [room.left, room.bottom - height],
    [room.right - width, room.bottom - height],
    [room.left, room.top],
    [room.right - width, room.top],
  ].map(([x = 0, y = 0]) => {
    const left = inside(x, room.left, room.right - width);
    const top = inside(y, room.top, room.bottom - height);
    const box = {left, top, right: left + width, bottom: top + height};
    const covers = (boxes: ReadonlyArray<Box>) =>
      boxes.filter((other) => meet(box, other)).length;
    return {
      left,
      top,
      cost:
        // Never over the clock: one of the lower corners is always free of it.
        1000 * covers(clock) +
        8 * covers([own]) +
        4 * covers(stops) +
        covers(names),
    };
  });
  const least = Math.min(...places.map(({cost}) => cost));
  // It stays on its side for as long as that is as good as another.
  const last = places[Number(note.dataset.side ?? 0)];
  const best =
    last?.cost === least ? last : places.find(({cost}) => cost === least)!;
  note.dataset.side = String(places.indexOf(best));
  note.style.transform = `translate(${best.left - page.left}px, ${best.top - page.top}px)`;
};
