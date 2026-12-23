import type {LinkProps} from '@tanstack/react-router';
import type {LucideIcon} from 'lucide-react';

import {
  BackpackIcon,
  BookOpenIcon,
  CompassIcon,
  SailboatIcon,
  TicketIcon,
  WrenchIcon,
} from 'lucide-react';

type SitePage = Readonly<{
  to: LinkProps['to'];
  /** The part of the page it leads to. */
  hash?: string;
  name: string;
  icon: LucideIcon;
}>;

export const SITE_PAGES: ReadonlyArray<SitePage> = [
  {to: '/', name: 'Plan a kit', icon: BackpackIcon},
  {to: '/', hash: 'catalog', name: 'Catalog', icon: CompassIcon},
  {to: '/guides', name: 'Guides', icon: BookOpenIcon},
  {to: '/reservations', name: 'Reservations', icon: TicketIcon},
  {to: '/rob-the-shop', name: 'Rob us', icon: SailboatIcon},
  {to: '/under-the-hood', name: 'Under the hood', icon: WrenchIcon},
];

/** Two entries share the home page, so there the hash tells which one is open. */
export const activeOptionsOf = ({to}: Pick<SitePage, 'to'>) => ({
  exact: to === '/',
  includeHash: to === '/',
  includeSearch: false,
});
