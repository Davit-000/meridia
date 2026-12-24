import type {FC} from 'react';
import type {useNightShow} from '#/features/duel/hooks/use-night-show';
import type {DuelRun} from '#/features/duel/utils/duel-run';

import {Text} from '#/components/common/text';
import {rivalName} from '#/features/duel/utils/duel-run';
import {costOf} from '#/features/duel/utils/night-beats';
import {resultWords} from '#/features/duel/utils/verdict-words';

type NightNewsProps = Readonly<{
  run?: DuelRun;
  night: ReturnType<typeof useNightShow>;
}>;

const newsOf = (
  run: DuelRun,
  {over, now}: NonNullable<NightNewsProps['night']>,
) => {
  const rival = rivalName(run);
  if (!over) return [now.title, now.detail, costOf(now, rival)];
  const {title, why} = resultWords(run.duel, rival);
  return [title, why];
};

/**
 * Reads the night out to a screen reader, and then who won. It is always on the
 * page: many screen readers say nothing of a box that arrives with its text.
 */
export const NightNews: FC<NightNewsProps> = ({run, night}) => (
  <div role="status" className="sr-only">
    {run && night
      ? newsOf(run, night)
          .filter(Boolean)
          .map((words) => <Text key={words}>{words}</Text>)
      : null}
  </div>
);
