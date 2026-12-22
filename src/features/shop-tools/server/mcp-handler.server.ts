import {McpServer, createMcpHandler} from '@modelcontextprotocol/server';
import {APPROVAL_TOKEN_META} from '@tensorpass/aiconnect/approval-token';

import type {Guide} from '#/features/guides/data/guides';
import type {Instrument} from '#/features/catalog/data/instruments';
import type {Stock} from '#/features/catalog/utils/search-catalog';
import type {
  GuideFacts,
  InstrumentFacts,
} from '#/features/shop-tools/schemas/tool-schemas';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {searchCatalog} from '#/features/catalog/utils/search-catalog';
import {readStock} from '#/features/catalog/server/stock.server';
import {guideBySlug, guidesFor} from '#/features/guides/data/guides';
import {searchGuides} from '#/features/guides/utils/search-guides';
import {requireApproval} from '#/features/reservations/server/approvals.server';
import {
  cancelReservation,
  listReservations,
  reserve,
} from '#/features/reservations/server/reservations.server';
import {visitorIdOf} from '#/features/visitor/server/visitor.server';
import {
  TOOL,
  TOOL_TITLES,
  ToolInputs,
  ToolResults,
} from '#/features/shop-tools/schemas/tool-schemas';
import {formatUnit} from '#/utils/format';
import {Refusal} from '#/utils/refusal';

export const SERVER_CARD = {
  name: 'meridian',
  title: 'Meridian Instruments',
  version: '1.0.0',
  description:
    'Search field instruments and guides, compare them, and reserve a kit to collect.',
};

const READS = {readOnlyHint: true, openWorldHint: false};
const WRITES = {
  readOnlyHint: false,
  idempotentHint: false,
  openWorldHint: false,
};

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

const guideFacts = ({slug, title, summary}: Guide): GuideFacts => ({
  slug,
  title,
  summary,
  url: `/guides/${slug}`,
});

const knownInstrument = (slug: string) => {
  const found = instrumentBySlug(slug);
  if (found) return found;
  throw new Refusal(
    `There is no instrument with the slug "${slug}". Use a slug from ${TOOL.searchInstruments}.`,
  );
};

/** The value as structured content, and as the same JSON for older clients. */
const answer = async <T extends object>(work: () => T | Promise<T>) => {
  try {
    const value = await work();
    return {
      content: [{type: 'text' as const, text: JSON.stringify(value)}],
      structuredContent: value,
    };
  } catch (error) {
    const refused = error instanceof Refusal;
    if (!refused) console.error('MCP tool failed:', error);
    const text = refused
      ? error.message
      : 'The shop could not do this. Nothing was changed.';
    return {isError: true as const, content: [{type: 'text' as const, text}]};
  }
};

const addCatalogTools = (server: McpServer) => {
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
        const stock = await readStock();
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
        instrument: instrumentFacts(knownInstrument(slug), await readStock()),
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
        const stock = await readStock();
        const least = (key: 'priceUsd' | 'weightGrams') =>
          items.reduce((a, b) => (b[key] < a[key] ? b : a)).slug;
        return {
          instruments: items.map((item) => instrumentFacts(item, stock)),
          cheapest: least('priceUsd'),
          lightest: least('weightGrams'),
        };
      }),
  );

  server.registerTool(
    TOOL.searchGuides,
    {
      title: TOOL_TITLES[TOOL.searchGuides],
      description:
        'Search the guides on choosing, calibrating and using instruments, on batteries, and on reservations and returns.',
      annotations: READS,
      inputSchema: ToolInputs.searchGuides,
      outputSchema: ToolResults.searchGuides,
    },
    ({query}) =>
      answer(() => ({
        guides: searchGuides(query).slice(0, 3).map(guideFacts),
      })),
  );

  server.registerTool(
    TOOL.getGuide,
    {
      title: TOOL_TITLES[TOOL.getGuide],
      description:
        'The full steps of one guide. Read it before you give advice on using an instrument.',
      annotations: READS,
      inputSchema: ToolInputs.getGuide,
      outputSchema: ToolResults.getGuide,
    },
    ({slug}) =>
      answer(() => {
        const guide = guideBySlug(slug);
        if (!guide) {
          throw new Refusal(
            `There is no guide with the slug "${slug}". Use a slug from ${TOOL.searchGuides}.`,
          );
        }
        return {guide: {...guideFacts(guide), steps: [...guide.steps]}};
      }),
  );
};

const addReservationTools = (server: McpServer, visitorId: string) => {
  server.registerTool(
    TOOL.listReservations,
    {
      title: TOOL_TITLES[TOOL.listReservations],
      description:
        'The reservations of this visitor, active ones first, with their codes.',
      annotations: READS,
      inputSchema: ToolInputs.listReservations,
      outputSchema: ToolResults.listReservations,
    },
    () =>
      answer(async () => ({reservations: await listReservations(visitorId)})),
  );

  server.registerTool(
    TOOL.reserveKit,
    {
      title: TOOL_TITLES[TOOL.reserveKit],
      description:
        'Hold units for this visitor for 48 hours, to pay for and collect in the shop. Call it only when the visitor asked to reserve. The visitor confirms it with a passkey, so call it directly instead of asking for a yes in the chat first.',
      annotations: {...WRITES, destructiveHint: false},
      inputSchema: ToolInputs.reserveKit,
      outputSchema: ToolResults.reserveKit,
    },
    (args, {mcpReq}) =>
      answer(async () => {
        await requireApproval(visitorId, mcpReq._meta?.[APPROVAL_TOKEN_META], {
          toolName: TOOL.reserveKit,
          arguments: args,
        });
        return {reservation: await reserve(visitorId, args.items)};
      }),
  );

  server.registerTool(
    TOOL.cancelReservation,
    {
      title: TOOL_TITLES[TOOL.cancelReservation],
      description:
        'Cancel one active reservation of this visitor and put its units back on the shelf.',
      annotations: {...WRITES, destructiveHint: true},
      inputSchema: ToolInputs.cancelReservation,
      outputSchema: ToolResults.cancelReservation,
    },
    ({id}) =>
      answer(async () => ({
        reservation: await cancelReservation(visitorId, id),
      })),
  );
};

/**
 * Anyone may read the catalog, connectors in Claude and ChatGPT included.
 * Reservations belong to a visitor of the site, so their tools need the cookie.
 */
const createServer = () => {
  const {name, title, version} = SERVER_CARD;
  const server = new McpServer({name, title, version});
  addCatalogTools(server);
  const visitorId = visitorIdOf();
  if (visitorId) addReservationTools(server, visitorId);
  return server;
};

/** A fresh server for each request, so nothing is shared between visitors. */
export const mcpHandler = createMcpHandler(createServer, {
  maxRequestBodySize: 64 * 1024,
  onerror: (error) => console.warn('MCP request refused:', error.message),
});
