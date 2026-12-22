import type {ComponentProps, FC} from 'react';
import type {VariantProps} from 'class-variance-authority';

import {cva} from 'class-variance-authority';
import {Slot} from 'radix-ui';

import {cn} from '#/utils/cn';

const textVariants = cva('max-w-[62ch]', {
  variants: {
    variant: {
      default: '',
      lead: 'text-lg leading-snug text-muted-foreground @3xl/page:text-xl',
      muted: 'text-muted-foreground',
      small: 'text-sm text-muted-foreground',
      price: 'text-xl font-semibold tabular-nums',
    },
  },
  defaultVariants: {variant: 'default'},
});

type TextProps = Readonly<
  ComponentProps<'p'> & VariantProps<typeof textVariants> & {asChild?: boolean}
>;

export const Text: FC<TextProps> = ({
  asChild = false,
  variant,
  className,
  ...props
}) => {
  const Comp = asChild ? Slot.Root : 'p';

  return (
    <Comp
      data-slot="text"
      className={cn(textVariants({variant}), className)}
      {...props}
    />
  );
};
