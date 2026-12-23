import {Outlet, ScriptOnce, createFileRoute} from '@tanstack/react-router';

import {SiteShell} from '#/components/layout/site-shell';
import {AssistantProvider} from '#/features/assistant/views/assistant-provider';
import {DuelProvider} from '#/features/duel/views/duel-provider';
import {PlannerProvider} from '#/features/planner/views/planner-provider';
import {useShopRefresh} from '#/features/reservations/hooks/use-shop-refresh';
import {SecondApproval} from '#/features/second-approval/views/second-approval';
import {
  announceScripted,
  isScripted,
} from '#/features/scripted-demo/utils/scripted-mode';
import {earlyTapsScript, useEarlyTaps} from '#/hooks/use-early-taps';
import {AiProvider} from '#/integrations/ai-connect/ai-provider';

/** Every page but the sign-in's return page, which must have no AI client. */
export const Route = createFileRoute('/_site')({
  component: SiteLayout,
});

function SiteLayout() {
  useShopRefresh();
  useEarlyTaps();

  return (
    <AiProvider announceWallet={isScripted() ? announceScripted : undefined}>
      <ScriptOnce>{earlyTapsScript}</ScriptOnce>
      <AssistantProvider>
        <PlannerProvider>
          <DuelProvider>
            <SiteShell>
              <Outlet />
            </SiteShell>
          </DuelProvider>
          <SecondApproval />
        </PlannerProvider>
      </AssistantProvider>
    </AiProvider>
  );
}
