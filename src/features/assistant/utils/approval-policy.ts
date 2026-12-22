import type {ApprovalPolicy} from '@tensorpass/aiconnect';

import {confirmWithPasskey} from '#/features/reservations/utils/confirm-with-passkey';
import {traced} from '#/integrations/ai-connect/trace';
import {TOOL, ToolInputs} from '#/features/shop-tools/schemas/tool-schemas';

/** Reads run at once. Reserving needs a passkey, cancelling a click. */
export const approvalPolicy: ApprovalPolicy = {
  mode: 'ask',
  rules: [
    // A kit the shop does not allow goes to the server without a card. It has no
    // token there, and the refusal tells the model what to correct.
    {
      tool: TOOL.reserveKit,
      when: (args) => !ToolInputs.reserveKit.safeParse(args).success,
      effect: 'allow',
    },
    {tool: TOOL.reserveKit, effect: 'verify'},
    // Named here, the card offers no "Always approve in this chat".
    {tool: TOOL.cancelReservation, effect: 'ask'},
  ],
  factor: 'passkey',
  verifyAction: ({call}) =>
    traced(
      {
        surface: 'Assistant',
        name: 'Passkey',
        detail: JSON.stringify(call.arguments),
      },
      () => {
        const {items} = ToolInputs.reserveKit.parse(call.arguments);
        return confirmWithPasskey(items);
      },
    ),
};
