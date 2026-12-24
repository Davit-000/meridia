import type {ChatTurn, ToolActivity} from '@tensorpass/aiconnect-react';

import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

const WRITES: ReadonlyArray<string> = [TOOL.reserveKit, TOOL.cancelReservation];

/** Where the approval of a call stands that AI Connect never ran. */
const NEVER_RAN: ReadonlyArray<string | undefined> = [
  'pending',
  'declined',
  'expired',
  'blocked',
];

/**
 * Whether a call may have changed something in the shop. One without a result
 * counts too: the server can act, and its answer can get lost on the way. So does one that a
 * second person had, since the page can miss what they decided.
 */
const mayHaveActed = ({call, approval}: ToolActivity) =>
  WRITES.includes(call.name) &&
  (approval?.ticket !== undefined || !NEVER_RAN.includes(approval?.status));

/**
 * What a visitor can do once an answer failed. The question is not asked again
 * after a call that may have acted, or it could be done twice.
 */
export const recoveryOf = (
  {tools}: Pick<ChatTurn, 'tools'>,
  {answering}: Readonly<{answering: boolean}>,
) => ({
  connect: !answering,
  askAgain: !tools.some(mayHaveActed),
});
