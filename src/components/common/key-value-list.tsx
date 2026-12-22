import type {FC, ReactNode} from 'react';

import {cn} from '#/utils/cn';

export type KeyValueItem = Readonly<{label: string; value: ReactNode}>;

type KeyValueListProps = Readonly<{
  items: ReadonlyArray<KeyValueItem>;
  className?: string;
}>;

export const KeyValueList: FC<KeyValueListProps> = ({items, className}) => (
  <dl
    data-slot="key-value-list"
    className={cn('divide-y border-y tabular-nums', className)}
  >
    {items.map(({label, value}) => (
      <div
        key={label}
        className="grid grid-cols-[7rem_1fr] gap-4 py-2.5 @xl/page:grid-cols-[12rem_1fr]"
      >
        <dt className="text-muted-foreground">{label}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);
