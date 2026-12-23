import type {FC} from 'react';
import type {Moment} from '#/features/planner/utils/plan-moments';

import {CheckIcon, XIcon} from 'lucide-react';

import {Badge} from '#/components/ui/badge';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';

type GuideNoteProps = Readonly<Pick<Moment, 'title' | 'detail' | 'fits'>>;

/** What the light is at: a stop, or an instrument and whether it works there. */
export const GuideNote: FC<GuideNoteProps> = ({title, detail, fits}) => (
  <div className="rounded-lg bg-card">
    <Item variant="outline" size="sm" className="px-3 py-2">
      <ItemContent className="gap-0.5">
        <ItemTitle>
          {title}
          {fits === undefined ? null : (
            <Badge variant={fits ? 'secondary' : 'destructive'}>
              {fits ? <CheckIcon /> : <XIcon />}
              {fits ? 'Works here' : 'Not here'}
            </Badge>
          )}
        </ItemTitle>
        <ItemDescription className="line-clamp-none text-pretty tabular-nums">
          {detail}
        </ItemDescription>
      </ItemContent>
    </Item>
  </div>
);
