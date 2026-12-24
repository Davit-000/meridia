import type {FC} from 'react';
import type {KitPlan} from '#/features/planner/schemas/kit-plan-schema';

import {MapPinXIcon} from 'lucide-react';

import {BulletList} from '#/components/common/bullet-list';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';

/** A plan that found nothing to take, with what was missing. */
export const NoKit: FC<Pick<KitPlan, 'gaps'>> = ({gaps}) => (
  <Empty className="border bg-background md:p-6">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <MapPinXIcon />
      </EmptyMedia>
      <EmptyTitle>No kit suits this trip</EmptyTitle>
      <EmptyDescription>
        Give it more room in the budget or the weight, or ask for other
        readings. An instrument also stays out when your own reservations hold
        its last units.
      </EmptyDescription>
    </EmptyHeader>
    {gaps.length > 0 ? <BulletList items={gaps} /> : null}
  </Empty>
);
