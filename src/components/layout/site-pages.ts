import type {LinkProps} from '@tanstack/react-router';
import type {LucideIcon} from 'lucide-react';

import {
  BackpackIcon,
  BookOpenIcon,
  CompassIcon,
  TicketIcon,
  WrenchIcon,
} from 'lucide-react';

type SitePage = Readonly<{
  to: LinkProps['to'];
  name: string;
  icon: LucideIcon;
}>;

export const SITE_PAGES: ReadonlyArray<SitePage> = [
  {to: '/', name: 'Catalog', icon: CompassIcon},
  {to: '/planner', name: 'Kit planner', icon: BackpackIcon},
  {to: '/guides', name: 'Guides', icon: BookOpenIcon},
  {to: '/reservations', name: 'Reservations', icon: TicketIcon},
  {to: '/under-the-hood', name: 'Under the hood', icon: WrenchIcon},
];
