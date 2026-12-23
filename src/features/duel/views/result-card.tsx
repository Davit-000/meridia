import type {FC} from 'react';
import type {DuelRun} from '#/features/duel/utils/duel-run';

import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {TEST_NIGHTS} from '#/features/duel/data/test-nights';
import {judge} from '#/features/duel/utils/duel-rules';
import {rivalName} from '#/features/duel/utils/duel-run';
import {nightBeats} from '#/features/duel/utils/night-beats';
import {verdictWords} from '#/features/duel/utils/verdict-words';
import {NightProfile} from '#/features/duel/views/night-profile';
import {ScoreBoard} from '#/features/duel/views/score-board';
import {TRIPS} from '#/features/trips/data/trips';
import {formatDay} from '#/utils/format';

type ResultCardProps = Readonly<{run: DuelRun}>;

/** A whole game in one picture, for a visitor who wants to show it. */
export const ResultCard: FC<ResultCardProps> = ({run}) => {
  const {duel} = run;
  const past = nightBeats(duel);
  const name = rivalName(run);
  const {title} = verdictWords(duel, judge(duel), name);

  return (
    <div
      role="group"
      aria-label="The result"
      className="night wrap-anywhere flex flex-col gap-3 overflow-hidden rounded-lg bg-background p-4 text-foreground"
    >
      <div>
        <Heading level={3} size="section">
          {title}
        </Heading>
        <Text className="text-sm">
          {TRIPS[duel.place].name}, the night of{' '}
          {formatDay(TEST_NIGHTS[duel.place].date)}
        </Text>
      </div>
      <NightProfile place={duel.place} past={past} />
      <ScoreBoard
        duel={duel}
        names={{mine: 'You', theirs: name}}
        past={past}
        over
      />
    </div>
  );
};
