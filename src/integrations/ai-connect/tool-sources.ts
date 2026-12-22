import type {ToolSource} from '@tensorpass/aiconnect';
import type {Surface} from '#/integrations/ai-connect/trace';

import {isToolError, toolError} from '@tensorpass/aiconnect';

import {traced} from '#/integrations/ai-connect/trace';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

const NOT_AVAILABLE = toolError('this tool is not available');

/** One catalog out of two. A call goes to the source that listed the tool. */
export const combineTools = (
  first: ToolSource,
  second: ToolSource,
): ToolSource => {
  const owners = new Map<string, ToolSource>();
  return {
    listTools: async (options) => {
      const lists = await Promise.all(
        [first, second].map(async (source) => {
          const tools = await source.listTools(options);
          tools.forEach(({name}) => owners.set(name, source));
          return tools;
        }),
      );
      return lists.flat();
    },
    callTool: async (name, args, options) =>
      owners.get(name)?.callTool(name, args, options) ?? NOT_AVAILABLE,
  };
};

/** Only the named tools, so an agent has no other one to be talked into. */
export const onlyTools = (
  source: ToolSource,
  names: ReadonlyArray<string>,
): ToolSource => ({
  listTools: async (options) => {
    const tools = await source.listTools(options);
    return tools.filter(({name}) => names.includes(name));
  },
  callTool: async (name, args, options) =>
    names.includes(name) ? source.callTool(name, args, options) : NOT_AVAILABLE,
});

const WRITES: ReadonlyArray<string> = [TOOL.reserveKit, TOOL.cancelReservation];
const writeListeners = new Set<() => void>();

/** Runs `listener` after each try to reserve or cancel, whatever came of it. */
export const onReservationChange = (listener: () => void) => {
  writeListeners.add(listener);
  return () => {
    writeListeners.delete(listener);
  };
};

export const resultText = (
  result: Awaited<ReturnType<ToolSource['callTool']>>,
) => (typeof result === 'string' ? result : JSON.stringify(result));

/** Records each call, and says when one may have changed the reservations. */
export const tracedTools = (
  source: ToolSource,
  surface: Surface,
): ToolSource => ({
  listTools: (options) => source.listTools(options),
  callTool: (name, args, options) =>
    traced(
      {surface, name, detail: JSON.stringify(args)},
      () => source.callTool(name, args, options),
      (given) => {
        const text = resultText(given);
        return isToolError(text) ? {status: 'failed', detail: text} : {};
      },
    ).finally(() => {
      // Also after a failure: the answer can be lost once the write is done.
      if (WRITES.includes(name)) {
        writeListeners.forEach((listener) => listener());
      }
    }),
});
