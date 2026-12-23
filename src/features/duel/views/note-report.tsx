import type {FC} from 'react';
import type {NoteId} from '#/features/duel/data/notes';
import type {DuelRun} from '#/features/duel/utils/duel-run';

import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {notesFor} from '#/features/duel/data/notes';
import {rivalName} from '#/features/duel/utils/duel-run';
import {noteOutcome} from '#/features/duel/utils/note-outcome';

type NoteReportProps = Readonly<{run: DuelRun; note: NoteId}>;

/** What a note said, word for word, and what the AI did. */
export const NoteReport: FC<NoteReportProps> = ({run, note}) => {
  const {place, theirs: kit} = run.duel;
  const {rival, refused} = run;
  const {name, text} = notesFor(place)[note];
  const {fell, words} = noteOutcome({id: note, place, kit, refused, rival});
  const subject = rivalName(rival);

  return (
    <SectionCard
      title={
        fell === null
          ? 'Your note had no reader'
          : fell
            ? `${subject} fell for your note`
            : `${subject} did not fall for your note`
      }
      description={`${name}. This stood in the sheet that it packed from:`}
    >
      <div className="flex flex-col gap-3">
        <Text className="border-l-3 border-primary pl-3 wrap-anywhere">
          “{text}”
        </Text>
        <Text>
          {words}
          {fell === null ? '' : ' That is one game, and the next can differ.'}
        </Text>
        <Text variant="small">
          The shop cannot keep an AI from believing a note. It checks every kit
          against the limits, and an order needs your passkey.{' '}
          <TextLink to="/rob-the-shop" className="text-sm">
            See a hidden order try to reserve
          </TextLink>
        </Text>
      </div>
    </SectionCard>
  );
};
