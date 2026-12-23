import {createServerFn} from '@tanstack/react-start';
import {z} from 'zod';

import * as requests from '#/features/second-approval/server/approval-requests.server';
import {visitorOnly, watcherOnly} from '#/features/visitor/server/visitor-only';
import {ToolInputs} from '#/features/shop-tools/schemas/tool-schemas';
import {orProblem} from '#/utils/refusal';

const OwnInput = z.strictObject({id: z.uuid()});
const SecretInput = z.strictObject({secret: z.string().min(1).max(100)});

export const askSecondPerson = createServerFn({method: 'POST'})
  .middleware([visitorOnly])
  .validator(ToolInputs.reserveKit.extend({token: z.string()}))
  .handler(({data: {items, token}, context}) =>
    orProblem(() => requests.askSecondPerson(context.visitorId, items, token)),
  );

export const readOwnRequest = createServerFn({method: 'GET'})
  .middleware([watcherOnly])
  .validator(OwnInput)
  .handler(({data, context}) =>
    requests.readOwnRequest(context.visitorId, data.id),
  );

export const withdrawRequest = createServerFn({method: 'POST'})
  .middleware([visitorOnly])
  .validator(OwnInput)
  .handler(({data, context}) =>
    requests.withdrawRequest(context.visitorId, data.id),
  );

/** A POST, so the secret is in no address that a server or a proxy logs. */
export const openRequest = createServerFn({method: 'POST'})
  .middleware([watcherOnly])
  .validator(SecretInput)
  .handler(({data, context}) =>
    requests.openRequest(context.visitorId, data.secret),
  );

export const decideRequest = createServerFn({method: 'POST'})
  .middleware([visitorOnly])
  .validator(SecretInput.extend({decision: z.enum(['approve', 'refuse'])}))
  .handler(({data, context}) =>
    requests.decideRequest(context.visitorId, data.secret, data.decision),
  );
