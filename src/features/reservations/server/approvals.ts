import {createMiddleware, createServerFn} from '@tanstack/react-start';
import {getRequest} from '@tanstack/react-start/server';
import {z} from 'zod';

import * as approvals from '#/features/reservations/server/approvals.server';
import {
  secondsToWait,
  siteOrigin,
  visitorIdOf,
} from '#/features/visitor/server/visitor.server';
import {ToolInputs, TOOL} from '#/features/shop-tools/schemas/tool-schemas';
import {Refusal} from '#/utils/refusal';

/** Gives the operation `context.visitorId` and the site's `context.origin`. */
export const visitorOnly = createMiddleware({type: 'function'}).server(
  ({next}) => {
    if (secondsToWait() > 0) throw new Error('Too many requests');
    const visitorId = visitorIdOf();
    if (!visitorId) throw new Error('No visitor cookie');
    return next({context: {visitorId, origin: siteOrigin(getRequest())}});
  },
);

/** Runs `work`, and turns a refusal into words to show. */
export const orProblem = async <T extends object>(work: () => Promise<T>) => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Refusal) return {problem: error.message};
    throw error;
  }
};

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
      response: z.looseObject({id: z.string()}),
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
