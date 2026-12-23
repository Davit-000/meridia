import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {FitCheck} from '#/features/trips/utils/instrument-checks';
import type {Stock} from '#/features/catalog/utils/search-catalog';

import {kitTotals} from '#/features/reservations/utils/kit';
import {formatPrice, formatWeight} from '#/utils/format';

/**
 * What the model has to fix before the shop can fulfil the plan, or null.
 * `stock` holds only what the tools returned, so an invented slug is caught.
 */
export const planProblem = (
  {items}: Pick<KitPlan, 'items'>,
  stock: Stock,
  {budgetUsd = Infinity, maxWeightGrams = Infinity}: Partial<Trip>,
  checkFit: FitCheck = () => null,
) => {
  const problems = items.flatMap(({slug, quantity}) => {
    const left = stock[slug];
    if (left === undefined) {
      const known = Object.keys(stock).join(', ');
      return `${slug} was not returned by any search. ${known ? `Use only: ${known}.` : 'None returned an instrument, so leave items empty.'}`;
    }
    const fit = checkFit(slug);
    if (fit && !fit.fits) return `${slug} does not suit the trip. ${fit.text}`;
    return left < quantity
      ? `${slug} has ${left} in stock, and the plan asks for ${quantity}.`
      : [];
  });
  if (new Set(items.map(({slug}) => slug)).size !== items.length) {
    problems.push('An instrument appears twice. Use quantity instead.');
  }

  const totals = kitTotals(items);
  if (totals.priceUsd > budgetUsd) {
    problems.push(
      `The kit costs ${formatPrice(totals.priceUsd)}, over the budget of ${formatPrice(budgetUsd)}.`,
    );
  }
  if (totals.weightGrams > maxWeightGrams) {
    problems.push(
      `The kit weighs ${formatWeight(totals.weightGrams)}, over the limit of ${formatWeight(maxWeightGrams)}.`,
    );
  }
  return problems.length > 0 ? problems.join(' ') : null;
};
