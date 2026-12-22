import {Refusal} from '#/utils/refusal';

/** What the tools tell a client about themselves. */
export const READS = {readOnlyHint: true, openWorldHint: false};
export const WRITES = {
  readOnlyHint: false,
  idempotentHint: false,
  openWorldHint: false,
};

/** The value as structured content, and as the same JSON for older clients. */
export const answer = async <T extends object>(work: () => T | Promise<T>) => {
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
