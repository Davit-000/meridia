import type {ComponentProps, FC} from 'react';

import {buttonVariants} from '#/components/ui/button';
import {cn} from '#/utils/cn';

type ExternalLinkProps = Readonly<ComponentProps<'a'> & {href: string}>;

/** A link that leaves the site. Pages of the site use the router's links. */
export const ExternalLink: FC<ExternalLinkProps> = ({className, ...props}) => (
  <a
    data-slot="external-link"
    className={cn(
      buttonVariants({variant: 'link'}),
      'inline h-auto p-0 text-[length:inherit] whitespace-normal',
      className,
    )}
    {...props}
  />
);
