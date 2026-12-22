import type {FC, ReactNode} from 'react';

type PageHeaderProps = Readonly<{title: string; children?: ReactNode}>;

export const PageHeader: FC<PageHeaderProps> = ({title, children}) => (
  <div className="flex flex-col gap-3.5">
    <h1 className="font-display text-4xl md:text-5xl">{title}</h1>
    {children ? (
      <p className="max-w-[62ch] text-lg leading-snug text-muted-foreground md:text-xl">
        {children}
      </p>
    ) : null}
  </div>
);
