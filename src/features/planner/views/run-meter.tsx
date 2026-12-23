import type {FC} from 'react';
import type {PlanRun} from '#/features/planner/views/planner-provider';

import {useEffect, useState} from 'react';

import {Text} from '#/components/common/text';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {modelUse} from '#/integrations/ai-connect/trace';

const TICK_MS = 100;

/** Milliseconds since the run started, until it ended. */
const useElapsed = ({startedAt, endedAt}: PlanRun) => {
  const [now, setNow] = useState(startedAt);

  useEffect(() => {
    if (endedAt !== undefined) return;
    const timer = setInterval(() => setNow(performance.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [endedAt]);

  return Math.max(0, (endedAt ?? now) - startedAt);
};

type RunMeterProps = Readonly<{
  run: PlanRun;
  /** The chart still plays what the run did. */
  playing: boolean;
}>;

/** What the run took. It leaves out what the provider does not report. */
export const RunMeter: FC<RunMeterProps> = ({run, playing}) => {
  const elapsed = useElapsed(run);
  const {cost, requests: names} = ANSWERER_WORDS[run.answerer];
  const {requests, tokens} = modelUse(run.requests);
  const ended = run.endedAt !== undefined;

  // It failed before anybody was asked, so there is nothing to add up.
  if (ended && requests === 0) return null;

  return (
    <Text variant="small" className="tabular-nums">
      {requests} {names[requests === 1 ? 0 : 1]}
      {ended && tokens
        ? `, ${tokens.toLocaleString('en-US')} tokens`
        : null}, {(elapsed / 1000).toFixed(1)} s.{' '}
      {ended && !playing ? cost : null}
    </Text>
  );
};
