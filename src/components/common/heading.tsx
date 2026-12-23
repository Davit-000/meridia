import type {ComponentProps, FC} from 'react';
import type {VariantProps} from 'class-variance-authority';

import {cva} from 'class-variance-authority';

import {cn} from '#/utils/cn';

const headingVariants = cva('', {
  variants: {
    size: {
      stage: 'font-display text-3xl @3xl/page:text-4xl @6xl/page:text-5xl',
      page: 'font-display text-4xl @3xl/page:text-5xl',
      section: 'font-display text-2xl',
      card: 'text-lg leading-snug font-semibold',
      inherit: '',
    },
  },
});

type HeadingProps = Readonly<
  ComponentProps<'h1'> &
    Required<VariantProps<typeof headingVariants>> & {level: 1 | 2 | 3}
>;

/** `level` is the place in the outline, `size` only the look. */
export const Heading: FC<HeadingProps> = ({
  level,
  size,
  className,
  ...props
}) => {
  const Tag = `h${level}` as const;

  return (
    <Tag
      data-slot="heading"
      className={cn(headingVariants({size}), className)}
      {...props}
    />
  );
};
