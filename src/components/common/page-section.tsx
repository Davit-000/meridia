import type {FC, ReactNode} from 'react';

import {useId} from 'react';

import {Heading} from '#/components/common/heading';

type PageSectionProps = Readonly<{
  title: string;
  id?: string;
  /** Shown at the end of the title's line. */
  aside?: ReactNode;
  children: ReactNode;
}>;

export const PageSection: FC<PageSectionProps> = ({
  title,
  id,
  aside,
  children,
}) => {
  const titleId = useId();

  return (
    <section id={id} aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <Heading level={2} size="section" id={titleId}>
          {title}
        </Heading>
        {aside}
      </div>
      {children}
    </section>
  );
};
