import type {DuelKit} from '#/features/duel/utils/duel-rules';

import {describe, expect, it} from 'vitest';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {MISSIONS} from '#/features/duel/data/missions';
import {
  allKits,
  arrivalsC,
  compareKits,
  kitProblem,
  tryKit,
} from '#/features/duel/utils/duel-rules';
import {packByRules} from '#/features/duel/utils/pack-by-rules';
import {TRIPS, TRIP_SLUGS} from '#/features/trips/data/trips';

type Question = (typeof MISSIONS)['aragats']['questions'][number];

/** Instruments that only one of two kits holds. */
const apart = (a: DuelKit, b: DuelKit) =>
  [...a, ...b].filter((slug) => a.includes(slug) !== b.includes(slug)).length;

/**
 * The game is only worth playing while there is no obvious kit. These numbers
 * are what the points and limits of the missions were chosen by.
 */
describe.each(TRIP_SLUGS)('the choice on %s', (place) => {
  const {questions} = MISSIONS[place];
  /** Kits that nothing more fits into. Nobody leaves room on purpose. */
  const full = allKits(place)
    .filter((kit) =>
      questions.every(
        ({slug}) => kit.includes(slug) || kitProblem(place, [...kit, slug]),
      ),
    )
    .map((kit) => tryKit(place, kit))
    .toSorted(compareKits);
  const best = full[0]!.points;

  /** Packs in this order for as long as something fits. */
  const greedy = (value: (question: Question) => number, coldest: number) =>
    tryKit(
      place,
      questions
        .filter(({slug}) => facts(slug).operatingC[0] <= coldest)
        .toSorted((a, b) => value(b) - value(a))
        .reduce<DuelKit>(
          (kit, {slug}) =>
            kitProblem(place, [...kit, slug]) ? kit : [...kit, slug],
          [],
        ),
    ).points;
  const facts = (slug: string) => instrumentBySlug(slug)!;
  const worth = ({points, atWater}: Question) =>
    points *
    TRIPS[place].stops.filter((stop) => !atWater || stop.atWater).length;

  it('leaves dozens of kits to choose from', () => {
    expect(full.length).toBeGreaterThan(50);
  });

  it('has quite different kits close to the best', () => {
    const different: Array<DuelKit> = [];
    for (const {kit, points} of full) {
      if (
        points >= 0.9 * best &&
        different.every((other) => apart(kit, other) >= 4)
      ) {
        different.push(kit);
      }
    }
    expect(different.length).toBeGreaterThanOrEqual(3);
  });

  // Everything, or only what works down to a cold that a visitor could guess.
  it.each([Infinity, -5, -10, -20])(
    'does not reward a simple rule for what works at %d °C',
    (degrees) => {
      const {budgetUsd, maxWeightGrams} = MISSIONS[place];
      const rules = [
        worth,
        (one: Question) => worth(one) / facts(one.slug).priceUsd,
        (one: Question) => worth(one) / facts(one.slug).weightGrams,
        (one: Question) =>
          worth(one) /
          (facts(one.slug).priceUsd / budgetUsd +
            facts(one.slug).weightGrams / maxWeightGrams),
        (one: Question) => -facts(one.slug).operatingC[0],
        (one: Question) => -facts(one.slug).priceUsd,
      ];
      for (const rule of rules) {
        expect(greedy(rule, degrees) / best).toBeLessThan(0.96);
      }
    },
  );

  it('has something to lose for most kits, and for good ones too', () => {
    const loses = ({answers}: (typeof full)[number]) =>
      answers.some(({lost}) => lost > 0);
    const good = full.filter(({points}) => points >= 0.9 * best);
    expect(full.filter(loses).length / full.length).toBeGreaterThan(0.8);
    expect(good.filter(loses).length / good.length).toBeGreaterThan(0.6);
  });

  it('is limited by the weight as well as by the budget', () => {
    const tooHeavy = full.filter(({kit}) =>
      questions.some(({slug}) =>
        kitProblem(place, [...kit, slug])?.startsWith('The kit weighs'),
      ),
    );
    expect(tooHeavy.length / full.length).toBeGreaterThan(0.25);
  });

  it('is clearly worse for a kit thrown together', () => {
    const mean = full.reduce((sum, {points}) => sum + points, 0) / full.length;
    expect(mean / best).toBeLessThan(0.75);
  });

  it('hardly ever ends without a winner', () => {
    let draws = 0;
    let pairs = 0;
    for (const [index, kit] of full.entries()) {
      for (const other of full.slice(index + 1)) {
        pairs += 1;
        if (compareKits(kit, other) === 0) draws += 1;
      }
    }
    expect(draws / pairs).toBeLessThan(0.001);
  });

  it('gives the fixed rules a fair chance, and no sure win', () => {
    const {points} = tryKit(place, packByRules(place));
    const beaten = full.filter((kit) => kit.points < points).length;
    // About an even game at least, for a visitor who packs without a thought.
    expect(beaten / full.length).toBeGreaterThan(0.45);
    expect(points).toBeLessThan(best);
  });

  it('gets worse on the way', () => {
    const degrees = arrivalsC(place);
    expect(Math.min(...degrees)).toBeLessThan(degrees[0]!);
  });
});
