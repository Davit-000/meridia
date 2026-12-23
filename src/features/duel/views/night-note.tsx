import type {FC} from 'react';
import type {NightBeat} from '#/features/duel/utils/night-beats';
import type {Side} from '#/features/duel/utils/duel-rules';

import {Badge} from '#/components/ui/badge';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';

const OUT_OF: Readonly<Record<Side, string>> = {
  mine: 'Out of your kit',
  theirs: 'Out of the other kit',
};

type NightNoteProps = Readonly<{beat: NightBeat}>;

/** What the two lights are at: a stop, or an instrument that gives up there. */
export const NightNote: FC<NightNoteProps> = ({beat}) => (
  <div data-keep-clear className="rounded-lg bg-card">
    <Item variant="outline" size="sm" className="px-3 py-2">
      <ItemContent className="gap-0.5">
        <ItemTitle>
          {beat.title}
          {beat.failed ? (
            <Badge variant="destructive">
              {beat.failed.sides.length > 1
                ? 'Out of both kits'
                : OUT_OF[beat.failed.sides[0]!]}
            </Badge>
          ) : null}
        </ItemTitle>
        {beat.detail ? (
          <ItemDescription className="line-clamp-none text-pretty tabular-nums">
            {beat.detail}
          </ItemDescription>
        ) : null}
      </ItemContent>
    </Item>
  </div>
);
