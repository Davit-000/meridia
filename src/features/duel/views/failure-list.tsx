import type {FC} from 'react';
import type {NightBeat} from '#/features/duel/utils/night-beats';

import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';
import {clockAt, costOf} from '#/features/duel/utils/night-beats';

type FailureListProps = Readonly<{
  past: ReadonlyArray<NightBeat>;
  rival: string;
}>;

/**
 * Each instrument that stopped, in its order. For a visitor who asked for less
 * motion, this is the night.
 */
export const FailureList: FC<FailureListProps> = ({past, rival}) => {
  const failures = past.filter(({failed}) => failed);

  return (
    <SectionCard title="What stopped, and what it cost">
      {failures.length > 0 ? (
        <ItemGroup className="grid gap-x-10 gap-y-4 @3xl/page:grid-cols-2">
          {failures.map((beat) => (
            <Item
              key={beat.title}
              role="listitem"
              size="sm"
              className="items-start p-0"
            >
              <ItemContent>
                <ItemTitle>
                  {clockAt(beat.hour)}, stop {beat.stop! + 1}: {beat.title}
                </ItemTitle>
                <ItemDescription className="line-clamp-none">
                  {beat.detail}
                </ItemDescription>
                <Text className="text-sm">{costOf(beat, rival)}</Text>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      ) : (
        <Text>Nothing stopped in either kit.</Text>
      )}
    </SectionCard>
  );
};
