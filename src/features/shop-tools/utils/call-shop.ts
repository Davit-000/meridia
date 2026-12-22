import {isToolError} from '@tensorpass/aiconnect';

import {NotConfirmed} from '#/features/reservations/utils/confirm-with-passkey';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';
import {resultText, tracedTools} from '#/integrations/ai-connect/tool-sources';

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
    throw new NotConfirmed(text.replace(/^Tool error: /, ''));
  }
  return JSON.parse(text);
};

export const problemOf = (error: unknown) =>
  error instanceof NotConfirmed
    ? error.message
    : 'The shop did not answer, so this may have gone through. Check your reservations before you try again.';
