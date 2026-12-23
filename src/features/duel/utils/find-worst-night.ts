/** What a night is judged by: the lowest temperature an instrument works in. */
type Limits = Readonly<{operatingC: readonly [number, number]}>;

/** The temperature at each stop, at the hour the kits get there. */
type Candidate = Readonly<{arrivalsC: ReadonlyArray<number>}>;

/** The first stop that is too cold, by its number, or -1. */
export const stopsWorkingAt = (
  {operatingC: [coldest]}: Limits,
  arrivalsC: ReadonlyArray<number>,
) => arrivalsC.findIndex((degrees) => degrees < coldest);

/**
 * The night that stops the most instruments on their way, after they worked at
 * the first stop. Of several, the one with the coldest stop. A colder night can
 * be milder by this count: it stops them all before they set off.
 */
export const findWorstNight = <T extends Candidate>(
  nights: ReadonlyArray<T>,
  instruments: ReadonlyArray<Limits>,
): T | undefined => {
  const stopped = ({arrivalsC}: T) =>
    instruments.filter(
      (instrument) => stopsWorkingAt(instrument, arrivalsC) > 0,
    ).length;
  const coldest = ({arrivalsC}: T) => Math.min(...arrivalsC);
  let worst: Readonly<{night: T; count: number}> | undefined;
  for (const night of nights) {
    const count = stopped(night);
    if (
      !worst ||
      count > worst.count ||
      (count === worst.count && coldest(night) < coldest(worst.night))
    ) {
      worst = {night, count};
    }
  }
  return worst?.night;
};
