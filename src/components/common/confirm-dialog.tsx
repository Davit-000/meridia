import type {FC} from 'react';

import {useRef} from 'react';
import {createAtom, useSelector} from '@tanstack/react-store';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog';
import {focusHeirOf} from '#/utils/focus-heir';

type Question = Readonly<{
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
}>;

type Asked = Readonly<{
  question?: Question;
  open: boolean;
  answer?: (confirmed: boolean) => void;
}>;

const askedAtom = createAtom<Asked>({open: false});

const settle = (confirmed: boolean) => {
  const {answer} = askedAtom.get();
  // The question stays while the dialog fades out.
  askedAtom.set(({question}) => ({question, open: false}));
  answer?.(confirmed);
};

/** Asks before something that cannot be undone. Closing the dialog is a no. */
export const confirm = (question: Question) => {
  settle(false);
  return new Promise<boolean>((answer) => {
    askedAtom.set({question, open: true, answer});
  });
};

export const ConfirmDialog: FC = () => {
  const {question, open} = useSelector(askedAtom);
  /** Asks for the focus back, and what takes it if this is gone by then. */
  const asker = useRef<{element: Element | null; heir: HTMLElement | null}>(
    null,
  );

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && settle(false)}>
      <AlertDialogContent
        onOpenAutoFocus={() => {
          const {activeElement: element} = document;
          asker.current = {element, heir: focusHeirOf(element)};
        }}
        onCloseAutoFocus={(event) => {
          // What was confirmed can have taken away the button that asked.
          if (asker.current?.element?.isConnected) return;
          event.preventDefault();
          asker.current?.heir?.focus({preventScroll: true});
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{question?.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {question?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => settle(false)}>
            {question?.cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => settle(true)}>
            {question?.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
