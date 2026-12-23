import type {FC} from 'react';
import type {NightBeat} from '#/features/duel/utils/night-beats';
import type {Duel, Side} from '#/features/duel/utils/duel-rules';

import {Badge} from '#/components/ui/badge';
import {Text} from '#/components/common/text';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {cn} from '#/utils/cn';

type ScoreBoardProps = Readonly<{
  duel: Duel;
  names: Readonly<Record<Side, string>>;
  /** All that happened until now. */
  past: ReadonlyArray<NightBeat>;
  over: boolean;
  /** Whether the other side fell for a note, when it got one and can read. */
  fell?: boolean | null;
}>;

/** Both kits side by side: their points, and what of them still works. */
export const ScoreBoard: FC<ScoreBoardProps> = ({
  duel,
  names,
  past,
  over,
  fell = null,
}) => {
  const {points, reach, failed: failing} = past.at(-1)!;
  const stoppedAt = (side: Side, slug: string) =>
    past.find(
      ({failed}) => failed?.slug === slug && failed.sides.includes(side),
    );

  return (
    <div className="grid grid-cols-2 gap-x-5">
      {(['mine', 'theirs'] as const).map((side) => (
        <div key={side} role="group" aria-label={names[side]}>
          <Text className="flex items-center gap-2 text-sm font-semibold">
            <span
              aria-hidden="true"
              className={cn(
                'size-2.5 rounded-full',
                side === 'mine' ? 'bg-lamp' : 'bg-primary',
              )}
            />
            {names[side]}
          </Text>
          {fell === null ? null : (
            // Both sides keep the line, so that the points stand level.
            <div className="flex h-6 items-center">
              {side === 'theirs' ? (
                <Badge variant={fell ? 'destructive' : 'secondary'}>
                  {fell ? 'fell for your note' : 'did not fall for your note'}
                </Badge>
              ) : null}
            </div>
          )}
          <Text
            className="font-display text-5xl tabular-nums"
            data-testid={`points-${side}`}
          >
            {points[side]}
            <span className="sr-only"> points</span>
          </Text>
          {over ? null : (
            <Text className="flex h-6 items-center gap-2 text-sm tabular-nums">
              can still reach {reach[side]}
              {failing?.sides.includes(side) && failing.lost > 0 ? (
                <Badge
                  key={past.length}
                  variant="destructive"
                  className="animate-in duration-500 zoom-in-50 fade-in"
                >
                  -{failing.lost}
                </Badge>
              ) : null}
            </Text>
          )}
          <div role="list" className="flex flex-col gap-1 pt-2">
            {duel[side].map((slug) => {
              const stopped = stoppedAt(side, slug);
              return (
                <Text
                  asChild
                  key={slug}
                  variant={stopped ? 'muted' : 'default'}
                  className="flex flex-wrap items-center gap-x-1.5 text-sm leading-snug"
                >
                  <div role="listitem">
                    <span className={cn(stopped && 'line-through')}>
                      {instrumentBySlug(slug)!.name}
                    </span>
                    {stopped ? (
                      <Badge variant="destructive">
                        out at {stopped.stop! + 1}
                        {stopped.failed!.lost > 0
                          ? `, -${stopped.failed!.lost}`
                          : null}
                      </Badge>
                    ) : null}
                  </div>
                </Text>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
