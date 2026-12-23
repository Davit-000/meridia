import type {FC} from 'react';

import {Text} from '#/components/common/text';

type LimitMeterProps = Readonly<{
  /** From 0 for nothing to 1 for all of it. */
  share: number;
  amount: string;
  limit: string;
}>;

/** How much of a limit is used, in words with a bar below them. */
export const LimitMeter: FC<LimitMeterProps> = ({share, amount, limit}) => (
  <div className="flex min-w-0 grow flex-col gap-1">
    <Text className="text-sm whitespace-nowrap tabular-nums">
      <span className="font-semibold">{amount}</span> of {limit}
    </Text>
    <div
      aria-hidden="true"
      className="h-1.5 overflow-hidden rounded-full bg-secondary"
    >
      <div
        className="h-full rounded-full bg-foreground transition-[width] duration-200"
        style={{width: `${Math.min(1, share) * 100}%`}}
      />
    </div>
  </div>
);
