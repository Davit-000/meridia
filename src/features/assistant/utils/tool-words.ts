import type {ToolCall} from '@tensorpass/aiconnect';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {PageSchema} from '#/features/assistant/utils/page-tools';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {guideBySlug} from '#/features/guides/data/guides';
import {
  TOOL,
  TOOL_TITLES,
  ToolInputs,
} from '#/features/shop-tools/schemas/tool-schemas';
import {formatPrice, formatWeight} from '#/utils/format';

/** What a call does, and what it did. The object follows, when there is one. */
type Verb = readonly [does: string, did: string];

type Words = Readonly<{verb: Verb; object?: string}>;

// A model can make up a slug. The page never repeats one that is not ours.
const instrument = (slug: string) =>
  instrumentBySlug(slug)?.name ?? 'an instrument the shop does not have';
const guide = (slug: string) => {
  const title = guideBySlug(slug)?.title;
  return title ? `the guide “${title}”` : 'a guide the shop does not have';
};

const inAList = (names: ReadonlyArray<string>) =>
  new Intl.ListFormat('en-GB').format(names);

const PAGE_NAMES = {
  game: 'the game',
  planner: 'the planner',
  'rob-the-shop': 'Rob us',
  catalog: 'the catalog',
  guides: 'the guides',
  reservations: 'Reservations',
  'under-the-hood': 'Under the hood',
};

const filtersInWords = (filters: CatalogFilters) =>
  [
    filters.query && `“${filters.query}”`,
    filters.category,
    filters.environment,
    filters.maxPriceUsd && `up to ${formatPrice(filters.maxPriceUsd)}`,
    filters.maxWeightGrams && `up to ${formatWeight(filters.maxWeightGrams)}`,
    filters.batteryFree && 'no battery',
    filters.inStock && 'in stock',
  ]
    .filter(Boolean)
    .join(', ');

/** Follows the contract of the tools. Arguments that break it say nothing. */
const wordsFor = ({name, arguments: args}: Call): Words | undefined => {
  switch (name) {
    case TOOL.searchInstruments: {
      const filters = ToolInputs.searchInstruments.safeParse(args).data;
      const wanted = filters && filtersInWords(filters);
      return {
        verb: ['Search the catalog', 'Searched the catalog'],
        object: wanted ? `for ${wanted}` : '',
      };
    }
    case TOOL.getInstrument: {
      const input = ToolInputs.getInstrument.safeParse(args).data;
      return {
        verb: ['Read', 'Read'],
        object: input ? instrument(input.slug) : 'an instrument',
      };
    }
    case TOOL.compareInstruments: {
      const input = ToolInputs.compareInstruments.safeParse(args).data;
      return {
        verb: ['Compare', 'Compared'],
        object: input ? inAList(input.slugs.map(instrument)) : 'instruments',
      };
    }
    case TOOL.searchGuides: {
      const input = ToolInputs.searchGuides.safeParse(args).data;
      return {
        verb: ['Search the guides', 'Searched the guides'],
        object: input ? `for “${input.query}”` : '',
      };
    }
    case TOOL.getGuide: {
      const input = ToolInputs.getGuide.safeParse(args).data;
      return {
        verb: ['Read', 'Read'],
        object: input ? guide(input.slug) : 'a guide',
      };
    }
    case TOOL.listReservations:
      return {verb: ['Read your reservations', 'Read your reservations']};
    case TOOL.reserveKit: {
      const input = ToolInputs.reserveKit.safeParse(args).data;
      return {
        verb: ['Reserve', 'Reserved'],
        object: input
          ? inAList(
              input.items.map(
                ({slug, quantity}) => `${quantity} × ${instrument(slug)}`,
              ),
            )
          : 'instruments',
      };
    }
    case TOOL.cancelReservation: {
      const input = ToolInputs.cancelReservation.safeParse(args).data;
      return {
        verb: ['Cancel', 'Cancelled'],
        object: input ? `reservation ${input.id}` : 'a reservation',
      };
    }
    case TOOL.currentPage:
      return {verb: ['Check the open page', 'Checked the open page']};
    case TOOL.openPage: {
      const {page, slug = ''} = PageSchema.safeParse(args).data ?? {};
      return {
        verb: ['Open', 'Opened'],
        object:
          page === undefined
            ? 'a page'
            : page === 'instrument'
              ? instrument(slug)
              : page === 'guide'
                ? guide(slug)
                : PAGE_NAMES[page],
      };
    }
  }
};

type Call = Pick<ToolCall, 'name' | 'arguments'>;

/** One call of a tool in words, for a visitor. Under the hood has it raw. */
export const toolWords = (call: Call, done: boolean) => {
  const words = wordsFor(call);
  if (!words) return TOOL_TITLES[call.name] ?? 'Use a tool';
  const {verb, object} = words;
  return [verb[done ? 1 : 0], object].filter(Boolean).join(' ');
};
