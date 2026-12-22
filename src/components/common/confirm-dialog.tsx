import type {FC} from 'react';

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

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && settle(false)}>
      <AlertDialogContent>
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
