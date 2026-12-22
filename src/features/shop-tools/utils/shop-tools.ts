import type {ToolSource} from '@tensorpass/aiconnect';
import type {McpToolSource} from '@tensorpass/aiconnect/mcp';

import {WalletRequestError} from '@tensorpass/aiconnect';

import {isScripted} from '#/features/scripted-demo/utils/scripted-mode';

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
    return source.callTool(name, args, options);
  },
};
