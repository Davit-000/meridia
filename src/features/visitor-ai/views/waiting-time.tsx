import type {FC} from 'react';

import {useEffect, useState} from 'react';

import {Text} from '#/components/common/text';

type WaitingTimeProps = Readonly<{
  /** As `performance.now()` told it. */
  since: number | undefined;
}>;

/**
 * How long an AI has been at work. It is no part of the status beside it, or a
 * screen reader would say every second.
 */
export const WaitingTime: FC<WaitingTimeProps> = ({since}) => {
  const [now, setNow] = useState(since);

  useEffect(() => {
    if (since === undefined) return;
    const tick = () => setNow(performance.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [since]);

  return since === undefined ? null : (
    <Text variant="small" className="tabular-nums" data-testid="waiting-time">
      {Math.max(0, Math.round(((now ?? since) - since) / 1000))} s
    </Text>
  );
};
