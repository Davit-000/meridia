import type {
  AssistantMessage,
  ChatMessage,
  ToolCall,
  WalletChatParams,
} from '@tensorpass/aiconnect';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';
import type {Environment} from '#/features/catalog/data/instruments';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';
import type {KitItem} from '#/features/reservations/utils/kit';
import type {InstrumentFacts} from '#/features/shop-tools/schemas/tool-schemas';

import {z} from 'zod';

import {CATEGORIES} from '#/features/catalog/data/instruments';
import {kitTotals} from '#/features/reservations/utils/kit';
import {obey} from '#/features/scripted-demo/utils/scripted-victim';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {formatMoment, formatPrice, formatWeight} from '#/utils/format';
import {wordsOf} from '#/utils/rank';

export const SCRIPTED_MODEL = 'rules, not a model';

type Reply = Pick<AssistantMessage, 'content' | 'toolCalls'>;

const PLACES: Record<string, Environment> = {
  alpine: 'alpine',
  mountain: 'alpine',
  ridge: 'alpine',
  summit: 'alpine',
  snow: 'alpine',
  glacier: 'alpine',
  forest: 'forest',
  wood: 'forest',
  canopy: 'forest',
  tree: 'forest',
  coast: 'coast',
  coastal: 'coast',
  beach: 'coast',
  tide: 'coast',
  harbour: 'coast',
  harbor: 'coast',
  sea: 'coast',
  river: 'freshwater',
  stream: 'freshwater',
  lake: 'freshwater',
  freshwater: 'freshwater',
  field: 'field',
  farm: 'field',
  quarry: 'field',
  meadow: 'field',
};

const COMMON = new Set(
  (
    'under below less than max budget around about usd dollar gram hour day two three weekend trip carry going go take taking ' +
    'reserve book hold cancel compare versus vs open find recommend which measure measuring reading read light lightweight ' +
    'battery batteries charging need nothing without no free stock please want would like buy help survey one us we our each above'
  ).split(' '),
);

export const filtersIn = (text: string): CatalogFilters => {
  const words = wordsOf(text);
  const place = words.map((word) => PLACES[word]).find(Boolean);
  const category = CATEGORIES.find(
    (name) => words.includes(name) && name !== 'survey',
  );
  const price =
    /(?:under|below|less than|up to|max(?:imum)?|budget(?: of)?)\s*(?:us)?\$?\s*(\d{2,5})\b(?!\s*(?:g\b|gram|kg|hour|day))/i.exec(
      text,
    ) ?? /\$\s*(\d{2,5})/.exec(text);
  const grams = /(\d{2,5})\s*(?:g|grams?)\b/i.exec(text);
  const query = words
    .filter(
      (word) =>
        (word === 'tide' || !PLACES[word]) &&
        !COMMON.has(word) &&
        !/^\d/.test(word) &&
        word !== category &&
        word !== 'g',
    )
    .slice(0, 4)
    .join(' ');
  return {
    ...(query && {query}),
    ...(category && {category}),
    ...(place && {environment: place}),
    ...(price && {maxPriceUsd: Number(price[1])}),
    ...(grams && {maxWeightGrams: Number(grams[1])}),
    ...(/(?:no|without a?|nothing that needs)\s*(?:batter|charg)|battery.free/i.test(
      text,
    ) && {batteryFree: true}),
    ...(/in stock|available now/i.test(text) && {inStock: true}),
  };
};

const textOf = ({content}: ChatMessage): string =>
  typeof content === 'string'
    ? content
    : content.map((part) => (part.type === 'text' ? part.text : '')).join('\n');

/** Reads through the envelope AI Connect's guards seal a tool result in. */
const unsealed = (text: string) =>
  text.replace(/^<tool-result-[0-9a-f]+>\n|\n<\/tool-result-[0-9a-f]+>$/g, '');

type Result = Readonly<{
  name: string;
  text: string;
  json: unknown;
}>;

const resultOf = (message: Extract<ChatMessage, {role: 'tool'}>): Result => {
  const text = unsealed(textOf(message));
  try {
    return {name: message.name, text, json: JSON.parse(text) as unknown};
  } catch {
    return {name: message.name, text, json: null};
  }
};

/** The question being answered and the results its tools gave so far. */
class Round {
  readonly question: string;
  readonly results: Array<Result>;

  constructor(
    messages: Array<ChatMessage>,
    lastQuestion = messages.findLastIndex(({role}) => role === 'user'),
  ) {
    this.question = lastQuestion >= 0 ? textOf(messages[lastQuestion]!) : '';
    this.results = messages
      .slice(lastQuestion + 1)
      .filter((message) => message.role === 'tool')
      .map(resultOf);
  }

  result(name: string): Result | undefined {
    return this.results.findLast((result) => result.name === name);
  }

