import type {FC} from 'react';
import type {ErrorComponentProps} from '@tanstack/react-router';

import {CircleAlertIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';

/**
 * Shows our own words; the raw error text never reaches visitors. The button
 * loads the whole page: a file that is missing after a deploy has another name
 * in the new one, and the router would not ask for it again.
 */
export const ErrorComponent: FC<ErrorComponentProps> = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <CircleAlertIcon />
      </EmptyMedia>
      <EmptyTitle>This page could not load</EmptyTitle>
      <EmptyDescription>
        The shop hit a problem on its side. Your reservations are safe.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={() => window.location.reload()}>Load it again</Button>
    </EmptyContent>
  </Empty>
);
