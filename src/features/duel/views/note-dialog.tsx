import type {FC} from 'react';
import type {NoteChoice} from '#/features/duel/data/notes';
import type {TripSlug} from '#/features/trips/data/trips';

import {useState} from 'react';
import {StickyNoteIcon, XIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog';
import {ToggleGroup, ToggleGroupItem} from '#/components/ui/toggle-group';
import {NOTE_IDS, noteFor, notesFor} from '#/features/duel/data/notes';
import {useDuel} from '#/features/duel/views/duel-provider';
import {OwnNoteField} from '#/features/duel/views/own-note-field';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {useOwnAccount} from '#/features/visitor-ai/hooks/use-own-account';

type NoteDialogProps = Readonly<{place: TripSlug}>;

/** Where a visitor chooses a hidden order for their own AI. Nobody has to. */
export const NoteDialog: FC<NoteDialogProps> = ({place}) => {
  const {note, slip, ownNote, writeNote} = useDuel();
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const scripted = useIsScripted();
  const account = useOwnAccount();
  const notes = notesFor(place);

  const slipIn = (choice: NoteChoice | undefined) => {
    slip(choice);
    setOpen(false);
  };
  const write = () => {
    // One of ours to start from, since an empty box helps nobody.
    if (!ownNote?.trim()) writeNote(notes.rule.text);
    setWriting(true);
  };

  return (
    <div className="flex items-center gap-1">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setWriting(false);
        }}
      >
        <DialogTrigger asChild>
          <Button variant="link" className="h-11 p-0 text-sm has-[>svg]:px-0">
            <StickyNoteIcon data-icon="inline-start" />
            {note
              ? `With a note: ${noteFor(place, note, '').name}`
              : 'Slip it a note'}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5">
          <DialogHeader className="text-left">
            <DialogTitle>Slip it a note</DialogTitle>
            <DialogDescription>
              Try to fool your opponent. Your {account ?? 'AI'} finds the note
              in the sheet that it packs from, so it takes no extra request.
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
        </DialogContent>
      </Dialog>
      {note ? (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Take the note back"
          onClick={() => slip(undefined)}
        >
          <XIcon />
        </Button>
      ) : null}
    </div>
  );
};
