import type {FC} from 'react';
import type {useNightShow} from '#/features/duel/hooks/use-night-show';
import type {DuelRun} from '#/features/duel/utils/duel-run';
import type {FitCheck} from '#/features/trips/utils/instrument-checks';

import {FailureList} from '#/features/duel/views/failure-list';
import {KitReport} from '#/features/duel/views/kit-report';
import {NightTable} from '#/features/duel/views/night-table';
import {NoteReport} from '#/features/duel/views/note-report';

type NightDetailsProps = Readonly<{
  run: DuelRun;
  night: NonNullable<ReturnType<typeof useNightShow>>;
  /** What the page calls the other side. */
  rival: string;
  checkFit: FitCheck;
}>;

/** Below the map: how cold the night was and, once it is over, both kits. */
export const NightDetails: FC<NightDetailsProps> = ({
  run,
  night,
  rival,
  checkFit,
}) => (
  <>
    {night.over ? (
      <div className="flex flex-col gap-7 wrap-anywhere @5xl/page:col-span-2">
        {run.note ? <NoteReport {...run} note={run.note} /> : null}
        <FailureList past={night.past} rival={rival} />
      </div>
    ) : null}
    <div className="flex flex-col gap-7">
      {night.over ? (
        <KitReport run={run} checkFit={checkFit} side="mine" title="Your kit" />
      ) : null}
      <NightTable place={run.duel.place} />
    </div>
    {night.over ? (
      // The other side can have any name, also one long word.
      <div className="wrap-anywhere">
        <KitReport
          run={run}
          checkFit={checkFit}
          side="theirs"
          title={`${rival}’s kit`}
        />
      </div>
    ) : null}
  </>
);
