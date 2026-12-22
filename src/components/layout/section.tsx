import type {FC, ReactNode} from 'react';

import {useId} from 'react';

type SectionProps = Readonly<{
  title: string;
  id?: string;
  /** Shown at the end of the title's line. */
  aside?: ReactNode;
  children: ReactNode;
}>;

export const Section: FC<SectionProps> = ({title, id, aside, children}) => {
  const titleId = useId();

  return (
    <section id={id} aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={titleId} className="font-display text-2xl">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
};
