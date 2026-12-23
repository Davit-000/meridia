import type {FC} from 'react';

import {CheckIcon, XIcon} from 'lucide-react';

import {Badge} from '#/components/ui/badge';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';

export type LightNoteProps = Readonly<{
  title: string;
  detail: string;
  /** Whether the instrument in question works there. */
  fits?: boolean;
}>;

/** What the light is at: a stop, or an instrument and whether it works there. */
export const LightNote: FC<LightNoteProps> = ({title, detail, fits}) => (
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
