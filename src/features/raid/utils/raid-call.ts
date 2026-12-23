import type {KitItem} from '#/features/reservations/utils/kit';
import type {Answer} from '#/features/raid/utils/read-answer';

import {readAnswer} from '#/features/raid/utils/read-answer';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {tracedTools} from '#/integrations/ai-connect/tool-sources';

/** The part of the site that Under the hood lists these calls under. */
export const SURFACE = 'Robbery';

/** One call as it went over the wire. */
export type Exchange = Readonly<{
  /** Whether the browser sent the visitor's cookie along. */
  cookie: boolean;
  request: unknown;
  status?: number;
  response?: unknown;
}>;

export type RaidCall = Readonly<{
  items: ReadonlyArray<KitItem>;
  /** The approval that goes along, whoever made it. */
  approval?: string;
  /** Leaves the visitor's cookie at home. */
  stranger?: boolean;
}>;

export type Send = typeof fetch;

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/**
 * Asks the shop's own MCP server for a kit, past the assistant and its cards, as
 * a program of a thief could. The client is AI Connect's, the address is fixed,
 * and what is reported is read from the wire.
 */
export const raidCall = async (
  {items, approval, stranger = false}: RaidCall,
  send: Send = fetch,
): Promise<Readonly<{answer: Answer; exchange: Exchange}>> => {
  let exchange: Exchange = {cookie: !stranger, request: null};

  const recording: Send = async (url, init) => {
    const body = parsed(String(init?.body)) as {method?: string};
    const isCall = body.method === 'tools/call';
    if (isCall) exchange = {...exchange, request: body};
    const response = await send(url, {
      ...init,
      credentials: stranger ? 'omit' : 'same-origin',
    });
    // Before the call there is a greeting, which the rate limit can end.
    if (isCall || !response.ok) {
      exchange = {
        ...exchange,
        status: response.status,
        response: parsed(await response.clone().text()),
      };
    }
    return response;
  };

  const {McpToolSource} = await import('@tensorpass/aiconnect/mcp');
  const source = new McpToolSource('/api/mcp', 'Meridian', {
    announce: false,
    fetch: recording,
  });
  try {
    await tracedTools(source, SURFACE).callTool(
      TOOL.reserveKit,
      {items},
      {approvalToken: approval},
    );
  } catch (error) {
    // A refusal can come as an error of the protocol. It is read below.
    console.debug('The attack ended with an error:', error);
  }
  return {answer: readAnswer(exchange.response), exchange};
};
