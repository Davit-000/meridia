import {createMiddleware} from '@tanstack/react-start';
import {getRequest} from '@tanstack/react-start/server';

import {
  secondsToWait,
  secondsToWatch,
  siteOrigin,
  visitorIdOf,
} from '#/features/visitor/server/visitor.server';

const knownVisitor = () => {
  const visitorId = visitorIdOf();
  if (!visitorId) throw new Error('No visitor cookie');
  return visitorId;
};

/** Gives the operation `context.visitorId` and the site's `context.origin`. */
export const visitorOnly = createMiddleware({type: 'function'}).server(
  ({next}) => {
    if (secondsToWait() > 0) throw new Error('Too many requests');
    return next({
      context: {visitorId: knownVisitor(), origin: siteOrigin(getRequest())},
    });
  },
);

/** For what a page reads again and again while it waits. */
export const watcherOnly = createMiddleware({type: 'function'}).server(
  ({next}) => {
    if (secondsToWatch() > 0) throw new Error('Too many requests');
    return next({context: {visitorId: knownVisitor()}});
  },
);
