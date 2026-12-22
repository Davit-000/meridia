import {useEffect} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {Outlet, createFileRoute} from '@tanstack/react-router';

import {SiteHeader} from '#/components/layout/site-header';
import {
  AssistantProvider,
  useAssistant,
} from '#/features/assistant/assistant-provider';
import {stockQuery} from '#/features/catalog/queries/use-stock-suspense-query';
import {reservationsQuery} from '#/features/reservations/queries/use-reservations-suspense-query';
import {AiProvider} from '#/integrations/ai-connect/ai-provider';
import {onReservationChange} from '#/integrations/ai-connect/tool-sources';
import {ScriptedNotice} from '#/features/scripted-demo/views/scripted-notice';
import {cn} from '#/utils/cn';

/** Every page but the sign-in's return page, which must have no AI client. */
export const Route = createFileRoute('/_site')({
  component: SiteLayout,
});

function SiteLayout() {
  return (
    <AiProvider>
      <AssistantProvider>
        <SiteFrame />
        <ScriptedNotice />
      </AssistantProvider>
    </AiProvider>
  );
}

function SiteFrame() {
  const {open} = useAssistant();
  const queryClient = useQueryClient();

  // The assistant can reserve from any page, so the data behind it is read again.
  useEffect(
    () =>
      onReservationChange(() => {
        void queryClient.invalidateQueries({queryKey: stockQuery.queryKey});
        void queryClient.invalidateQueries({
          queryKey: reservationsQuery.queryKey,
        });
      }),
    [queryClient],
  );

  return (
    <div
      className={cn(
        'transition-[padding] duration-200',
        open && 'lg:pr-(--aic-panel-width)',
      )}
    >
      <div className="mx-auto flex min-h-dvh max-w-336 flex-col px-4.5 md:px-10 xl:px-14">
        <a
          href="#main"
          className="fixed top-3 left-3 z-50 -translate-y-20 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground focus:translate-y-0"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main
          id="main"
          tabIndex={-1}
          className="flex grow flex-col gap-12 py-7 md:py-10"
        >
          <Outlet />
        </main>
        <footer className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t pt-6 pb-20 text-sm text-muted-foreground">
          <p>
            Meridian is a demonstration shop. Nothing is sold and nothing is
            charged.
          </p>
          <a
            href="https://github.com/Davit-000/meridia"
            className="text-primary underline underline-offset-4"
          >
            Source code
          </a>
        </footer>
      </div>
    </div>
  );
}
