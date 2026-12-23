import type {FC, ReactNode} from 'react';

import {ConfirmDialog} from '#/components/common/confirm-dialog';
import {SiteFooter} from '#/components/layout/site-footer';
import {SiteHeader} from '#/components/layout/site-header';
import {Button} from '#/components/ui/button';
import {Toaster} from '#/components/ui/sonner';
import {useIsDark} from '#/components/theme/theme-toggle';
import {useAssistant} from '#/features/assistant/views/assistant-provider';
import {LiveStrip} from '#/features/inspector/views/live-strip';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {ScriptedNotice} from '#/features/scripted-demo/views/scripted-notice';
import {TourStrip} from '#/features/tour/views/tour-strip';
import {cn} from '#/utils/cn';

type SiteShellProps = Readonly<{children: ReactNode}>;

/**
 * The frame of every page. Its content measures itself against `@container/page`
 * and not the window, since the docked assistant takes some of the width.
 */
export const SiteShell: FC<SiteShellProps> = ({children}) => {
  const {open} = useAssistant();
  const dark = useIsDark();
  const scripted = useIsScripted();

  return (
    <>
      <div
        className={cn(
          'transition-[padding] duration-200',
          // How much of the window's lower edge the notice takes.
          scripted ? 'pb-(--notice) [--notice-room:var(--notice)]' : null,
          open && 'lg:pr-(--assistant-width)',
        )}
      >
        <div className="@container/page mx-auto overflow-x-clip max-w-336 px-4.5 md:px-10">
          <div className="flex min-h-dvh flex-col">
            <Button
              asChild
              className="fixed top-3 left-3 z-50 -translate-y-20 focus:translate-y-0"
            >
              <a href="#main">Skip to content</a>
            </Button>
            <SiteHeader />
            <LiveStrip />
            <TourStrip />
            <main
              id="main"
              tabIndex={-1}
              className="flex grow flex-col gap-10 py-7 @3xl/page:py-10"
            >
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
      </div>
      <ScriptedNotice />
      <ConfirmDialog />
      <Toaster
        theme={dark ? 'dark' : 'light'}
        position="bottom-center"
        offset={{bottom: 'calc(var(--notice) + 1rem)'}}
        mobileOffset={{bottom: 'calc(var(--notice) + 0.5rem)'}}
      />
    </>
  );
};
