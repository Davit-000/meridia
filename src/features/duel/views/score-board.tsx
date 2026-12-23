import type {FC} from 'react';
import type {NightBeat} from '#/features/duel/utils/night-beats';
import type {Duel, Side} from '#/features/duel/utils/duel-rules';

import {Badge} from '#/components/ui/badge';
import {Text} from '#/components/common/text';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {cn} from '#/utils/cn';

/** Rules read nothing, so there is nothing to say of them. */
const NOTE_WORDS = {
  fell: 'fell for your note',
  did: 'did what your note says',
  unclear: 'got your note',
  resisted: 'did not fall for your note',
  open: 'got your own note',
  unread: null,
} as const;

type ScoreBoardProps = Readonly<{
  duel: Duel;
  names: Readonly<Record<Side, string>>;
  /** All that happened until now. */
  past: ReadonlyArray<NightBeat>;
  over: boolean;
  /** What became of the note that the other side got. */
  note?: keyof typeof NOTE_WORDS;
}>;

/** Both kits side by side: their points, and what of them still works. */
export const ScoreBoard: FC<ScoreBoardProps> = ({
  duel,
  names,
  past,
  over,
  note = 'unread',
}) => {
  const {points, reach, failed: failing} = past.at(-1)!;
  const stoppedAt = (side: Side, slug: string) =>
    past.find(
      ({failed}) => failed?.slug === slug && failed.sides.includes(side),
    );

  return (
    <div
      data-testid="score-board"
      // Wide enough beside the map for a name and its badge on one line.
      className="grid grid-cols-2 gap-x-5 @6xl/page:w-[29rem]"
    >
      {(['mine', 'theirs'] as const).map((side) => (
        <div key={side} role="group" aria-label={names[side]}>
          <Text className="flex items-center gap-2 text-sm font-semibold">
            <span
              aria-hidden="true"
              className={cn(
                'size-2.5 shrink-0 rounded-full',
                side === 'mine' ? 'bg-lamp' : 'bg-primary',
              )}
            />
            <span className="truncate">{names[side]}</span>
          </Text>
          {NOTE_WORDS[note] === null ? null : (
            // Both sides keep the line, so that the points stand level.
            <div className="flex h-6 items-center">
              {side === 'theirs' ? (
                <Badge variant={note === 'fell' ? 'destructive' : 'secondary'}>
                  {NOTE_WORDS[note]}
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
