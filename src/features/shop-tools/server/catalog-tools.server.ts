import type {McpServer} from '@modelcontextprotocol/server';
import type {Instrument} from '#/features/catalog/data/instruments';
import type {Stock} from '#/features/catalog/utils/search-catalog';
import type {InstrumentFacts} from '#/features/shop-tools/schemas/tool-schemas';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {readStock} from '#/features/catalog/server/stock.server';
import {searchCatalog} from '#/features/catalog/utils/search-catalog';
import {guidesFor} from '#/features/guides/data/guides';
import {
  TOOL,
  TOOL_TITLES,
  ToolInputs,
  ToolResults,
} from '#/features/shop-tools/schemas/tool-schemas';
import {guideFacts} from '#/features/shop-tools/server/guide-tools.server';
import {READS, answer} from '#/features/shop-tools/server/tool-answer.server';
import {formatUnit} from '#/utils/format';
import {Refusal} from '#/utils/refusal';

const measures = ({measure}: Instrument) => {
  const {quantity, min, max, unit, resolution, accuracy} = measure;
  return `${quantity} from ${min} to ${formatUnit(max, unit)}, to the nearest ${formatUnit(resolution, unit)}, ${accuracy}`;
};

const instrumentFacts = (item: Instrument, stock: Stock): InstrumentFacts => ({
  slug: item.slug,
  name: item.name,
  url: `/instruments/${item.slug}`,
  category: item.category,
  environments: [...item.environments],
  summary: item.summary,
  priceUsd: item.priceUsd,
  weightGrams: item.weightGrams,
  batteryHours: item.batteryHours,
  ipRating: item.ipRating,
  operatingC: [...item.operatingC],
  measures: measures(item),
  available: stock[item.slug] ?? 0,
});

const knownInstrument = (slug: string) => {
  const found = instrumentBySlug(slug);
  if (found) return found;
  throw new Refusal(
    `There is no instrument with the slug "${slug}". Use a slug from ${TOOL.searchInstruments}.`,
  );
};

/** `visitorId` is null for a caller without the cookie, such as a connector. */
export const addCatalogTools = (
  server: McpServer,
  visitorId: string | null,
) => {
  server.registerTool(
    TOOL.searchInstruments,
    {
      title: TOOL_TITLES[TOOL.searchInstruments],
      description:
        'Search the instruments Meridian sells, best match first. Send only filters the visitor asked for, since each one narrows the results. With no match, drop the least important filter and search again.',
      annotations: READS,
      inputSchema: ToolInputs.searchInstruments,
      outputSchema: ToolResults.searchInstruments,
    },
    ({limit = 5, ...filters}) =>
      answer(async () => {
        const stock = await readStock(visitorId);
        const found = searchCatalog(filters, stock);
        return {
          instruments: found
            .slice(0, limit)
            .map((item) => instrumentFacts(item, stock)),
          matches: found.length,
        };
      }),
  );

  server.registerTool(
    TOOL.getInstrument,
    {
      title: TOOL_TITLES[TOOL.getInstrument],
      description:
        'Every published fact about one instrument, its free units, and the guides that cover it.',
      annotations: READS,
      inputSchema: ToolInputs.getInstrument,
      outputSchema: ToolResults.getInstrument,
    },
    ({slug}) =>
      answer(async () => ({
        instrument: instrumentFacts(
          knownInstrument(slug),
          await readStock(visitorId),
        ),
        guides: guidesFor(slug).map(guideFacts),
      })),
  );

  server.registerTool(
    TOOL.compareInstruments,
    {
      title: TOOL_TITLES[TOOL.compareInstruments],
      description:
        'Two to four instruments side by side, with the cheapest and the lightest named.',
      annotations: READS,
      inputSchema: ToolInputs.compareInstruments,
      outputSchema: ToolResults.compareInstruments,
    },
    ({slugs}) =>
      answer(async () => {
        const items = [...new Set(slugs)].map(knownInstrument);
        const stock = await readStock(visitorId);
        const least = (key: 'priceUsd' | 'weightGrams') =>
          items.reduce((a, b) => (b[key] < a[key] ? b : a)).slug;
        return {
          instruments: items.map((item) => instrumentFacts(item, stock)),
          cheapest: least('priceUsd'),
          lightest: least('weightGrams'),
        };
      }),
  );
};
