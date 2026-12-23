import type {FC} from 'react';
import type {Watch} from '#/features/raid/hooks/use-raid';

import {ChevronRightIcon} from 'lucide-react';

import {Badge} from '#/components/ui/badge';
import {DEFENCES} from '#/features/raid/data/defences';
import {cn} from '#/utils/cn';

type PassageProps = Readonly<{
  /** The defence the boat is at now, or where it was stopped. */
  watch?: Watch;
  /** The first defence that this attack meets. */
  from: number;
  /** How far the visitor has come so far. */
  furthest: number;
}>;

/** The way in, as a list: what the picture shows, for everyone who reads it. */
export const Passage: FC<PassageProps> = ({watch, from, furthest}) => (
  <div
    role="list"
    aria-label="The seven defences, in order"
    className="flex flex-wrap items-center gap-x-1 gap-y-2"
  >
    {DEFENCES.map(({id, name, asks, side}, index) => {
      const stopped = watch?.at === index && watch.word === 'stopped';
      const passed = watch
        ? index >= from &&
          (index < watch.at || (index === watch.at && watch.word === 'open'))
        : false;
      return (
        <div key={id} role="listitem" className="flex items-center gap-1">
          <Badge
            title={asks}
            variant={stopped ? 'default' : passed ? 'secondary' : 'outline'}
            className={cn(
              watch && index < from && 'border-dashed text-muted-foreground',
            )}
          >
            {name}
            <span className="sr-only">
              , {side === 'browser' ? 'in your browser' : 'on the server'}
              {watch && index < from ? ', not on this way' : ''}
              {stopped ? ', stopped you here' : passed ? ', let you pass' : ''}
              {index === furthest ? ', the furthest you have come' : ''}
            </span>
          </Badge>
          {index < DEFENCES.length - 1 ? (
            <ChevronRightIcon
              aria-hidden="true"
              className="size-3.5 text-muted-foreground"
            />
          ) : null}
        </div>
      );
    })}
  </div>
);
