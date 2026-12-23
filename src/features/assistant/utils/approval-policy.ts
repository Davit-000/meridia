import type {QueryClient} from '@tanstack/react-query';
import type {ApprovalPolicy, CosignOutcome} from '@tensorpass/aiconnect';

import {withdraw} from '#/features/second-approval/mutations/use-withdraw-request-mutation';
import {whenOver} from '#/features/second-approval/queries/use-own-request-query';
import {confirmWithPasskey} from '#/features/reservations/utils/confirm-with-passkey';
import {needsSecondPerson} from '#/features/reservations/utils/kit';
import {requestSecondPerson} from '#/features/second-approval/utils/request-window';
import {traced} from '#/integrations/ai-connect/trace';
import {TOOL, ToolInputs} from '#/features/shop-tools/schemas/tool-schemas';

const itemsOf = (args: Record<string, unknown>) =>
  ToolInputs.reserveKit.parse(args).items;

/**
 * Reads run at once and cancelling needs a click. Reserving needs a passkey,
 * and above the limit a second person after it. The server insists on both.
 */
export const approvalPolicy = (queryClient: QueryClient): ApprovalPolicy => ({
  mode: 'ask',
  rules: [
    // A kit the shop does not allow goes to the server without a card. It has no
    // token there, and the refusal tells the model what to correct.
    {
      tool: TOOL.reserveKit,
      when: (args) => !ToolInputs.reserveKit.safeParse(args).success,
      effect: 'allow',
    },
    {
      tool: TOOL.reserveKit,
      when: (args) => needsSecondPerson(itemsOf(args)),
      effect: ['verify', 'cosign'],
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
      () => confirmWithPasskey(itemsOf(call.arguments)),
    ),
  // No `cosignTimeoutMs`: the shop ends the request after ten minutes. A clock
  // here could call one expired that was approved while the tab was hidden.
  requestCosign: async ({call, approvalToken = ''}) => ({
    id: await requestSecondPerson(
      queryClient,
      'Assistant',
      itemsOf(call.arguments),
      approvalToken,
    ),
    approver: 'a second person',
  }),
  withdrawCosign: ({id}) => withdraw(queryClient, id),
  cosignOutcome: async ({id}, signal): Promise<CosignOutcome> => {
    const request = await whenOver(queryClient, id, signal);
    switch (request?.state) {
      case 'approved':
        return {status: 'approved', result: request.reservationId ?? undefined};
      case undefined:
      case 'expired':
        return {status: 'expired'};
      default:
        // AI Connect knows no other endings. The card reads the shop's own.
        return {status: 'refused'};
    }
  },
});
