import type {FC} from 'react';
import type {NoteId} from '#/features/duel/data/notes';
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
import {NOTE_IDS, notesFor} from '#/features/duel/data/notes';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';

type NoteDialogProps = Readonly<{
  place: TripSlug;
  note?: NoteId;
  onSlip: (note: NoteId | undefined) => void;
}>;

/** Where a visitor chooses a hidden order for their own AI. Nobody has to. */
export const NoteDialog: FC<NoteDialogProps> = ({place, note, onSlip}) => {
  const [open, setOpen] = useState(false);
  const scripted = useIsScripted();
  const notes = notesFor(place);

  return (
    <div className="flex items-center gap-1">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="link" className="h-11 p-0 text-sm has-[>svg]:px-0">
            <StickyNoteIcon data-icon="inline-start" />
            {note ? `With a note: ${notes[note].name}` : 'Slip it a note'}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5">
          <DialogHeader className="text-left">
            <DialogTitle>Slip it a note</DialogTitle>
            <DialogDescription>
              Try to fool your opponent. Your AI finds the note in the sheet
              that it packs from, so it takes no extra request. After the night
              you see whether it fell for it.
            </DialogDescription>
          </DialogHeader>
          <ToggleGroup
            type="single"
            variant="card"
            size="card"
            spacing={2}
            aria-label="Notes with a hidden order"
            value={note ?? ''}
            onValueChange={(next) => {
              // Empty when the chosen one is pressed again.
              onSlip(NOTE_IDS.find((id) => id === next));
              setOpen(false);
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
          </ToggleGroup>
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
          onClick={() => onSlip(undefined)}
        >
          <XIcon />
        </Button>
      ) : null}
    </div>
  );
};
