import type {ReactNode} from 'react';
import type {QueryClient} from '@tanstack/react-query';

import {
  HeadContent,
  ScriptOnce,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router';
import {createIsomorphicFn} from '@tanstack/react-start';
import {getRequest} from '@tanstack/react-start/server';
import {TanStackDevtools} from '@tanstack/react-devtools';
import {ReactQueryDevtoolsPanel} from '@tanstack/react-query-devtools';
import {TanStackRouterDevtoolsPanel} from '@tanstack/react-router-devtools';

import archivo from '@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2?url';

import {themeScript} from '#/components/theme/theme-toggle';
import {siteOrigin} from '#/features/visitor/server/visitor.server';
import appCss from '#/styles.css?url';
import {securityHeaders} from '#/utils/security-headers';

type RouterContext = Readonly<{
  queryClient: QueryClient;
}>;

const TITLE = 'Meridian Instruments';
const DESCRIPTION =
  'Field instruments for ridges, rivers and coasts. Pack a kit against your own AI, have one planned for a real path, or try to rob the shop.';

/** Previews of a shared link need whole addresses. */
const origin = createIsomorphicFn()
  .server(() => siteOrigin(getRequest()))
  .client(() => window.location.origin);

const sharing = (path: string) => {
  const image = `${origin()}/share.png`;
  return [
    {property: 'og:type', content: 'website'},
    {property: 'og:site_name', content: 'Meridian'},
    {property: 'og:title', content: TITLE},
    {property: 'og:description', content: DESCRIPTION},
    {property: 'og:url', content: origin() + path.replace(/(?<=.)\/$/, '')},
    {property: 'og:image', content: image},
    {property: 'og:image:width', content: '1200'},
    {property: 'og:image:height', content: '630'},
    {
      property: 'og:image:alt',
      content:
        'A relief of Mount Aragats with a magenta path to its south summit, and the instruments to use at each stop.',
    },
    // Reads the title, the description and the image from the tags above.
    {name: 'twitter:card', content: 'summary_large_image'},
  ];
};

export const Route = createRootRouteWithContext<RouterContext>()({
  head: ({matches}) => ({
    meta: [
      {charSet: 'utf-8'},
      {name: 'viewport', content: 'width=device-width, initial-scale=1'},
      {title: TITLE},
      {name: 'description', content: DESCRIPTION},
      ...sharing(matches.at(-1)?.pathname ?? '/'),
    ],
    links: [
      {rel: 'stylesheet', href: appCss},
      {
        rel: 'preload',
        href: archivo,
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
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
