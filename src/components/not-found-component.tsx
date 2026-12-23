import type {FC} from 'react';

import {MapPinOffIcon} from 'lucide-react';

import {Heading} from '#/components/common/heading';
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
      <EmptyTitle>
        <Heading level={1} size="inherit">
          This page is not on the chart
        </Heading>
      </EmptyTitle>
      <EmptyDescription>The address may be old.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <ButtonLink to="/catalog">Go to the shop</ButtonLink>
    </EmptyContent>
  </Empty>
);
