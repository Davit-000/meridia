import type {KitItem} from '#/features/reservations/utils/kit';

import {
  beginApproval,
  finishApproval,
} from '#/features/reservations/server/approvals.functions';
import {traced} from '#/integrations/ai-connect/trace';
import {Refusal} from '#/utils/refusal';

/** Set once the visitor's passkey did not answer: they may have deleted it. */
let makeNewPasskey = false;

const askPasskey = async ({
  kind,
  options,
}: Awaited<ReturnType<typeof beginApproval>>) => {
  const {startAuthentication, startRegistration} =
    await import('@simplewebauthn/browser');
  try {
    return kind === 'register'
      ? await startRegistration({optionsJSON: options})
      : await startAuthentication({optionsJSON: options});
  } catch (error) {
    console.warn('Passkey prompt failed:', error);
    // Browsers do not say whether the prompt was closed or found no passkey, so
    // the next try makes a new one. A device that still has it refuses that,
    // and the try after goes back to it.
    makeNewPasskey = kind === 'authenticate';
    throw new Refusal(
      makeNewPasskey
        ? 'The passkey was not used. Nothing was reserved. Try again to make a new one.'
        : 'The passkey was not used. Nothing was reserved.',
    );
  }
};

const askAndCheck = async (items: ReadonlyArray<KitItem>) => {
  const question = await beginApproval({
    data: {items: [...items], newPasskey: makeNewPasskey},
  });
  const response = await askPasskey(question);
  const result = await finishApproval({
    data: {approvalId: question.approvalId, response: {...response}},
  });
  if ('problem' in result) throw new Refusal(result.problem);
  makeNewPasskey = false;
  return result.token;
};

const confirm = async (items: ReadonlyArray<KitItem>) => {
  // Browsers tie passkeys to a domain name and refuse a bare address.
  if (/^[\d.]+$|^\[/.test(window.location.hostname)) {
    throw new Refusal(
      'Passkeys need a domain name. Open the site at localhost, not at its IP address.',
    );
  }
  try {
    return await askAndCheck(items);
  } catch (error) {
    if (error instanceof Refusal) throw error;
    if (error instanceof Response && error.status === 429) {
      throw new Refusal(
        `That was too often in a minute. Nothing was reserved. Try again in ${error.headers.get('Retry-After') ?? 60} seconds.`,
      );
    }
    console.warn('Approval failed:', error);
    throw new Refusal('The shop did not answer. Nothing was reserved.');
  }
};

/**
 * Has the visitor confirm one kit with their passkey and returns the one-time
 * token for it. Everything that reserves goes this way. `surface` is the part of
 * the site that asks, for the list under the hood.
 */
export const confirmWithPasskey = (
  items: ReadonlyArray<KitItem>,
  surface: string,
) =>
  traced({surface, name: 'Passkey', detail: JSON.stringify({items})}, () =>
    confirm(items),
  );
