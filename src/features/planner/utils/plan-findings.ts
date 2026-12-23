import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {PlanStep} from '#/features/planner/utils/plan-kit';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {kitTotals} from '#/features/reservations/utils/kit';
import {formatPrice, formatWeight} from '#/utils/format';

/** What became of one instrument that a lookup of the plan touched. */
export type Finding = Readonly<{
  slug: string;
  state: 'looking' | 'seen' | 'chosen' | 'passed';
  /** Why it stays behind, and who says so. Missing where nobody gave a reason. */
  reason?: string;
  by?: 'ai' | 'shop';
}>;

/** The instruments a call names itself, before its result is there. */
const namedIn = ({arguments: {slug, slugs}}: PlanStep) =>
  [slug, slugs]
    .flat()
    .filter(
      (named): named is string =>
        typeof named === 'string' && instrumentBySlug(named) !== undefined,
    );

/** Whether an instrument can work on the trip, as far as the shop knows. */
export type FitCheck = (
  slug: string,
) => Readonly<{fits: boolean; text: string}> | null;

/** What the shop can tell for itself about an instrument that stays behind. */
const shopReason = (
  slug: string,
  available: number,
  {items}: KitPlan,
  {budgetUsd = Infinity, maxWeightGrams = Infinity}: Trip,
  checkFit: FitCheck,
) => {
  const fit = checkFit(slug);
  if (fit && !fit.fits) return fit.text;
  if (available < 1) return 'Out of stock.';
  const {priceUsd, weightGrams} = kitTotals([...items, {slug, quantity: 1}]);
  if (priceUsd > budgetUsd) {
    return `With it the kit would cost ${formatPrice(priceUsd)}, over your ${formatPrice(budgetUsd)}.`;
  }
  if (weightGrams > maxWeightGrams) {
    return `With it the kit would weigh ${formatWeight(weightGrams)}, over your ${formatWeight(maxWeightGrams)}.`;
  }
  return undefined;
};

/**
 * Every instrument the lookups touched, in the order they did. An instrument no
 * result held is not here, so nothing is said of it.
 */
export const findingsOf = (
  steps: ReadonlyArray<PlanStep>,
  trip: Trip,
  plan?: KitPlan,
  checkFit: FitCheck = () => null,
): ReadonlyArray<Finding> => {
  const available = new Map<string, number>();
  const looking = new Set<string>();
  for (const step of steps) {
    if (step.status === 'running') {
      namedIn(step).forEach((slug) => looking.add(slug));
    }
    step.found.forEach((item) => available.set(item.slug, item.available));
  }

  const slugs = [...new Set([...available.keys(), ...looking])];
  return slugs.map((slug): Finding => {
    if (!plan) return {slug, state: looking.has(slug) ? 'looking' : 'seen'};
    if (plan.items.some((item) => item.slug === slug)) {
      return {slug, state: 'chosen'};
    }
    const given = plan.passedOver?.find((item) => item.slug === slug)?.reason;
    if (given) return {slug, state: 'passed', reason: given, by: 'ai'};
    const checked = shopReason(
      slug,
      available.get(slug) ?? 0,
      plan,
      trip,
      checkFit,
    );
    return checked
      ? {slug, state: 'passed', reason: checked, by: 'shop'}
      : {slug, state: 'passed'};
  });
};
