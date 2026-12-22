import type {FC} from 'react';

import {MapPinOffIcon} from 'lucide-react';

import {ButtonLink} from '#/components/router/button-link';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';

export const NotFoundComponent: FC = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <MapPinOffIcon />
      </EmptyMedia>
      <EmptyTitle>This page is not on the chart</EmptyTitle>
      <EmptyDescription>The address may be old.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <ButtonLink to="/">Go to the catalog</ButtonLink>
    </EmptyContent>
  </Empty>
);
