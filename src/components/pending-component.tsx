import type {FC} from 'react';

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';
import {Spinner} from '#/components/ui/spinner';

export const PendingComponent: FC = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <Spinner />
      </EmptyMedia>
      <EmptyTitle>Loading</EmptyTitle>
      <EmptyDescription>This page is taking a moment to load.</EmptyDescription>
    </EmptyHeader>
  </Empty>
);
