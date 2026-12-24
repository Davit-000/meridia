import {createServerFn} from '@tanstack/react-start';
import {z} from 'zod';

import {PasskeyResponseSchema} from '#/features/reservations/schemas/passkey-response-schema';
import * as approvals from '#/features/reservations/server/approvals.server';
import {visitorOnly} from '#/features/visitor/server/visitor-only';
import {ToolInputs, TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {orProblem} from '#/utils/refusal';

export const beginApproval = createServerFn({method: 'POST'})
  .middleware([visitorOnly])
  .validator(ToolInputs.reserveKit.extend({newPasskey: z.boolean()}))
  .handler(({data: {newPasskey, ...kit}, context}) =>
    approvals.beginApproval(
      context.visitorId,
      {toolName: TOOL.reserveKit, arguments: kit},
      context.origin,
      newPasskey,
    ),
  );

export const finishApproval = createServerFn({method: 'POST'})
  .middleware([visitorOnly])
  .validator(
    z.strictObject({
      approvalId: z.uuid(),
      response: PasskeyResponseSchema,
    }),
  )
  .handler(({data, context}) =>
    orProblem(async () => ({
      token: await approvals.finishApproval(
        context.visitorId,
        data.approvalId,
        data.response,
        context.origin,
      ),
    })),
  );
