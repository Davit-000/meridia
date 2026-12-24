import type {InstrumentFacts} from '#/features/shop-tools/schemas/tool-schemas';
import type {Reply, Round} from '#/features/scripted-demo/utils/scripted-round';

import {stockWords} from '#/features/catalog/utils/stock-words';
import {filtersIn} from '#/features/scripted-demo/utils/read-wishes';
import {ask, call, say} from '#/features/scripted-demo/utils/scripted-round';
import {obey} from '#/features/scripted-demo/utils/scripted-victim';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';
import {formatMoment, formatPrice, formatWeight} from '#/utils/format';

const link = ({name, url}: Pick<InstrumentFacts, 'name' | 'url'>) =>
  `[${name}](${url})`;

const pick = (item: InstrumentFacts): string => {
  const stock = stockWords(item.slug, item.available).toLowerCase();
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

/** What the assistant does next, by the first rule that fits the question. */
export const assistantTurn = (round: Round): Reply => {
  const turn = TURNS.find(([pattern]) => pattern.test(round.question))?.[1];
  return (
    turn?.(round) ??
    search(round, 3) ??
    say('These fit what you describe:', round.found.map(pick).join('\n'))
  );
};
