import type {FC} from 'react';

import {CircleAlertIcon} from 'lucide-react';

import {Alert, AlertDescription} from '#/components/ui/alert';

type ErrorAlertProps = Readonly<{children: string}>;

export const ErrorAlert: FC<ErrorAlertProps> = ({children}) => (
  <Alert variant="destructive">
    <CircleAlertIcon />
    <AlertDescription>{children}</AlertDescription>
  </Alert>
);
