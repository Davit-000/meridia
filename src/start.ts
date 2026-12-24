import {isNotFound, isRedirect} from '@tanstack/react-router';
import {
  createCsrfMiddleware,
  createMiddleware,
  createServerOnlyFn,
  createStart,
} from '@tanstack/react-start';

import {
  keepFromCaches,
  siteOrigin,
  welcomeVisitor,
} from '#/features/visitor/server/visitor.server';
import {isLargerThan} from '#/utils/is-larger-than';

const isOwnOrigin = createServerOnlyFn(
  (origin: string, request: Request) => origin === siteOrigin(request),
);

const sameSiteOnly = createCsrfMiddleware({
  filter: ({handlerType}) => handlerType === 'serverFn',
  origin: (origin, {request}) => isOwnOrigin(origin, request),
});

/** The largest thing anyone sends is a passkey's answer, of a few kilobytes. */
const MAX_BODY_BYTES = 64 * 1024;

/** Server functions read the whole body before any check of their own. */
const smallBodiesOnly = createMiddleware().server(async ({next, request}) =>
  (await isLargerThan(request, MAX_BODY_BYTES))
    ? new Response('This request is too large', {status: 413})
    : next(),
);

/** Addresses that programs read, which are the same for everyone. */
const FOR_PROGRAMS = /^\/(?:api|\.well-known)\//;

/** Pages give a new visitor their cookie. What programs read never does. */
const forOneVisitor = createMiddleware().server(
  ({next, request, pathname, handlerType}) => {
    if (FOR_PROGRAMS.test(pathname)) return next();
    keepFromCaches();
    if (handlerType === 'router') welcomeVisitor(request);
    return next();
  },
);

const forPageOrCall = createMiddleware().server(({next, handlerType}) =>
  next({context: {drawsPage: handlerType === 'router'}}),
);

/**
 * An error of the database holds the query and its values, and Start sends the
 * words of an error to the browser. They go to the log instead. What a server
 * function wants to say, it returns or throws as a response. A page that is
 * drawn on the server cannot pass such a response on, and shows its own words.
 */
const fixedWords = createMiddleware({type: 'function'})
  .middleware([forPageOrCall])
  .server(async ({next, context}) => {
    try {
      return await next();
    } catch (error) {
      if (isNotFound(error) || isRedirect(error)) throw error;
      const refused = error instanceof Response;
      if (refused && !context.drawsPage) throw error;
      if (!refused) console.error('A server function failed:', error);
      throw new Error('The shop could not do this.');
    }
  });

export const startInstance = createStart(() => ({
  requestMiddleware: [
    sameSiteOnly,
    smallBodiesOnly,
    forPageOrCall,
    forOneVisitor,
  ],
  functionMiddleware: [fixedWords],
}));
