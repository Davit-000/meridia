import type {FC} from 'react';

import {useState} from 'react';
import {MenuIcon} from 'lucide-react';

import {AccountStatus} from '#/components/layout/account-status';
import {SITE_PAGES} from '#/components/layout/site-pages';
import {ButtonLink} from '#/components/router/button-link';
import {ThemeToggle} from '#/components/theme/theme-toggle';
import {Button} from '#/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '#/components/ui/sheet';

/** The navigation on a narrow page. */
export const SiteMenu: FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu">
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Meridian</SheetTitle>
          <SheetDescription className="sr-only">
            The pages of the site
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="Main" className="flex flex-col gap-1 px-2">
          {SITE_PAGES.map(({to, name, icon: Icon}) => (
            <ButtonLink
              key={name}
              to={to}
              variant="ghost"
              activeOptions={{exact: to === '/', includeSearch: false}}
              activeProps={{className: 'bg-muted'}}
              className="justify-start"
              onClick={() => setOpen(false)}
            >
              <Icon data-icon="inline-start" />
              {name}
            </ButtonLink>
          ))}
        </nav>
        <SheetFooter className="items-start">
          <ThemeToggle />
          {/* An open menu would keep the connect window from being clicked. */}
          <AccountStatus onConnect={() => setOpen(false)} />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
