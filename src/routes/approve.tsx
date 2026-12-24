import {
  createFileRoute,
  useHydrated,
  useLocation,
} from '@tanstack/react-router';

import {ButtonLink} from '#/components/router/button-link';
import {useDecideRequestMutation} from '#/features/second-approval/mutations/use-decide-request-mutation';
import {useSharedRequestQuery} from '#/features/second-approval/queries/use-shared-request-query';
import {SharedRequestView} from '#/features/second-approval/views/shared-request-view';
import {hasFailed} from '#/integrations/query-client';

const TITLE = 'Someone asks for your approval | Meridian';
const DESCRIPTION =
  'Open the link to see the kit. Nothing is approved until you say so.';

/**
 * The second person's page. The secret is behind the # of the address, so the
 * server gets it from this page and from no program that only opens the link.
 */
export const Route = createFileRoute('/approve')({
  head: () => ({
    meta: [
      {title: TITLE},
      {name: 'description', content: DESCRIPTION},
      {property: 'og:title', content: TITLE},
      {property: 'og:description', content: DESCRIPTION},
      {name: 'robots', content: 'noindex, nofollow, noarchive'},
    ],
  }),
  headers: () => ({
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Referrer-Policy': 'no-referrer',
  }),
  component: ApprovePage,
});

function ApprovePage() {
  const hydrated = useHydrated();
  const {hash} = useLocation();
  const secret = hydrated ? hash : '';
  const shared = useSharedRequestQuery(secret);
  const {mutate, isPending, isError: unsent} = useDecideRequestMutation(secret);
  const request =
    hydrated && !hash ? ({state: 'unknown'} as const) : shared.data;
  const waits = request?.state === 'waiting';

  return (
    <main className="h-dvh">
      <SharedRequestView
        // Another link in the same tab starts afresh.
        key={secret}
        request={request}
        onDecide={mutate}
        sending={isPending}
        error={
          waits && unsent
            ? 'Your answer did not arrive. Check your connection and try again.'
            : !request && hasFailed(shared)
              ? 'Check your connection. This page tries again by itself.'
              : undefined
        }
        footer={
          <ButtonLink to="/" variant="outline">
            See what Meridian is
          </ButtonLink>
        }
      />
    </main>
  );
}
