import type {FC} from 'react';
import type {LinkProps} from '@tanstack/react-router';

import {ConnectButton, useAiConnect} from '@tensorpass/aiconnect-react';

import {PlainLink} from '#/components/router/plain-link';
import {ThemeToggle} from '#/components/theme/theme-toggle';
import {Button} from '#/components/ui/button';
import {useAssistant} from '#/features/assistant/assistant-provider';
import {cn} from '#/utils/cn';

const PAGES: ReadonlyArray<Readonly<{to: LinkProps['to']; name: string}>> = [
  {to: '/', name: 'Catalog'},
  {to: '/planner', name: 'Kit planner'},
  {to: '/guides', name: 'Guides'},
  {to: '/reservations', name: 'Reservations'},
  {to: '/under-the-hood', name: 'Under the hood'},
];

const Account: FC = () => {
  const {client, state} = useAiConnect();

  if (state.status !== 'connected') {
    return (
      <ConnectButton className="h-11 min-h-11 rounded-lg border border-primary bg-transparent text-primary hover:bg-muted" />
    );
  }
  return (
    <p className="flex items-baseline gap-3 text-sm">
      <span>
        Your AI: <strong>{state.providerName}</strong>
      </span>
      <Button
        variant="link"
        className="h-auto p-0 text-sm"
        onClick={() => void client.disconnect()}
      >
        {state.account ? 'Sign out' : 'Disconnect'}
      </Button>
    </p>
  );
};

export const SiteHeader: FC = () => {
  const {open, toggle} = useAssistant();

  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b py-3 md:py-4">
      <PlainLink
        to="/"
        className="mr-auto font-display text-xl font-bold md:mr-0"
      >
        Meridian
      </PlainLink>
      <nav
        aria-label="Main"
        className="order-1 -mx-1 overflow-x-auto px-1 max-md:w-full md:order-none md:mr-auto"
      >
        <ul className="flex gap-5 whitespace-nowrap">
          {PAGES.map(({to, name}) => (
            <li key={name}>
              <PlainLink
                to={to}
                activeOptions={{exact: to === '/', includeSearch: false}}
                className="inline-block border-b-3 border-transparent py-2 hover:underline aria-[current=page]:border-primary"
              >
                {name}
              </PlainLink>
            </li>
          ))}
        </ul>
      </nav>
      {/* The open panel shows the account itself. */}
      <div className={cn('max-md:order-2', open && 'lg:hidden')}>
        <Account />
      </div>
      <ThemeToggle />
      <Button aria-expanded={open} onClick={toggle}>
        Ask Meridian
      </Button>
    </header>
  );
};
