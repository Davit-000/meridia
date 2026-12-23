import type {McpServer} from '@modelcontextprotocol/server';

import {APPROVAL_TOKEN_META} from '@tensorpass/aiconnect/approval-token';

import {requireApproval} from '#/features/reservations/server/approvals.server';
import {
  cancelReservation,
  listReservations,
  reserve,
} from '#/features/reservations/server/reservations.server';
import {SECOND_PERSON_ABOVE_USD} from '#/features/reservations/utils/kit';
import {
  TOOL,
  TOOL_TITLES,
  ToolInputs,
  ToolResults,
} from '#/features/shop-tools/schemas/tool-schemas';
import {
  READS,
  WRITES,
  answer,
} from '#/features/shop-tools/server/tool-answer.server';
import {formatPrice} from '#/utils/format';

export const addReservationTools = (server: McpServer, visitorId: string) => {
  server.registerTool(
    TOOL.listReservations,
    {
      title: TOOL_TITLES[TOOL.listReservations],
      description:
        'The reservations of this visitor, active ones first, with their codes.',
      annotations: READS,
      inputSchema: ToolInputs.listReservations,
      outputSchema: ToolResults.listReservations,
    },
    () =>
      answer(async () => ({reservations: await listReservations(visitorId)})),
  );

  server.registerTool(
    TOOL.reserveKit,
    {
      title: TOOL_TITLES[TOOL.reserveKit],
      description: `Hold units for this visitor for 48 hours, to pay for and collect in the shop. Call it only when the visitor asked to reserve. The visitor confirms it with a passkey, so call it directly instead of asking for a yes in the chat first. Above ${formatPrice(SECOND_PERSON_ABOVE_USD)} a second person decides after that on their own device, so a kit that waits for them is not reserved yet.`,
      annotations: {...WRITES, destructiveHint: false},
      inputSchema: ToolInputs.reserveKit,
      outputSchema: ToolResults.reserveKit,
    },
    (args, {mcpReq}) =>
      answer(async () => {
        const spendApproval = await requireApproval(
          visitorId,
          mcpReq._meta?.[APPROVAL_TOKEN_META],
          {toolName: TOOL.reserveKit, arguments: args},
        );
        return {
          reservation: await reserve(visitorId, args.items, spendApproval),
        };
      }),
  );

  server.registerTool(
    TOOL.cancelReservation,
    {
      title: TOOL_TITLES[TOOL.cancelReservation],
      description:
        'Cancel one active reservation of this visitor and put its units back on the shelf.',
      annotations: {...WRITES, destructiveHint: true},
      inputSchema: ToolInputs.cancelReservation,
      outputSchema: ToolResults.cancelReservation,
    },
    ({id}) =>
      answer(async () => ({
        reservation: await cancelReservation(visitorId, id),
      })),
  );
};
