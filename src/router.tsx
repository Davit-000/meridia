import {createRouter} from '@tanstack/react-router';
import {setupRouterSsrQueryIntegration} from '@tanstack/react-router-ssr-query';
import {createIsomorphicFn} from '@tanstack/react-start';

import {ErrorComponent} from '#/components/error-component';
import {NotFoundComponent} from '#/components/not-found-component';
import {PendingComponent} from '#/components/pending-component';
import {routeTree} from '#/generated/router/route-tree.gen';
import {createQueryClient} from '#/integrations/query-client';

/** A new nonce for each request. The root route puts it in the page's policy. */
const newNonce = createIsomorphicFn().server(() => crypto.randomUUID());

export function getRouter() {
  const queryClient = createQueryClient();

  const router = createRouter({
    routeTree,
    context: {queryClient},
    ssr: {nonce: newNonce()},
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: PendingComponent,
    defaultErrorComponent: ErrorComponent,
    defaultNotFoundComponent: NotFoundComponent,
  });

  setupRouterSsrQueryIntegration({router, queryClient});

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
