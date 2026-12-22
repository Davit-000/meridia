import type {FC, ReactNode} from 'react';

type BulletListProps = Readonly<{items: ReadonlyArray<ReactNode>}>;

export const BulletList: FC<BulletListProps> = ({items}) => (
  <ul
    data-slot="bullet-list"
    className="flex max-w-[62ch] list-disc flex-col gap-2.5 pl-5 marker:text-muted-foreground"
  >
    {items.map((item, index) => (
      <li key={index}>{item}</li>
    ))}
  </ul>
);
