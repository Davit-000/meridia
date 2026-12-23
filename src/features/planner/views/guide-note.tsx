import type {FC} from 'react';

import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';

type GuideNoteProps = Readonly<{title: string; detail?: string}>;

/** What the AI's light is at, in the shop's own numbers. */
export const GuideNote: FC<GuideNoteProps> = ({title, detail}) => (
  <div className="rounded-lg bg-card">
    <Item variant="outline" size="sm" className="px-3 py-1.5">
      <ItemContent className="gap-0">
        <ItemTitle>{title}</ItemTitle>
        {detail ? (
          <ItemDescription className="tabular-nums">{detail}</ItemDescription>
        ) : null}
      </ItemContent>
    </Item>
  </div>
);
