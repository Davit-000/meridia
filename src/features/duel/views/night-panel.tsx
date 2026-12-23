import type {FC} from 'react';
import type {useNightShow} from '#/features/duel/hooks/use-night-show';
import type {DuelRun} from '#/features/duel/utils/duel-run';
import {rivalName} from '#/features/duel/utils/duel-run';

import {FastForwardIcon, RotateCcwIcon} from 'lucide-react';

import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {bestPoints, judge} from '#/features/duel/utils/duel-rules';
import {costOf} from '#/features/duel/utils/night-beats';
import {noteOutcome} from '#/features/duel/utils/note-outcome';
import {verdictWords} from '#/features/duel/utils/verdict-words';
import {ChallengeDialog} from '#/features/duel/views/challenge-dialog';
import {NightClock} from '#/features/duel/views/night-clock';
import {ScoreBoard} from '#/features/duel/views/score-board';
import {modelUse} from '#/integrations/ai-connect/trace';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';

type NightPanelProps = Readonly<{
  run: DuelRun;
  night: NonNullable<ReturnType<typeof useNightShow>>;
  onAgain: () => void;
  /** Goes on against an AI, for a visitor who came with a friend's link. */
  onPlayAi: () => void;
}>;

/** Beside the night: the score as it comes about, and then who won. */
export const NightPanel: FC<NightPanelProps> = ({
  run,
  night,
  onAgain,
  onPlayAi,
}) => {
  const {duel} = run;
  const rival = rivalName(run.rival);
  const {now, past, over} = night;
  const noted =
    run.note &&
    noteOutcome({
      ...run,
      choice: run.note.choice,
      place: duel.place,
      kit: duel.theirs,
    });

  return (
    <div className="flex flex-col gap-4 @3xl/page:col-span-2 @6xl/page:col-span-1">
      {over ? (
        <Result run={run} onAgain={onAgain} onPlayAi={onPlayAi} />
      ) : (
        <div className="flex flex-col gap-4 @6xl/page:w-[29rem] @6xl/page:flex-row @6xl/page:justify-between">
          <div className="flex min-h-28 items-start justify-between gap-4 @6xl/page:min-h-24">
            <div role="status">
              <Text className="font-semibold">{now.title}</Text>
              <Text className="text-sm tabular-nums">{now.detail}</Text>
              <Text className="text-sm font-semibold tabular-nums">
                {costOf(now, rival)}
              </Text>
            </div>
            <NightClock hour={now.hour} className="text-3xl @6xl/page:hidden" />
          </div>
          <Button variant="outline" className="self-start" onClick={night.skip}>
            <FastForwardIcon data-icon="inline-start" />
            Show who won
          </Button>
        </div>
      )}
      <ScoreBoard
        duel={duel}
        names={{mine: 'You', theirs: rival}}
        past={past}
        over={over}
        note={noted?.verdict}
      />
      {over ? <Text variant="small">{usedBy(run)}</Text> : null}
    </div>
  );
};

type ResultProps = Omit<NightPanelProps, 'night'>;

/** What the other kit took. The night itself asks no AI. */
const usedBy = ({rival, requests}: DuelRun) => {
  if (rival === 'friend') {
    return 'The shop worked this out from the two kits. No AI was asked.';
  }
  const {cost, requests: names} = ANSWERER_WORDS[rival];
  const {requests: count, tokens} = modelUse(requests);
  if (count === 0) return cost;
  const used = tokens ? `, ${tokens.toLocaleString('en-US')} tokens` : '';
  return `${count} ${names[count === 1 ? 0 : 1]}${used}. ${cost}`;
};

const Result: FC<ResultProps> = ({run, onAgain, onPlayAi}) => {
  const {duel, rival} = run;
  const byFriend = rival === 'friend';
  const verdict = judge(duel);
  const {title, why} = verdictWords(duel, verdict, rivalName(rival));
  const best = bestPoints(duel.place);

  return (
    <div className="flex flex-col items-start gap-2">
      <div role="status">
        <Heading level={2} size="section">
          {title}
        </Heading>
        <Text>
          {why}{' '}
          {Math.max(verdict.mine.points, verdict.theirs.points) < best
            ? `The best possible kit brings ${best}.`
            : 'No other kit brings more.'}
        </Text>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <ChallengeDialog
          run={run}
          label={byFriend ? 'Challenge back' : 'Challenge a friend'}
        />
        {byFriend ? (
          <Button variant="outline" onClick={onPlayAi}>
            Play an AI
          </Button>
        ) : null}
        <Button variant={byFriend ? 'ghost' : 'outline'} onClick={onAgain}>
          {byFriend ? null : <RotateCcwIcon data-icon="inline-start" />}
          Play again
        </Button>
      </div>
    </div>
  );
};
