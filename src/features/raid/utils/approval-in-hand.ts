import type {KitItem} from '#/features/reservations/utils/kit';

import {SURFACE} from '#/features/raid/utils/raid-call';
import {confirmWithPasskey} from '#/features/reservations/utils/confirm-with-passkey';
import {traced} from '#/integrations/ai-connect/trace';

/** The shop lets an approval live for two minutes. Some are kept in reserve. */
const GOOD_FOR_MS = 90_000;

let inHand: {token: string; order: KitItem; until: number} | undefined;

/**
 * A real approval of a real kit, from the visitor's own passkey. One that was
 * not used up by the last attack is taken again, for the kit it was given for.
 */
export const approvalFor = async (order: KitItem) => {
  if (inHand && inHand.until > Date.now()) return inHand;
  const token = await traced(
    {
      surface: SURFACE,
      name: 'Passkey',
      detail: JSON.stringify({items: [order]}),
    },
    () => confirmWithPasskey([order]),
  );
  inHand = {token, order, until: Date.now() + GOOD_FOR_MS};
  return inHand;
};

export const forgetApproval = () => {
  inHand = undefined;
};
