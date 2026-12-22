import { toolError } from '@tensorpass/aiconnect';
import type { ToolSource } from '@tensorpass/aiconnect';
import { SITE_TOOLS } from './definitions.ts';
import { runTool } from './run.ts';

// In-memory tool source, used by tests and as a fallback if the MCP route is unavailable.
export const memoryTools: ToolSource = {
  listTools: async () => SITE_TOOLS,
  async callTool(name, args) {
    const ran = runTool(name, args);
    return 'error' in ran ? toolError(ran.error) : ran.text;
  },
};
