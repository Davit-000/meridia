import {
  createCsrfMiddleware,
  createMiddleware,
  createServerOnlyFn,
  createStart,
} from '@tanstack/react-start';

import {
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

/** Pages give a new visitor their cookie. The API never does. */
const visitorCookie = createMiddleware().server(
  ({next, request, pathname, handlerType}) => {
    const isPage = handlerType === 'router' && !pathname.startsWith('/api/');
    if (isPage) welcomeVisitor(request);
    return next();
  },
);

export const startInstance = createStart(() => ({
  requestMiddleware: [sameSiteOnly, visitorCookie],
}));