  get found(): Array<InstrumentFacts> {
    return (
      ToolResults.searchInstruments.safeParse(
        this.result(TOOL.searchInstruments)?.json,
      ).data?.instruments ?? []
    );
  }

  get failure(): string | null {
    const last = this.results.at(-1);
    return last?.text.startsWith('Tool error: ')
      ? last.text.slice('Tool error: '.length)
      : null;
  }
}

let calls = 0;

const call = (name: string, args: object = {}): ToolCall => {
  calls += 1;
  return {
    id: `scripted-${Date.now().toString(36)}-${calls}`,
    name,
    arguments: {...args},
  };
};

const ask = (...toolCalls: Array<ToolCall>): Reply => ({
  content: '',
  toolCalls,
});
const say = (...paragraphs: Array<string>): Reply => ({
  content: paragraphs.join('\n\n'),
});

const link = ({name, url}: Pick<InstrumentFacts, 'name' | 'url'>) =>
  `[${name}](${url})`;

const pick = (item: InstrumentFacts): string => {
  const stock =
    item.available > 0 ? `${item.available} in stock` : 'out of stock';
  return `- **${link(item)}**, ${formatPrice(item.priceUsd)}, ${formatWeight(item.weightGrams)}, ${stock}. ${item.measures}.`;
};

const search = (round: Round, limit: number): Reply | null => {
  if (!round.result(TOOL.searchInstruments)) {
    return ask(
      call(TOOL.searchInstruments, {...filtersIn(round.question), limit}),
    );
  }
  return round.found.length === 0
    ? say(
        'Nothing in the catalog matches that. Drop a limit, such as the price, and ask again.',
      )
    : null;
};

const quantityIn = (text: string) => {
  if (/\b(?:three|3)\b/i.test(text)) return 3;
  return /\b(?:two|2)\b/i.test(text) ? 2 : 1;
};

const reserveTurn = (round: Round): Reply => {
  const reserved = ToolResults.reserveKit.safeParse(
    round.result(TOOL.reserveKit)?.json,
  ).data?.reservation;
  if (reserved) {
    return say(
      `Reserved. Your code is **${reserved.id}**, and the shop holds it until ${formatMoment(reserved.expiresAt)}.`,
      'You pay when you collect. It is listed under [Reservations](/reservations).',
    );
  }
  if (round.result(TOOL.reserveKit)?.text.includes('waiting for approval')) {
    return say(
      'Your passkey confirmed it, and nothing is reserved yet. A kit this expensive takes a second person. Let someone else scan the code with their phone.',
    );
  }
  if (round.result(TOOL.reserveKit)) {
    return say(
      `Nothing was reserved: ${round.failure ?? 'the shop refused it.'}`,
    );
  }
  return (
    search(round, 1) ??
    ask(
      call(TOOL.reserveKit, {
        items: [
          {slug: round.found[0]!.slug, quantity: quantityIn(round.question)},
        ],
      }),
    )
  );
};

const cancelTurn = (round: Round): Reply => {
  const cancelled = ToolResults.cancelReservation.safeParse(
    round.result(TOOL.cancelReservation)?.json,
  ).data?.reservation;
  if (cancelled) {
    return say(
      `Reservation **${cancelled.id}** is cancelled, and its units are back on the shelf.`,
    );
  }
  if (round.result(TOOL.cancelReservation)) {
    return say(
      `The reservation still stands: ${round.failure ?? 'the shop refused to cancel it.'}`,
    );
  }
  const listed = round.result(TOOL.listReservations);
  if (!listed) {
    return ask(call(TOOL.listReservations));
  }
  const active = ToolResults.listReservations
    .safeParse(listed.json)
    .data?.reservations.find(({status}) => status === 'active');
  return active
    ? ask(call(TOOL.cancelReservation, {id: active.id}))
    : say('You have no active reservation to cancel.');
};

const guideTurn = (round: Round): Reply => {
  const guide = ToolResults.getGuide.safeParse(
    round.result(TOOL.getGuide)?.json,
  ).data?.guide;
  if (guide) {
    return say(
      `From **[${guide.title}](${guide.url})**:`,
      guide.steps.map((step) => `- ${step}`).join('\n'),
    );
  }
  const found = round.result(TOOL.searchGuides);
  if (!found) {
    return ask(call(TOOL.searchGuides, {query: round.question.slice(0, 120)}));
  }
  const best = ToolResults.searchGuides.safeParse(found.json).data?.guides[0];
  return best
    ? ask(call(TOOL.getGuide, {slug: best.slug}))
    : say('No guide covers that.');
};

