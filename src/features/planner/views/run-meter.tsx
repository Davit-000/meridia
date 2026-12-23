import type {FC} from 'react';
import type {PlanRun} from '#/features/planner/utils/plan-run';

import {useEffect, useState} from 'react';

import {Text} from '#/components/common/text';
import {requestsInWords} from '#/features/visitor-ai/utils/answerer';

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

type RunMeterProps = Readonly<{run: PlanRun}>;

/**
 * What a run took until now. One that was stopped or failed keeps this line and
 * gets no bill, since nobody reports what its last request took.
 */
export const RunMeter: FC<RunMeterProps> = ({run}) => {
  const elapsed = useElapsed(run);
  const requests = run.requests.length;

  // It failed before anybody was asked, so there is nothing to add up.
  if (run.endedAt !== undefined && requests === 0) return null;

  return (
    <Text variant="small" className="tabular-nums">
      {requestsInWords(requests, run.answerer)}, {(elapsed / 1000).toFixed(1)}{' '}
      s.
    </Text>
  );
};
