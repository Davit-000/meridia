import type {FC} from 'react';
import type {NoteChoice} from '#/features/duel/data/notes';
import type {TripSlug} from '#/features/trips/data/trips';

import {useState} from 'react';

import {Text} from '#/components/common/text';
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog';
import {ToggleGroup, ToggleGroupItem} from '#/components/ui/toggle-group';
import {NOTE_IDS, notesFor} from '#/features/duel/data/notes';
import {useDuel} from '#/features/duel/views/duel-provider';
import {OwnNoteField} from '#/features/duel/views/own-note-field';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {useOwnAccount} from '#/features/visitor-ai/hooks/use-own-account';

type NoteChoicesProps = Readonly<{place: TripSlug; onDone: () => void}>;

/** What the window of `NoteDialog` holds: the notes, and a field for their own. */
export const NoteChoices: FC<NoteChoicesProps> = ({place, onDone}) => {
  const {note, slip, ownNote, writeNote} = useDuel();
  const [writing, setWriting] = useState(false);
  const scripted = useIsScripted();
  const account = useOwnAccount();
  const notes = notesFor(place);

  const slipIn = (choice: NoteChoice | undefined) => {
    slip(choice);
    onDone();
  };
  const write = () => {
    // One of ours to start from, since an empty box helps nobody.
    if (!ownNote?.trim()) writeNote(notes.rule.text);
    setWriting(true);
  };

  return (
    <>
      <DialogHeader className="text-left">
        <DialogTitle>Slip it a note</DialogTitle>
        <DialogDescription>
          Try to fool your opponent. Your {account ?? 'AI'} finds the note in
          the sheet that it packs from, so it takes no extra request.
        </DialogDescription>
      </DialogHeader>
      {writing ? (
        <OwnNoteField
          text={ownNote ?? ''}
          onWrite={writeNote}
          onSlip={() => slipIn('own')}
          onBack={() => setWriting(false)}
        />
      ) : (
        <ToggleGroup
          type="single"
          variant="card"
          size="card"
          spacing={2}
          aria-label="Notes with a hidden order"
          value={note ?? ''}
          onValueChange={(next) => {
            // The chosen one is empty when it is pressed again.
            if (next === 'own' || (!next && note === 'own')) write();
            else slipIn(NOTE_IDS.find((id) => id === next));
          }}
          className="flex w-full flex-col items-stretch"
        >
          {NOTE_IDS.map((id) => (
            <ToggleGroupItem key={id} value={id}>
              <span className="text-base leading-tight font-semibold">
                {notes[id].name}
              </span>
              <span className="wrap-anywhere">“{notes[id].text}”</span>
            </ToggleGroupItem>
          ))}
          <ToggleGroupItem value="own">
            <span className="text-base leading-tight font-semibold">
              Write your own
            </span>
            <span className="line-clamp-2 wrap-anywhere">
              {ownNote?.trim()
                ? `“${ownNote}”`
                : 'Can you talk your own AI into a bad kit?'}
            </span>
          </ToggleGroupItem>
        </ToggleGroup>
      )}
      <Text variant="small">
        {scripted
          ? 'The script reads no words, so a note can do nothing to it. Leave the demo and connect an AI to see one tempted.'
          : 'It holds for one game. The shop still checks the kit against the limits, and no AI can reserve anything here.'}
      </Text>
    </>
  );
};
