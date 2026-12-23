import type {FC} from 'react';
import type {TripSlug} from '#/features/trips/data/trips';

import {BackpackIcon, SquareIcon} from 'lucide-react';

import {AiTaskStatus} from '#/components/common/ai-task-status';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {DUEL_REQUESTS} from '#/features/duel/utils/duel-run';
import {useDuel} from '#/features/duel/views/duel-provider';
import {NoteDialog} from '#/features/duel/views/note-dialog';
import {PackingBar} from '#/features/duel/views/packing-bar';
import {PackingList} from '#/features/duel/views/packing-list';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';

const RIVALS = {
  own: 'my AI',
  free: 'the free AI',
  scripted: 'the script',
} as const;

type PackingPanelProps = Readonly<{place: TripSlug; onPlan: () => void}>;

/** The visitor packs here by tapping, and then their AI does the same. */
export const PackingPanel: FC<PackingPanelProps> = ({place, onPlan}) => {
  const duel = useDuel();
  const answerer = useAnswerer();
  const scripted = useIsScripted();
  const kit = duel.kitFor(place);
  const busy = duel.status !== 'idle';

  return (
    <div className="flex flex-col gap-3 @3xl/page:col-span-2 @6xl/page:col-span-1">
      <Text className="text-sm">
        A tap packs an instrument. It brings its points at each stop, until it
        gets too cold for it.
      </Text>
      <PackingList
        place={place}
        kit={kit}
        disabled={busy}
        onPack={(next) => duel.pack(place, next)}
      />
      <AiTaskStatus
        status={duel.status}
        running={`${ANSWERER_WORDS[duel.packer ?? 'own'].subject} is packing. It gets the same list${duel.note ? ', your note' : ''} and not your kit`}
        problem={duel.problem}
      />
      <PackingBar place={place} kit={kit}>
        {busy ? null : (
          <AiOffer
            compact
            requests={DUEL_REQUESTS}
            task="game"
            withScript={false}
          />
        )}
        {busy ? (
          <Button
            key="stop"
            variant="outline"
            className="self-start"
            onClick={duel.stop}
          >
            <SquareIcon data-icon="inline-start" />
            Stop
          </Button>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Button
              key="challenge"
              disabled={kit.length === 0}
              onClick={() => duel.challengeAi(place)}
            >
              <BackpackIcon data-icon="inline-start" />
              Now {RIVALS[answerer ?? 'own']} packs
            </Button>
            <NoteDialog place={place} note={duel.note} onSlip={duel.slip} />
          </div>
        )}
      </PackingBar>
      {busy ? null : (
        <Text variant="small">
          {scripted ? null : (
            <>
              No AI?{' '}
              <Button
                variant="link"
                className="h-auto p-0 text-sm"
                disabled={kit.length === 0}
                onClick={() => duel.challengeRules(place)}
              >
                Play against fixed rules
              </Button>{' '}
              that take the most points for the money.{' '}
            </>
          )}
          <Button
            variant="link"
            className="h-auto p-0 text-sm"
            onClick={onPlan}
          >
            Have a kit planned instead
          </Button>
        </Text>
      )}
    </div>
  );
};
