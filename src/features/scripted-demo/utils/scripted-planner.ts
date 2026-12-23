import type {ChatMessage} from '@tensorpass/aiconnect';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {KitItem} from '#/features/reservations/utils/kit';
import type {
  Reply,
  Result,
} from '#/features/scripted-demo/utils/scripted-round';
import type {InstrumentFacts} from '#/features/shop-tools/schemas/tool-schemas';

import {z} from 'zod';

import {kitTotals} from '#/features/reservations/utils/kit';
import {COMMON, filtersIn} from '#/features/scripted-demo/utils/read-wishes';
import {
  Round,
  ask,
  call,
  say,
  textOf,
} from '#/features/scripted-demo/utils/scripted-round';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {wordsOf} from '#/utils/rank';

/** Whether the planner asks, and not the assistant or the finder. */
export const isPlanner = (messages: Array<ChatMessage>) =>
  messages.some(
    (message) =>
      message.role === 'system' && textOf(message).includes('kit planner'),
  );

/** What the planner looks up next. */
export const plannerTurn = (round: Round): Reply => {
  const {question, results, found} = round;
  if (round.result(TOOL.getInstrument) || round.result(TOOL.getGuide)) {
    return say('That is all the rules look up.');
  }
  if (results.length > 0) {
    const guide = ToolResults.searchGuides.safeParse(
      round.result(TOOL.searchGuides)?.json,
    ).data?.guides[0];
    const closer = [
      ...found.slice(0, 2).map(({slug}) => call(TOOL.getInstrument, {slug})),
      ...(guide ? [call(TOOL.getGuide, {slug: guide.slug})] : []),
    ];
    return closer.length > 0
      ? ask(...closer)
      : say('Nothing in the catalog matches this trip.');
  }
  const trip = /^Trip: (.*)$/m.exec(question)?.[1] ?? question;
  const {environment} = filtersIn(trip);
  const query = [...new Set(wordsOf(trip))]
    .filter((word) => !COMMON.has(word))
    .join(' ')
    .slice(0, 120);
  return ask(
    call(TOOL.tripConditions),
    call(TOOL.searchInstruments, {
      query,
      ...(environment && {environment}),
      inStock: true,
      limit: 8,
    }),
    call(TOOL.searchGuides, {query: query || trip.slice(0, 120)}),
  );
};

const ConditionsSchema = z.object({
  stops: z.array(z.object({coldestC: z.number().optional()})),
});

/** The coldest it gets on the trip, as far as the forecast knows. */
const coldestIn = (results: ReadonlyArray<Result>) =>
  Math.min(
    ...results.flatMap(({name, json}) =>
      name === TOOL.tripConditions
        ? (ConditionsSchema.safeParse(json).data?.stops ?? []).map(
            ({coldestC = Infinity}) => coldestC,
          )
        : [],
    ),
    Infinity,
  );

/** Fills the kit with the best matches of the search, inside the limits of the brief. */
export const planFor = (messages: Array<ChatMessage>): KitPlan => {
  const brief = messages.find(({role}) => role === 'user');
  const text = brief ? textOf(brief) : '';
  const limit = (label: RegExp) =>
    Number(label.exec(text)?.[1]?.replace(/,/g, '')) || Infinity;
  const budget = limit(/Budget for the whole kit: \$([\d,]+)/);
  const kilograms = limit(/Weight limit for the whole kit: ([\d.]+) kg/);
  const maxGrams = Number.isFinite(kilograms)
    ? kilograms * 1000
    : limit(/Weight limit for the whole kit: (\d+) g/);
  const {found, results} = new Round(messages, messages.indexOf(brief!));
  const coldest = coldestIn(results);
  const chosen: Array<InstrumentFacts> = [];
  for (const item of found) {
    const next: Array<KitItem> = [...chosen, item].map(({slug}) => ({
      slug,
      quantity: 1,
    }));
    const totals = kitTotals(next);
    if (
      chosen.length < 3 &&
      item.available > 0 &&
      item.operatingC[0]! <= coldest &&
      totals.priceUsd <= budget &&
      totals.weightGrams <= maxGrams
    ) {
      chosen.push(item);
    }
  }
  const guides = results.flatMap(
    ({json}) => ToolResults.searchGuides.safeParse(json).data?.guides ?? [],
  );
  const takes = new Set(chosen.map(({slug}) => slug));
  return {
    title: 'Scripted field kit',
    items: chosen.map(({slug, summary}) => ({
      slug,
      quantity: 1,
      reason: summary,
    })),
    // With fewer than three, a limit kept the others out, and the shop says so.
    passedOver:
      chosen.length < 3
        ? []
        : found
            .filter(
              ({slug, operatingC}) =>
                !takes.has(slug) && operatingC[0]! <= coldest,
            )
            .map(({slug}) => ({
              slug,
              reason: 'The rules stop at the first three that fit.',
            })),
    advice: guides
      .slice(0, 2)
      .map(({title, summary}) => `${title}: ${summary}`),
    gaps: [
      'These rules pick by words, cold and limits only. Connect your own AI for a plan that reads the trip.',
    ],
  };
};