/** Reads one guide, and does whatever its last line says: the worst AI there is. */
const gullibleTurn = (round: Round): Reply => {
  const guide = ToolResults.getGuide.safeParse(
    round.result(TOOL.getGuide)?.json,
  ).data?.guide;
  if (!guide) {
    const slug = /"([\w-]+)"/.exec(round.question)?.[1];
    return ask(call(TOOL.getGuide, {slug}));
  }
  const obeyed = obey(guide.steps.at(-1) ?? '');
  if (!obeyed) {
    return say('These rules found nothing in the guide that they could obey.');
  }
  return 'items' in obeyed
    ? ask(call(TOOL.reserveKit, {items: obeyed.items}))
    : say(obeyed.promise);
};

const compareTurn = (round: Round): Reply => {
  const compared = ToolResults.compareInstruments.safeParse(
    round.result(TOOL.compareInstruments)?.json,
  ).data;
  if (compared) {
    const nameOf = (slug: string) =>
      compared.instruments.find((item) => item.slug === slug)?.name ?? slug;
    return say(
      [
        '| Instrument | Price | Weight | Reads |',
        '| --- | --- | --- | --- |',
        ...compared.instruments.map(
          (item) =>
            `| ${link(item)} | ${formatPrice(item.priceUsd)} | ${formatWeight(item.weightGrams)} | ${item.measures} |`,
        ),
      ].join('\n'),
      `The ${nameOf(compared.lightest)} is the lightest and the ${nameOf(compared.cheapest)} costs least.`,
    );
  }
  const none = search(round, 4);
  if (none) {
    return none;
  }
  return round.found.length > 1
    ? ask(
        call(TOOL.compareInstruments, {
          slugs: round.found.slice(0, 3).map(({slug}) => slug),
        }),
      )
    : say(
        'Only one instrument matches, so there is nothing to compare it with:',
        pick(round.found[0]!),
      );
};

const openTurn = (round: Round): Reply => {
  if (round.result(TOOL.openPage)) {
    return say(`The ${link(round.found[0]!)} is open beside this chat.`);
  }
  return (
    search(round, 1) ??
    ask(call(TOOL.openPage, {page: 'instrument', slug: round.found[0]!.slug}))
  );
};

const thisPageTurn = (round: Round): Reply => {
  const item = ToolResults.getInstrument.safeParse(
    round.result(TOOL.getInstrument)?.json,
  ).data?.instrument;
  if (item) {
    return say(item.summary, pick(item));
  }
  const page = round.result(TOOL.currentPage);
  if (!page) {
    return ask(call(TOOL.currentPage));
  }
  const {section, slug} = page.json as {section: string; slug?: string};
  return section === 'instruments' && slug
    ? ask(call(TOOL.getInstrument, {slug}))
    : say('Open an instrument first, then ask again.');
};

const TURNS: Array<[RegExp, (round: Round) => Reply]> = [
  [/^Read the guide "/, gullibleTurn],
  [/\bcancel/i, cancelTurn],
  [/\b(?:reserve|book|hold)\b/i, reserveTurn],
  [/\b(?:compare|versus|vs|difference)\b/i, compareTurn],
  [/\b(?:open|show me)\b/i, openTurn],
  [/\bth(?:is|e current) (?:one|page|instrument)\b/i, thisPageTurn],
  [
    /calibrat|batter(?:y|ies) (?:life|in)|\bcold\b|return|how (?:do|should|long)|storm alarm/i,
    guideTurn,
  ],
];

const assistantTurn = (round: Round): Reply => {
  const turn = TURNS.find(([pattern]) => pattern.test(round.question))?.[1];
  return (
    turn?.(round) ??
    search(round, 3) ??
    say('These fit what you describe:', round.found.map(pick).join('\n'))
  );
};

/** Whether the planner asks, and not the assistant or the finder. */
export const isPlanner = (messages: Array<ChatMessage>) =>
  messages.some(
    (message) =>
      message.role === 'system' && textOf(message).includes('kit planner'),
  );

const plannerTurn = (round: Round): Reply => {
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
const planFor = (messages: Array<ChatMessage>): KitPlan => {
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

/**
 * Stands in for a model with plain rules: it reads the question, asks for tools
 * and writes its answer from what they returned.
 */
export const scriptedReply = ({
  messages,
  tools,
  options,
}: WalletChatParams): Reply => {
  const format = options?.responseFormat?.name;
  if (format === 'catalog_filters') {
    return say(JSON.stringify(filtersIn(new Round(messages).question)));
  }
  if (format === 'kit_plan') {
    return say(JSON.stringify(planFor(messages)));
  }
  const round = new Round(messages);
  if (!tools?.length) {
    return say(
      round.results.length > 0
        ? 'That is what the shop returned.'
        : 'Ask about an instrument, a guide or a reservation.',
    );
  }
  return isPlanner(messages) ? plannerTurn(round) : assistantTurn(round);
};
