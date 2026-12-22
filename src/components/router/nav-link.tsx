import type {ComponentProps} from 'react';

import {createLink} from '@tanstack/react-router';

import {NavigationMenuLink} from '#/components/ui/navigation-menu';
import {cn} from '#/utils/cn';

const NavAnchor = ({ref, className, ...props}: ComponentProps<'a'>) => (
  <NavigationMenuLink
    asChild
    className={cn(
      'rounded-none border-b-3 border-transparent px-0 py-2 text-base hover:bg-transparent hover:underline focus:bg-transparent aria-[current=page]:border-primary aria-[current=page]:hover:no-underline',
      className,
    )}
  >
    <a ref={ref} {...props} />
  </NavigationMenuLink>
);

/** A link of the main navigation. */
export const NavLink = createLink(NavAnchor);
