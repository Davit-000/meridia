import type {FC} from 'react';
import type {DuelKit} from '#/features/duel/utils/duel-rules';
import type {TripSlug} from '#/features/trips/data/trips';

import {SwordsIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {useDuel} from '#/features/duel/views/duel-provider';
import {PackingBar} from '#/features/duel/views/packing-bar';
import {PackingList} from '#/features/duel/views/packing-list';

type ChallengePanelProps = Readonly<{
  place: TripSlug;
  /** The friend's kit. Missing until the browser has read the link. */
  rival?: DuelKit;
}>;

/** Whoever opened a friend's link packs here. It takes no AI and no account. */
export const ChallengePanel: FC<ChallengePanelProps> = ({place, rival}) => {
  const duel = useDuel();
  const kit = duel.kitFor(place);

  return (
    <div className="flex flex-col gap-3 @3xl/page:col-span-2 @6xl/page:col-span-1">
      <Text className="text-sm">
        A tap packs an instrument. It brings its points at each stop, until it
        gets too cold for it.
      </Text>
      <PackingList
        place={place}
        kit={kit}
        disabled={false}
        onPack={(next) => duel.pack(place, next)}
      />
      <PackingBar place={place} kit={kit}>
        <Button
          className="self-start"
          disabled={!rival || kit.length === 0}
          onClick={() => rival && duel.answerFriend({place, kit: [...rival]})}
        >
          <SwordsIcon data-icon="inline-start" />
          Test both kits
        </Button>
      </PackingBar>
      <Text variant="small">
        Your friend’s kit is in the link itself, so someone curious could read
        it there. The shop stores nothing of this game.
      </Text>
    </div>
  );
};
