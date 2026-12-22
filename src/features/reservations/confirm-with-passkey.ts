import type {KitItem} from '#/features/reservations/kit';

import {beginApproval, finishApproval} from '#/features/reservations/approvals';

/** A failure in words for the visitor. */
export class NotConfirmed extends Error {
  override name = 'NotConfirmed';
}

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
    throw new NotConfirmed('The passkey was not used. Nothing was reserved.');
  }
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
  const question = await beginApproval({data: {items: [...items]}});
  const response = await askPasskey(question);
  const result = await finishApproval({
    data: {approvalId: question.approvalId, response: {...response}},
  });
  if ('problem' in result) throw new NotConfirmed(result.problem);
  return result.token;
};
