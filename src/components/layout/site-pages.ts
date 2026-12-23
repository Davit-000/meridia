import type {LinkProps} from '@tanstack/react-router';
import type {LucideIcon} from 'lucide-react';

import {
  BackpackIcon,
  BookOpenIcon,
  CompassIcon,
  MapIcon,
  SailboatIcon,
  TicketIcon,
  WrenchIcon,
} from 'lucide-react';

export type SitePage = Readonly<{
  to: LinkProps['to'];
  name: string;
  icon: LucideIcon;
}>;

type MenuGroup = Readonly<{name: string; pages: ReadonlyArray<SitePage>}>;

/** The order says what the site is: things to try, a shop, and how it works. */
export const MENU: ReadonlyArray<MenuGroup> = [
  {
    name: 'Try it',
    pages: [
      {to: '/', name: 'Play', icon: BackpackIcon},
      {to: '/planner', name: 'Plan a kit', icon: MapIcon},
      {to: '/rob-the-shop', name: 'Rob us', icon: SailboatIcon},
    ],
  },
  {
    name: 'The shop',
    pages: [{to: '/catalog', name: 'Shop', icon: CompassIcon}],
  },
  {
    name: 'How it works',
    pages: [{to: '/under-the-hood', name: 'Under the hood', icon: WrenchIcon}],
  },
];

/** Like the basket of other shops, so it stands apart from the pages. */
export const RESERVATIONS: SitePage = {
  to: '/reservations',
  name: 'Reservations',
  icon: TicketIcon,
};

/** Reached from the shop, and in no menu. */
export const GUIDES: SitePage = {
  to: '/guides',
  name: 'Guides',
  icon: BookOpenIcon,
};

/** Pages without an entry of their own, and the entry that they are part of. */
const PART_OF = new Map([
  ['challenge', '/'],
  ['instruments', '/catalog'],
  ['guides', '/catalog'],
]);

/** The address of the entry that is marked while this page is open. */
export const menuEntryOf = (path: string) => {
  const section = path.split('/')[1] ?? '';
  return PART_OF.get(section) ?? `/${section}`;
};
