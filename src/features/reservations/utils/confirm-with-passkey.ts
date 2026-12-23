import type {KitItem} from '#/features/reservations/utils/kit';

import {
  beginApproval,
  finishApproval,
} from '#/features/reservations/server/approvals.functions';

/** A failure in words for the visitor. */
export class NotConfirmed extends Error {
  override name = 'NotConfirmed';
}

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
    throw new NotConfirmed(
      makeNewPasskey
        ? 'The passkey was not used. Nothing was reserved. Try again to make a new one.'
        : 'The passkey was not used. Nothing was reserved.',
    );
  }
};

const confirm = async (items: ReadonlyArray<KitItem>) => {
  const question = await beginApproval({
    data: {items: [...items], newPasskey: makeNewPasskey},
  });
  const response = await askPasskey(question);
  const result = await finishApproval({
    data: {approvalId: question.approvalId, response: {...response}},
  });
  if ('problem' in result) throw new NotConfirmed(result.problem);
  makeNewPasskey = false;
  return result.token;
};

/**
 * Has the visitor confirm one kit with their passkey and returns the one-time
 * token for it. The assistant and the page's own buttons both reserve this way.
 */
export const confirmWithPasskey = async (items: ReadonlyArray<KitItem>) => {
  // Browsers tie passkeys to a domain name and refuse a bare address.
  if (/^[\d.]+$|^\[/.test(window.location.hostname)) {
    throw new NotConfirmed(
      'Passkeys need a domain name. Open the site at localhost, not at its IP address.',
    );
  }
  try {
    return await confirm(items);
  } catch (error) {
    if (error instanceof NotConfirmed) throw error;
    console.warn('Approval failed:', error);
    throw new NotConfirmed('The shop did not answer. Nothing was reserved.');
  }
};
