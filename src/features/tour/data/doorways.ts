import type {LinkProps} from '@tanstack/react-router';
import type {LucideIcon} from 'lucide-react';

import {MapIcon, SailboatIcon, UsersIcon} from 'lucide-react';

import {KIT_FOR_TWO} from '#/features/second-approval/data/class-kit';

type Doorway = Readonly<{
  title: string;
  /** What will happen there, in one sentence. */
  text: string;
  to: LinkProps['to'];
  hash?: string;
  icon: LucideIcon;
}>;

export const DOORWAYS: ReadonlyArray<Doorway> = [
  {
    title: 'Plan a kit',
    text: 'Your AI packs for a real path while you watch, and the shop checks what it chose.',
    to: '/planner',
    icon: MapIcon,
  },
  {
    title: 'Rob the shop',
    text: 'You attack our server to get a kit without a passkey, and see which check stops you.',
    to: '/rob-the-shop',
    icon: SailboatIcon,
  },
  {
    title: 'Approve with a second person',
    text: 'You reserve a kit above $500, and someone else has to approve it on their phone.',
    to: '/reservations',
    hash: KIT_FOR_TWO,
    icon: UsersIcon,
  },
];
