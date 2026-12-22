import type {FC} from 'react';
import type {Reservation} from '#/features/reservations/queries/use-reservations-suspense-query';

import {toast} from 'sonner';

import {confirm} from '#/components/common/confirm-dialog';
import {LoadingButton} from '#/components/common/loading-button';
import {SectionCard} from '#/components/common/section-card';
import {Badge} from '#/components/ui/badge';
import {useCancelReservationMutation} from '#/features/reservations/mutations/use-cancel-reservation-mutation';
import {KitTable} from '#/features/reservations/views/kit-table';
import {problemOf} from '#/features/shop-tools/utils/call-shop';
import {capitalize, formatMoment} from '#/utils/format';

type ReservationCardProps = Readonly<{reservation: Reservation}>;

export const ReservationCard: FC<ReservationCardProps> = ({reservation}) => {
  const {id, status, items, expiresAt} = reservation;
  const active = status === 'active';
  const {mutate, isPending} = useCancelReservationMutation();

  const cancel = async () => {
    const confirmed = await confirm({
      title: `Cancel reservation ${id}?`,
      description: 'Its units go back on the shelf for others to reserve.',
      confirmLabel: 'Cancel reservation',
      cancelLabel: 'Keep it',
    });
    if (!confirmed) return;
    mutate(id, {
      onSuccess: () => toast.success(`Reservation ${id} is cancelled`),
      onError: (error) => toast.error(problemOf(error)),
    });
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
          <LoadingButton
            variant="outline"
            loading={isPending}
            loadingLabel="Cancelling"
            onClick={() => void cancel()}
          >
            Cancel
          </LoadingButton>
        ) : null
      }
    >
      <KitTable items={items} />
    </SectionCard>
  );
};
