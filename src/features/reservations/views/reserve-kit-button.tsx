import type {FC} from 'react';
import type {KitItem} from '#/features/reservations/utils/kit';

import {KeyRoundIcon} from 'lucide-react';
import {useRouter} from '@tanstack/react-router';
import {toast} from 'sonner';

import {ErrorAlert} from '#/components/common/error-alert';
import {LoadingButton} from '#/components/common/loading-button';
import {Text} from '#/components/common/text';
import {useReserveKitMutation} from '#/features/reservations/mutations/use-reserve-kit-mutation';
import {
  SECOND_PERSON_ABOVE_USD,
  needsSecondPerson,
} from '#/features/reservations/utils/kit';
import {problemOf} from '#/features/shop-tools/utils/call-shop';
import {formatPrice} from '#/utils/format';

type ReserveKitButtonProps = Readonly<{
  items: ReadonlyArray<KitItem>;
  label: string;
  /** Takes the offer away, but not the reason the last try was refused. */
  outOfStock?: boolean;
}>;

export const ReserveKitButton: FC<ReserveKitButtonProps> = ({
  items,
  label,
  outOfStock = false,
}) => {
  const router = useRouter();
  const {mutate, error, isPending} = useReserveKitMutation();

  const reserve = () =>
    mutate(items, {
      onSuccess: (reservation) => {
        // A second person decides, and `SecondApproval` shows how it goes.
        if (!reservation) return;
        toast.success(`Reserved as ${reservation.id}`, {
          description: 'Held for 48 hours.',
          action: {
            label: 'View',
            onClick: () => void router.navigate({to: '/reservations'}),
          },
        });
      },
    });

  if (outOfStock && !error) return null;

  return (
    <div className="flex flex-col items-start gap-3">
      {outOfStock ? null : (
        <>
          <LoadingButton
            loading={isPending}
            loadingLabel="Waiting for your passkey"
            onClick={reserve}
          >
            <KeyRoundIcon data-icon="inline-start" />
            {label}
          </LoadingButton>
          <Text variant="small">
            {needsSecondPerson(items)
              ? `Above ${formatPrice(SECOND_PERSON_ABOVE_USD)} it takes two: your passkey, then someone else on their phone.`
              : 'Your passkey confirms it.'}{' '}
            Held for 48 hours, paid when you collect.
          </Text>
        </>
      )}
      {error ? <ErrorAlert>{problemOf(error)}</ErrorAlert> : null}
    </div>
  );
};
