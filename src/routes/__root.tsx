import type {ReactNode} from 'react';
import type {QueryClient} from '@tanstack/react-query';

import {
  HeadContent,
  ScriptOnce,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router';
import {TanStackDevtools} from '@tanstack/react-devtools';
import {ReactQueryDevtoolsPanel} from '@tanstack/react-query-devtools';
import {TanStackRouterDevtoolsPanel} from '@tanstack/react-router-devtools';

import {themeScript} from '#/components/theme/theme-toggle';
import appCss from '#/styles.css?url';
import {securityHeaders} from '#/utils/security-headers';

type RouterContext = Readonly<{
  queryClient: QueryClient;
}>;

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      {charSet: 'utf-8'},
      {name: 'viewport', content: 'width=device-width, initial-scale=1'},
      {title: 'Meridian Instruments'},
      {
        name: 'description',
        content:
          'Field instruments for ridges, rivers and coasts. Search, plan a kit and reserve it with your own AI account.',
      },
    ],
    links: [
      {rel: 'stylesheet', href: appCss},
      {rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml'},
      {
        rel: 'mcp',
        type: 'application/mcp-server-card+json',
        href: '/api/mcp/server-card',
      },
    ],
  }),
  // Vite's dev server adds scripts of its own, so the policy is for builds.
  headers: ({ssr}) =>
    import.meta.env.PROD && ssr?.nonce ? securityHeaders(ssr.nonce) : undefined,
  shellComponent: RootDocument,
});

function RootDocument({children}: {children: ReactNode}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ScriptOnce>{themeScript}</ScriptOnce>
        {children}
        {import.meta.env.DEV ? (
          <TanStackDevtools
            config={{position: 'bottom-right'}}
            plugins={[
              {name: 'Router', render: <TanStackRouterDevtoolsPanel />},
              {name: 'Query', render: <ReactQueryDevtoolsPanel />},
            ]}
          />
        ) : null}
        <Scripts />
      </body>
    </html>
  );
}
