import type {FC} from 'react';

import {clockAt} from '#/features/duel/utils/night-beats';
import {cn} from '#/utils/cn';

type NightClockProps = Readonly<{
  /** Hours since the kits set off. */
  hour: number;
  className?: string;
}>;

/**
 * The hour of the night. On a large map it stands in the corner, and the box of
 * a failure keeps away from it. A phone's map has no room for both, so there it
 * stands beside the words. These name the hour too, for a screen reader.
 */
export const NightClock: FC<NightClockProps> = ({hour, className}) => (
  <div
    aria-hidden="true"
    data-part="clock"
    data-keep-clear
    className={cn('font-display whitespace-nowrap tabular-nums', className)}
  >
    {clockAt(hour)}
  </div>
);
