import type {FC, ReactNode} from 'react';

import {CircleAlertIcon} from 'lucide-react';

import {Alert, AlertDescription} from '#/components/ui/alert';

type ErrorAlertProps = Readonly<{
  children: string;
  /** What to do about it, at the end of the text. */
  action?: ReactNode;
}>;

export const ErrorAlert: FC<ErrorAlertProps> = ({children, action}) => (
  <Alert variant="destructive">
    <CircleAlertIcon />
    <AlertDescription>
      <span>
        {children} {action}
      </span>
    </AlertDescription>
  </Alert>
);
