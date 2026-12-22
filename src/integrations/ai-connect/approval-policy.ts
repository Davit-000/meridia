import type {ApprovalPolicy} from '@tensorpass/aiconnect';

import {confirmWithPasskey} from '#/features/reservations/confirm-with-passkey';
import {traced} from '#/integrations/ai-connect/trace';
import {TOOL, ToolInputs} from '#/integrations/mcp/tools';

/** Reads run at once. Reserving needs a passkey, cancelling a click. */
export const approvalPolicy: ApprovalPolicy = {
  mode: 'ask',
  rules: [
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
