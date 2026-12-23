import {isToolError} from '@tensorpass/aiconnect';

import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {resultText, tracedTools} from '#/integrations/ai-connect/tool-sources';
import {Refusal} from '#/utils/refusal';

const pageTools = tracedTools(shopTools, 'Page');

/** Calls a tool from a button. The server checks it as it checks a model's call. */
export const callShop = async (
  name: string,
  args: Record<string, unknown>,
  approvalToken?: string,
): Promise<unknown> => {
  const result = await pageTools.callTool(name, args, {approvalToken});
  const text = resultText(result);
  if (isToolError(text)) {
    throw new Refusal(text.replace(/^Tool error: /, ''));
  }
  return JSON.parse(text);
};

export const problemOf = (error: unknown) =>
  error instanceof Refusal
    ? error.message
    : 'The shop did not answer, so this may have gone through. Check your reservations before you try again.';
