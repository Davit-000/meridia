import type {ComponentProps} from 'react';
import type {VariantProps} from 'class-variance-authority';

import {createLink} from '@tanstack/react-router';

import type {buttonVariants} from '#/components/ui/button';
import {Button} from '#/components/ui/button';

type ButtonLinkAnchorProps = Readonly<
  ComponentProps<'a'> & VariantProps<typeof buttonVariants>
>;

const ButtonLinkAnchor = ({
  ref,
  className,
  variant,
  size,
  ...props
}: ButtonLinkAnchorProps) => {
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <a ref={ref} {...props} />
    </Button>
  );
};

export const ButtonLink = createLink(ButtonLinkAnchor);
