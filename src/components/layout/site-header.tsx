import type {FC} from 'react';

import {MessageCircleIcon} from 'lucide-react';

import {AccountStatus} from '#/components/layout/account-status';
import {ReservationsLink} from '#/components/layout/reservations-link';
import {SiteMenu} from '#/components/layout/site-menu';
import {MENU} from '#/components/layout/site-pages';
import {useMenuEntry} from '#/components/layout/use-menu-entry';
import {NavLink} from '#/components/router/nav-link';
import {PlainLink} from '#/components/router/plain-link';
import {ThemeToggle} from '#/components/theme/theme-toggle';
import {Button} from '#/components/ui/button';
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from '#/components/ui/navigation-menu';
import {Separator} from '#/components/ui/separator';
import {useAssistant} from '#/features/assistant/views/assistant-provider';

export const SiteHeader: FC = () => {
  const {open, toggle, prepare, button} = useAssistant();
  const entryOf = useMenuEntry();

  return (
    <header>
      <div className="flex items-center gap-3 py-3 @4xl/page:gap-4 @4xl/page:py-4 @6xl/page:gap-6">
        <div className="@4xl/page:hidden">
          <SiteMenu />
        </div>
        <PlainLink to="/" className="font-display text-xl">
          Meridian
        </PlainLink>
        <NavigationMenu
          aria-label="Main"
          viewport={false}
          className="hidden @4xl/page:flex"
        >
          <NavigationMenuList className="gap-3 @6xl/page:gap-5">
            {MENU.flatMap(({pages}, group) =>
              pages.map((page, index) => (
                <NavigationMenuItem
                  key={page.name}
                  className="flex items-center gap-3 @6xl/page:gap-5"
                >
                  {group > 0 && index === 0 ? (
                    <Separator
                      orientation="vertical"
                      className="data-[orientation=vertical]:h-5"
                    />
                  ) : null}
                  <NavLink {...entryOf(page)}>{page.name}</NavLink>
                </NavigationMenuItem>
              )),
            )}
          </NavigationMenuList>
        </NavigationMenu>
        <div className="ml-auto flex items-center gap-2 @6xl/page:gap-4">
          <div className="hidden @md/page:block">
            <ReservationsLink />
          </div>
          <div className="hidden @4xl/page:block @6xl/page:hidden">
            <AccountStatus compact />
          </div>
          <div className="hidden @6xl/page:block">
            <AccountStatus />
          </div>
          <div className="hidden @xl/page:block">
            <ThemeToggle />
          </div>
          <Button
            ref={button}
            aria-expanded={open}
            data-early-tap="action"
            onPointerEnter={prepare}
            onFocus={prepare}
            onClick={toggle}
          >
            <MessageCircleIcon
              data-icon="inline-start"
              className="hidden @xl/page:block"
            />
            Ask Meridian
          </Button>
        </div>
      </div>
      <Separator />
    </header>
  );
};
