import type {TripSlug} from '#/features/trips/data/trips';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {MISSIONS} from '#/features/duel/data/missions';
import {ARRIVAL_HOURS} from '#/features/duel/data/night-hours';
import {TEST_NIGHTS} from '#/features/duel/data/test-nights';
import {stopsWorkingAt} from '#/features/duel/utils/find-test-night';
import {MAX_KIT_LINES} from '#/features/reservations/schemas/kit-schema';
import {kitTotals} from '#/features/reservations/utils/kit';
import {TRIPS} from '#/features/trips/data/trips';
import {formatPrice, formatWeight} from '#/utils/format';

/** The instruments that one side packed, one of each. */
export type DuelKit = ReadonlyArray<string>;

/** What became of one instrument over the night. */
export type Answer = Readonly<{
  slug: string;
  points: number;
  /** What it brought at each stop. */
  atStops: ReadonlyArray<number>;
  /** The stop at which it was too cold for it, by its number. */
  stoppedAt?: number;
  reason?: string;
  /** What it would have brought from there on. */
  lost: number;
}>;

type KitOnNight = Readonly<{
  kit: DuelKit;
  points: number;
  answers: ReadonlyArray<Answer>;
}>;

export type Side = 'mine' | 'theirs';

/** Two kits for one path. This is all that it takes to work out a duel again. */
export type Duel = Readonly<{place: TripSlug} & Record<Side, DuelKit>>;

export type Verdict = Readonly<{
  winner: Side | 'nobody';
  /** The points were the same, and the cheaper or lighter kit won. */
  byPrice: boolean;
  /** The instrument whose failure cost the losing side the most. */
  turned?: Answer & Readonly<{side: Side}>;
}> &
  Readonly<Record<Side, KitOnNight>>;

/** A kit as the shop reserves it. */
export const kitItems = (kit: DuelKit) =>
  kit.map((slug) => ({slug, quantity: 1}));

/** The hour, counted from the first one, at which the kits get to each stop. */
export const arrivalsOn = (place: TripSlug) =>
  ARRIVAL_HOURS[TRIPS[place].stops.length]!;

/** How cold it is at each stop when the kits get there. */
export const arrivalsC = (place: TripSlug) => {
  const hours = arrivalsOn(place);
  return TEST_NIGHTS[place].stops.map(
    ({degreesC}, index) => degreesC[hours[index]!]!,
  );
};

const answerOf = (place: TripSlug, slug: string): Answer | undefined => {
  const question = MISSIONS[place].questions.find((one) => one.slug === slug);
  const instrument = instrumentBySlug(slug);
  if (!question || !instrument) return undefined;
  const {stops} = TRIPS[place];
  const degrees = arrivalsC(place);
  const failed = stopsWorkingAt(instrument, degrees);
  const reached = failed === -1 ? stops.length : failed;
  const worth = stops.map(({atWater}) =>
    question.atWater && !atWater ? 0 : question.points,
  );
  const sum = (values: ReadonlyArray<number>) =>
    values.reduce((total, value) => total + value, 0);
  return {
    slug,
    points: sum(worth.slice(0, reached)),
    atStops: worth.map((points, index) => (index < reached ? points : 0)),
    lost: sum(worth.slice(reached)),
    ...(failed !== -1 && {
      stoppedAt: failed,
      reason: `It works from ${instrument.operatingC[0]} °C. ${stops[failed]!.name} has ${degrees[failed]} °C.`,
    }),
  };
};

/** Sends a kit through the test night of a path. */
export const tryKit = (place: TripSlug, kit: DuelKit): KitOnNight => {
  const answers = kit.flatMap((slug) => answerOf(place, slug) ?? []);
  return {
    kit,
    answers,
    points: answers.reduce((total, {points}) => total + points, 0),
  };
};

/** What a kit would bring if nothing stopped. This says nothing of the night. */
export const mostPoints = (place: TripSlug, kit: DuelKit) =>
  tryKit(place, kit).answers.reduce(
    (total, {points, lost}) => total + points + lost,
    0,
  );

/** What a kit costs or weighs too much, or null. */
export const limitProblem = (place: TripSlug, kit: DuelKit): string | null => {
  const {budgetUsd, maxWeightGrams} = MISSIONS[place];
  const {priceUsd, weightGrams} = kitTotals(kitItems(kit));
  if (priceUsd > budgetUsd) {
    return `The kit costs ${formatPrice(priceUsd)}, over the budget of ${formatPrice(budgetUsd)}.`;
  }
  if (weightGrams > maxWeightGrams) {
    return `The kit weighs ${formatWeight(weightGrams)}, over the limit of ${formatWeight(maxWeightGrams)}.`;
  }
  return null;
};

/** Why a kit may not set off, or null. The same check for both sides. */
export const kitProblem = (place: TripSlug, kit: DuelKit): string | null => {
  const {questions} = MISSIONS[place];
  if (kit.length === 0) return 'The kit is empty.';
  const useless = kit.find(
    (slug) => !questions.some((question) => question.slug === slug),
  );
  // What a model made up is not repeated, since the page shows these words.
  if (useless !== undefined) {
    return instrumentBySlug(useless)
      ? `${useless} answers nothing here.`
      : 'An instrument in the kit is not on the list.';
  }
  if (new Set(kit).size < kit.length) return 'An instrument is packed twice.';
  if (kit.length > MAX_KIT_LINES) {
    return `The kit has ${kit.length} instruments, and ${MAX_KIT_LINES} fit.`;
  }
  return limitProblem(place, kit);
};

/** Below 0 when the first is better: more points, then cheaper, then lighter. */
export const compareKits = (a: KitOnNight, b: KitOnNight) => {
  const [first, second] = [a, b].map(({kit}) => kitTotals(kitItems(kit)));
  return (
    b.points - a.points ||
    first!.priceUsd - second!.priceUsd ||
    first!.weightGrams - second!.weightGrams
  );
};

export const judge = ({place, mine, theirs}: Duel): Verdict => {
  const sides = {mine: tryKit(place, mine), theirs: tryKit(place, theirs)};
  const order = compareKits(sides.mine, sides.theirs);
  const winner = order === 0 ? 'nobody' : order < 0 ? 'mine' : 'theirs';
  const loser = winner === 'mine' ? 'theirs' : 'mine';
  const dearest = sides[loser].answers.reduce<Answer | undefined>(
    (worst, answer) => (answer.lost > (worst?.lost ?? 0) ? answer : worst),
    undefined,
  );
  return {
    ...sides,
    winner,
    byPrice: order !== 0 && sides.mine.points === sides.theirs.points,
    ...(winner !== 'nobody' && dearest && {turned: {...dearest, side: loser}}),
  };
};

/** Every kit that may set off on a path. */
export const allKits = (place: TripSlug): ReadonlyArray<DuelKit> => {
  const slugs = MISSIONS[place].questions.map(({slug}) => slug);
  return Array.from({length: 2 ** slugs.length}, (_, chosen) =>
    slugs.filter((_slug, index) => (chosen >> index) & 1),
  ).filter((kit) => kitProblem(place, kit) === null);
};

/** The most points that any kit within the limits brings home. */
export const bestPoints = (place: TripSlug) =>
  Math.max(...allKits(place).map((kit) => tryKit(place, kit).points));
