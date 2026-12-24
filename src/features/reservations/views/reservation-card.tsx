import type {FC} from 'react';
import type {Reservation} from '#/features/reservations/queries/use-reservations-query';

import {confirm} from '#/components/common/confirm-dialog';
import {SectionCard} from '#/components/common/section-card';
import {SkeletonOf} from '#/components/common/skeleton-of';
import {Badge} from '#/components/ui/badge';
import {Button} from '#/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card';
import {useCancelReservationMutation} from '#/features/reservations/mutations/use-cancel-reservation-mutation';
import {KitTable} from '#/features/reservations/views/kit-table';
import {capitalize, formatMoment} from '#/utils/format';

type ReservationCardProps = Readonly<{reservation: Reservation}>;

export const ReservationCard: FC<ReservationCardProps> = ({reservation}) => {
  const {id, status, items, expiresAt} = reservation;
  const active = status === 'active';
  const {mutate} = useCancelReservationMutation();

  const cancel = async () => {
    const confirmed = await confirm({
      title: `Cancel reservation ${id}?`,
      description: 'Its units go back on the shelf.',
      confirmLabel: 'Cancel reservation',
      cancelLabel: 'Keep it',
    });
    if (confirmed) mutate(id);
  };

  return (
    <SectionCard
      title={id}
      description={active ? `Held until ${formatMoment(expiresAt)}` : undefined}
      action={
        <Badge variant={active ? 'default' : 'outline'}>
          {capitalize(status)}
        </Badge>
      }
      footer={
        active ? (
          <Button variant="outline" onClick={() => void cancel()}>
            Cancel
          </Button>
        ) : null
      }
    >
      <KitTable items={items} />
    </SectionCard>
  );
};

/** The card of a small reservation before any is known. */
export const ReservationWaiting: FC = () => (
  <Card>
    <CardHeader>
      <CardTitle>
        <SkeletonOf>
          <span className="text-lg leading-snug">MR-000000</span>
        </SkeletonOf>
      </CardTitle>
      <CardDescription>
        <SkeletonOf>Held until 10 October, 10:00</SkeletonOf>
      </CardDescription>
      <CardAction>
        <SkeletonOf className="rounded-full">
          <Badge>Active</Badge>
        </SkeletonOf>
      </CardAction>
    </CardHeader>
    <CardContent>
      <SkeletonOf className="w-full">
        <KitTable items={[{slug: 'night-compass', quantity: 1}]} />
      </SkeletonOf>
    </CardContent>
    <CardFooter>
      <SkeletonOf className="rounded-lg">
        <Button>Cancel</Button>
      </SkeletonOf>
    </CardFooter>
  </Card>
);
