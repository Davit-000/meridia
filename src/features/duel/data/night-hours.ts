/**
 * When both kits are out: from the afternoon to the end of the night, when it is
 * coldest. `scripts/find-worst-nights.ts` judges the past by the same hours.
 */
export const FIRST_HOUR = 15;
export const HOURS_OUT = 15;

/** The hours after which the kits get to each stop, by the number of stops. */
export const ARRIVAL_HOURS: Readonly<Record<number, ReadonlyArray<number>>> = {
  3: [0, 8, 15],
  4: [0, 5, 10, 15],
};
