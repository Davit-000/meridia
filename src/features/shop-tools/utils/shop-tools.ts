import type {ToolSource} from '@tensorpass/aiconnect';
import type {McpToolSource} from '@tensorpass/aiconnect/mcp';

import {WalletRequestError} from '@tensorpass/aiconnect';

import {isScripted} from '#/features/scripted-demo/utils/scripted-mode';
import {argumentsFor} from '#/features/shop-tools/utils/reading-arguments';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

let connection: Promise<McpToolSource> | undefined;

/** The MCP client loads with the first question, not with the page. */
const connect = () => {
  connection ??= import('@tensorpass/aiconnect/mcp')
    .then(
      ({McpToolSource}) =>
        new McpToolSource('/api/mcp', 'Meridian', {announce: !isScripted()}),
    )
    .catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
  return connection;
};

const WRITES: ReadonlyArray<string> = [TOOL.reserveKit, TOOL.cancelReservation];
const writeListeners = new Set<() => void>();

/** Runs `listener` after each try to reserve or cancel, whatever came of it. */
export const onShopWrite = (listener: () => void) => {
  writeListeners.add(listener);
  return () => {
    writeListeners.delete(listener);
  };
};

/** The tools of the site's own MCP server. */
export const shopTools: ToolSource = {
  listTools: async (options) => {
    try {
      const source = await connect();
      return await source.listTools(options);
    } catch (error) {
      options?.signal?.throwIfAborted();
      // AI Connect words this code for the visitor.
      throw new WalletRequestError(
        `The MCP server failed: ${String(error)}`,
        502,
        undefined,
        'site_tools_failed',
      );
    }
  },
  callTool: async (name, args, options) => {
    const source = await connect();
    const sent = argumentsFor(name, args);
    return source.callTool(name, sent, options).finally(() => {
      // Also after a failure: the answer can be lost once the write is done.
      if (WRITES.includes(name)) {
        writeListeners.forEach((listener) => listener());
      }
    });
  },
};
