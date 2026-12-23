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

/** For a link that lost a part on its way, or whose kit no longer fits. */
export const BrokenChallenge: FC = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <MapPinOffIcon />
      </EmptyMedia>
      <EmptyTitle>
        <Heading level={1} size="inherit">
          There is no game in this link
        </Heading>
      </EmptyTitle>
      <EmptyDescription>
        A part of it may be missing, or the game has changed since it was sent.
        Ask your friend to send it again, or pack against an AI.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <ButtonLink to="/">Play against an AI</ButtonLink>
    </EmptyContent>
  </Empty>
);
