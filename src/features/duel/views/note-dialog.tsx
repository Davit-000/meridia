import type {FC} from 'react';
import type {TripSlug} from '#/features/trips/data/trips';

import {useEffect, useState} from 'react';
import {StickyNoteIcon, XIcon} from 'lucide-react';

import {later} from '#/components/common/later';
import {Button} from '#/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog';
import {noteFor} from '#/features/duel/data/notes';
import {Spinner} from '#/components/ui/spinner';
import {useDuel} from '#/features/duel/views/duel-provider';

const NoteChoices = later(
  async () => (await import('#/features/duel/views/note-choices')).NoteChoices,
  {
    name: 'The notes',
    place: (message) => (
      <>
        <DialogTitle>Slip it a note</DialogTitle>
        {message ?? <Spinner />}
      </>
    ),
  },
);

type NoteDialogProps = Readonly<{place: TripSlug}>;

/** Where a visitor chooses a hidden order for their own AI. Nobody has to. */
export const NoteDialog: FC<NoteDialogProps> = ({place}) => {
  const {note, slip} = useDuel();
  const [open, setOpen] = useState(false);
  useEffect(() => void NoteChoices.preload(), []);

  return (
    <div className="flex items-center gap-1">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="link" className="h-11 p-0 text-sm has-[>svg]:px-0">
            <StickyNoteIcon data-icon="inline-start" />
            {note
              ? `With a note: ${noteFor(place, note, '').name}`
              : 'Slip it a note'}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5">
          <NoteChoices place={place} onDone={() => setOpen(false)} />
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
