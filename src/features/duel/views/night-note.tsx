import type {FC} from 'react';
import type {NightBeat} from '#/features/duel/utils/night-beats';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {costOf} from '#/features/duel/utils/night-beats';
import type {Side} from '#/features/duel/utils/duel-rules';

import {Text} from '#/components/common/text';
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

type NightNoteProps = Readonly<{
  beat: NightBeat;
  /** Who packed the other kit. */
  rival: string;
}>;

/** What the two lights are at: a stop, or an instrument that gives up there. */
export const NightNote: FC<NightNoteProps> = ({beat, rival}) => (
  <div className="rounded-lg bg-card wrap-anywhere">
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
        <ItemDescription className="line-clamp-none text-pretty tabular-nums">
          {beat.failed && beat.degreesC !== undefined
            ? `Works from ${instrumentBySlug(beat.failed.slug)!.operatingC[0]} °C. Here it is ${beat.degreesC} °C.`
            : beat.detail}
        </ItemDescription>
        {beat.failed ? (
          <Text className="text-sm leading-snug font-semibold tabular-nums">
            {costOf(beat, rival)}
          </Text>
        ) : null}
      </ItemContent>
    </Item>
  </div>
);
