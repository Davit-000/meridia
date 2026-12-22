import type {ComponentProps} from 'react';

import {createLink} from '@tanstack/react-router';

import {buttonVariants} from '#/components/ui/button';
import {cn} from '#/utils/cn';

const TextLinkAnchor = ({className, ...props}: ComponentProps<'a'>) => (
  <a
    className={cn(
      buttonVariants({variant: 'link'}),
      'h-auto justify-start p-0',
      className,
    )}
    {...props}
  />
);

export const TextLink = createLink(TextLinkAnchor);
