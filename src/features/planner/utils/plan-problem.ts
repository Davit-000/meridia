import type {Trip} from '#/features/planner/forms/trip-form/trip-form.schema';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {FitCheck} from '#/features/trips/utils/instrument-checks';
import type {Stock} from '#/features/catalog/utils/search-catalog';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {
  MAX_KIT_LINES,
  MOST_UNITS,
} from '#/features/reservations/schemas/kit-schema';
import {kitTotals} from '#/features/reservations/utils/kit';
import {formatPrice, formatWeight} from '#/utils/format';

type Checked = readonly [
  plan: Pick<KitPlan, 'items'>,
  /** Only what the tools returned, so an invented slug is caught. */
  stock: Stock,
  limits: Partial<Trip>,
  checkFit?: FitCheck,
];

/** One thing that is wrong, in words for the model and for the visitor. */
type Problem = Readonly<{toModel: string; toVisitor: string}>;

const same = (words: string): Problem => ({toModel: words, toVisitor: words});

const problemsOf = ([
  {items},
  stock,
  {budgetUsd = Infinity, maxWeightGrams = Infinity},
  checkFit = () => null,
]: Checked) => {
  const problems = items.flatMap(({slug, quantity}): Problem | [] => {
    const left = stock[slug];
    const name = instrumentBySlug(slug)?.name;
    if (left === undefined) {
      const known = Object.keys(stock).join(', ');
      return {
        toModel: `${slug} was not returned by any search. ${known ? `Use only: ${known}.` : 'None returned an instrument, so leave items empty.'}`,
        // What a model made up is not repeated to the visitor.
        toVisitor: name
          ? `The AI took the ${name} without looking it up.`
          : 'The AI named an instrument that the shop does not have.',
      };
    }
    const called = name ?? slug;
    const fit = checkFit(slug);
    if (fit && !fit.fits) {
      return {
        toModel: `${slug} does not suit the trip. ${fit.text}`,
        toVisitor: `The ${called} does not suit the trip. ${fit.text}`,
      };
    }
    if (quantity > MOST_UNITS) {
      const words = `One kit holds ${MOST_UNITS} of an instrument at most, and the plan asks for ${quantity}`;
      return {
        toModel: `${words} of ${slug}.`,
        toVisitor: `${words} of the ${called}.`,
      };
    }
    return left < quantity
      ? {
          toModel: `${slug} has ${left} in stock, and the plan asks for ${quantity}.`,
          toVisitor: `You can still reserve ${left} of the ${called}, and the plan asks for ${quantity}.`,
        }
      : [];
  });
  if (new Set(items.map(({slug}) => slug)).size !== items.length) {
    problems.push({
      toModel: 'An instrument appears twice. Use quantity instead.',
      toVisitor: 'An instrument is in the plan twice.',
    });
  }
  if (items.length > MAX_KIT_LINES) {
    problems.push(
      same(
        `The kit has ${items.length} instruments, and ${MAX_KIT_LINES} fit.`,
      ),
    );
  }

  const totals = kitTotals(items);
  if (totals.priceUsd > budgetUsd) {
    problems.push(
      same(
        `The kit costs ${formatPrice(totals.priceUsd)}, over the budget of ${formatPrice(budgetUsd)}.`,
      ),
    );
  }
  if (totals.weightGrams > maxWeightGrams) {
    problems.push(
      same(
        `The kit weighs ${formatWeight(totals.weightGrams)}, over the limit of ${formatWeight(maxWeightGrams)}.`,
      ),
    );
  }
  return problems;
};

/** What the model has to fix before the shop can fulfil the plan, or null. */
export const planProblem = (...checked: Checked) =>
  problemsOf(checked)
    .map(({toModel}) => toModel)
    .join(' ') || null;

/** The same for the visitor, or null. */
export const planRefusal = (...checked: Checked) =>
  problemsOf(checked)
    .map(({toVisitor}) => toVisitor)
    .join(' ') || null;
