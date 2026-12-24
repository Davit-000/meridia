import {createMiddleware} from '@tanstack/react-start';
import {getRequest} from '@tanstack/react-start/server';

import {
  secondsToRead,
  secondsToWait,
  secondsToWatch,
  siteOrigin,
  tooManyRequests,
  visitorIdOf,
} from '#/features/visitor/server/visitor.server';

const knownVisitor = () => {
  const visitorId = visitorIdOf();
  if (!visitorId) throw new Response('No visitor cookie', {status: 401});
  return visitorId;
};

const stopAt = (seconds: number) => {
  if (seconds > 0) throw tooManyRequests(seconds);
};

/** Gives the operation `context.visitorId` and the site's `context.origin`. */
export const visitorOnly = createMiddleware({type: 'function'}).server(
  ({next}) => {
    stopAt(secondsToWait());
    return next({
      context: {visitorId: knownVisitor(), origin: siteOrigin(getRequest())},
    });
  },
);

/** For what a page reads again and again while it waits. */
export const watcherOnly = createMiddleware({type: 'function'}).server(
  ({next}) => {
    stopAt(secondsToWatch());
    return next({context: {visitorId: knownVisitor()}});
  },
);

/**
 * For what every page reads. Someone without the cookie gets `null` for their
 * id. They have reserved nothing, so there is nothing to look up or to count.
 */
export const anyReader = createMiddleware({type: 'function'}).server(
  ({next}) => {
    const visitorId = visitorIdOf();
    if (visitorId) stopAt(secondsToRead());
    return next({context: {visitorId}});
  },
);
