import type {FC, ReactNode} from 'react';
import type {SitePage} from '#/components/layout/site-pages';

import {useId, useState} from 'react';
import {MenuIcon} from 'lucide-react';

import {AccountStatus} from '#/components/layout/account-status';
import {ReservationCount} from '#/components/layout/reservation-count';
import {MENU, RESERVATIONS} from '#/components/layout/site-pages';
import {useMenuEntry} from '#/components/layout/use-menu-entry';
import {Text} from '#/components/common/text';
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

type MenuGroupProps = Readonly<{name: string; children: ReactNode}>;

const MenuGroup: FC<MenuGroupProps> = ({name, children}) => {
  const id = useId();

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-1">
      <Text variant="small" id={id} className="px-4">
        {name}
      </Text>
      {children}
    </div>
  );
};

type MenuLinkProps = Readonly<{
  page: SitePage;
  onOpen: () => void;
  /** Stands after the name. */
  children?: ReactNode;
}>;

const MenuLink: FC<MenuLinkProps> = ({page, onOpen, children}) => {
  const {icon: Icon, name} = page;
  const entryOf = useMenuEntry();

  return (
    <ButtonLink
      {...entryOf(page)}
      variant="ghost"
      className="justify-start aria-[current]:bg-muted"
      onClick={onOpen}
    >
      <Icon data-icon="inline-start" />
      {name}
      {children}
    </ButtonLink>
  );
};

/** The navigation on a narrow page. */
export const SiteMenu: FC = () => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Menu"
          data-early-tap="action"
        >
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
        <nav aria-label="Main" className="flex flex-col gap-5 px-2">
          {MENU.map(({name, pages}) => (
            <MenuGroup key={name} name={name}>
              {pages.map((page) => (
                <MenuLink key={page.name} page={page} onOpen={close} />
              ))}
            </MenuGroup>
          ))}
          <MenuGroup name="Held for you">
            <MenuLink page={RESERVATIONS} onOpen={close}>
              <ReservationCount />
            </MenuLink>
          </MenuGroup>
        </nav>
        <SheetFooter className="items-start">
          <ThemeToggle />
          {/* An open menu would keep the connect window from being clicked. */}
          <AccountStatus onConnect={close} />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
