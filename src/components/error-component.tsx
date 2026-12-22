import type {FC} from 'react';
import type {ErrorComponentProps} from '@tanstack/react-router';

import {CircleAlertIcon} from 'lucide-react';
import {useRouter} from '@tanstack/react-router';

import {Button} from '#/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';

/** Shows our own words; the raw error text never reaches visitors. */
export const ErrorComponent: FC<ErrorComponentProps> = () => {
  const router = useRouter();

  return (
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
        <Button onClick={() => void router.invalidate()}>Load it again</Button>
      </EmptyContent>
    </Empty>
  );
};
