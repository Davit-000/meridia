import type {FC} from 'react';

import {SkeletonOf} from '#/components/common/skeleton-of';
import {Heading} from '#/components/common/heading';
import {Text} from '#/components/common/text';
import {Skeleton} from '#/components/ui/skeleton';

/**
 * Shown when the code of a page is still on its way after a second. No page
 * waits for its data: see `startReading`. Each has a title, some words and then
 * what it is for, down to the lower edge of the window.
 */
export const PendingComponent: FC = () => (
  <div
    role="status"
    aria-label="Loading the page"
    className="flex min-h-svh flex-col gap-10"
  >
    <div className="flex flex-col gap-3.5">
      <SkeletonOf>
        <Heading level={1} size="page">
          A page’s title
        </Heading>
      </SkeletonOf>
      <SkeletonOf>
        <Text variant="lead">
          One or two sentences that say what this page is for, and what a
          visitor can do on it.
        </Text>
      </SkeletonOf>
    </div>
    <Skeleton className="grow" />
  </div>
);
