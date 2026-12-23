type Place = Readonly<{x: number; y: number}>;

const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);

const lengthOf = (places: ReadonlyArray<Place>) =>
  places
    .slice(1)
    .reduce((sum, place, index) => sum + distance(places[index]!, place), 0);

const orders = <T>(items: ReadonlyArray<T>): Array<Array<T>> =>
  items.length < 2
    ? [[...items]]
    : items.flatMap((first, index) =>
        orders(items.toSpliced(index, 1)).map((rest) => [first, ...rest]),
      );

/**
 * The shortest line through every place, from its western end. It tries every
 * order, which is quick for the six instruments a kit can hold.
 */
export const chartRoute = <T extends Place>(
  places: ReadonlyArray<T>,
): ReadonlyArray<T> => {
  const best = orders(places).reduce((a, b) =>
    lengthOf(b) < lengthOf(a) ? b : a,
  );
  const [start, end] = [best[0], best.at(-1)];
  return start && end && end.x < start.x ? best.toReversed() : best;
};
