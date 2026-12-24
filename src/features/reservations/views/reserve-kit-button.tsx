import type {FC} from 'react';
import type {KitItem} from '#/features/reservations/utils/kit';

import {CheckIcon, KeyRoundIcon} from 'lucide-react';

import {ErrorAlert} from '#/components/common/error-alert';
import {LoadingButton} from '#/components/common/loading-button';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {useReserveKitMutation} from '#/features/reservations/mutations/use-reserve-kit-mutation';
import {useHeldKitQuery} from '#/features/reservations/queries/use-held-kit-query';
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

/**
 * Reserves a kit, and says as what for as long as the kit is held. A second one
 * takes a press on a button that says so.
 */
export const ReserveKitButton: FC<ReserveKitButtonProps> = ({
  items,
  label,
  outOfStock = false,
}) => {
  const {mutate, error, isPending} = useReserveKitMutation();
  const {data: held = []} = useHeldKitQuery(items);
  const isHeld = held.length > 0;

  if (outOfStock && !error && !isHeld) return null;

  return (
    <div className="flex flex-col items-start">
      {/* There before it says something, or a screen reader would miss it. */}
      <div role="status" className="not-empty:pb-3">
        {isHeld ? (
          <Text className="font-semibold">
            <CheckIcon
              aria-hidden="true"
              className="mr-1.5 inline size-4 text-primary"
            />
            Reserved as{' '}
            {held.map(({id}, index) => (
              <span key={id}>
                {index > 0 ? ', ' : null}
                <TextLink to="/reservations">{id}</TextLink>
              </span>
            ))}
          </Text>
        ) : null}
      </div>
      <div className="flex flex-col items-start gap-3">
        {outOfStock ? null : (
          <>
            {/* The same button, so that it keeps the focus. */}
            <LoadingButton
              variant={isHeld ? 'outline' : 'default'}
              loading={isPending}
              loadingLabel="Waiting for your passkey"
              onClick={() => mutate(items)}
            >
              <KeyRoundIcon data-icon="inline-start" />
              {isHeld ? 'Reserve another' : label}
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
    </div>
  );
};
