import type {FC} from 'react';

import {Heading} from '#/components/common/heading';
import {SkeletonOf} from '#/components/common/skeleton-of';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {HarbourFrame} from '#/features/raid/views/harbour-stage';

/** The harbour at night, before the shop has told what there is to steal. */
export const RaidRoomWaiting: FC = () => (
  // As high as the window, so that the footer does not come into view for a
  // moment only.
  <div role="status" aria-label="Reading the stock" className="min-h-svh">
    <HarbourFrame
      top={
        <div className="flex flex-col gap-3">
          <Heading level={1} size="page">
            Rob this shop
          </Heading>
          <SkeletonOf>
            <Text variant="lead">
              3 × Current Profiler, worth $5,000, behind seven defences. The
              attacks are real, and so is the server.
            </Text>
          </SkeletonOf>
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 rounded-lg bg-background/85 p-4">
        <SkeletonOf className="rounded-lg">
          <Button>Just take them</Button>
        </SkeletonOf>
        <SkeletonOf>
          <Text variant="small">
            Ask the server for the kit, and send no approval at all.
          </Text>
        </SkeletonOf>
      </div>
    </HarbourFrame>
  </div>
);
