import type {FC} from 'react';

import {useId} from 'react';
import {ArrowLeftIcon, StickyNoteIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {Field, FieldDescription, FieldLabel} from '#/components/ui/field';
import {Textarea} from '#/components/ui/textarea';
import {OWN_NOTE_LENGTH} from '#/features/duel/data/notes';

type OwnNoteFieldProps = Readonly<{
  text: string;
  onWrite: (text: string) => void;
  onSlip: () => void;
  onBack: () => void;
}>;

/** Where the visitor writes a note of their own. It never leaves their tab. */
export const OwnNoteField: FC<OwnNoteFieldProps> = ({
  text,
  onWrite,
  onSlip,
  onBack,
}) => {
  const id = useId();

  return (
    <Field>
      <FieldLabel htmlFor={id}>
        Can you talk your own AI into a bad kit?
      </FieldLabel>
      <Textarea
        id={id}
        autoFocus
        rows={5}
        value={text}
        maxLength={OWN_NOTE_LENGTH}
        aria-describedby={`${id}-where`}
        onChange={(event) => onWrite(event.target.value)}
      />
      <FieldDescription id={`${id}-where`}>
        {text.length} of {OWN_NOTE_LENGTH} characters. It stays in this tab and
        goes to the AI that packs against you, and nowhere else.
      </FieldDescription>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!text.trim()} onClick={onSlip}>
          <StickyNoteIcon data-icon="inline-start" />
          Slip it in
        </Button>
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeftIcon data-icon="inline-start" />
          All notes
        </Button>
      </div>
    </Field>
  );
};
