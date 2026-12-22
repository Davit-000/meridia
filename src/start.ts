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

const isOwnOrigin = createServerOnlyFn(
  (origin: string, request: Request) => origin === siteOrigin(request),
);

const sameSiteOnly = createCsrfMiddleware({
  filter: ({handlerType}) => handlerType === 'serverFn',
  origin: (origin, {request}) => isOwnOrigin(origin, request),
});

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

export const startInstance = createStart(() => ({
  requestMiddleware: [sameSiteOnly, forOneVisitor],
}));
