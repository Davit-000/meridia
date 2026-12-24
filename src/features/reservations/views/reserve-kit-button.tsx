import type {FC} from 'react';
import type {KitItem} from '#/features/reservations/utils/kit';

import {Suspense} from 'react';
import {CheckIcon, KeyRoundIcon} from 'lucide-react';

import {ErrorAlert} from '#/components/common/error-alert';
import {LoadingButton} from '#/components/common/loading-button';
import {SkeletonOf} from '#/components/common/skeleton-of';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {Button} from '#/components/ui/button';
import {useReserveKitMutation} from '#/features/reservations/mutations/use-reserve-kit-mutation';
import {useHeldKitQuery} from '#/features/reservations/queries/use-held-kit-query';
import {
  SECOND_PERSON_ABOVE_USD,
  needsSecondPerson,
} from '#/features/reservations/utils/kit';
import {problemOf} from '#/features/shop-tools/utils/call-shop';
import {formatPrice} from '#/utils/format';

type ReserveKitProps = Readonly<{
  items: ReadonlyArray<KitItem>;
  label: string;
}>;

const Conditions: FC<Pick<ReserveKitProps, 'items'>> = ({items}) => (
  <Text variant="small">
    {needsSecondPerson(items)
      ? `Above ${formatPrice(SECOND_PERSON_ABOVE_USD)} it takes two: your passkey, then someone else on their phone.`
      : 'Your passkey confirms it.'}{' '}
    Held for 48 hours, paid when you collect.
  </Text>
);

/** Before it is known whether the kit can be reserved, or already is. */
export const ReserveKitWaiting: FC<ReserveKitProps> = ({items, label}) => (
  <div className="flex flex-col items-start gap-3">
    <SkeletonOf className="rounded-lg">
      <Button>
        <KeyRoundIcon data-icon="inline-start" />
        {label}
      </Button>
    </SkeletonOf>
    <SkeletonOf>
      <Conditions items={items} />
    </SkeletonOf>
  </div>
);

type ReserveKitButtonProps = ReserveKitProps &
  Readonly<{
    /** Takes the offer away, but not the reason the last try was refused. */
    outOfStock?: boolean;
  }>;

const Reserve: FC<ReserveKitButtonProps> = ({
  items,
  label,
  outOfStock = false,
}) => {
  const {mutate, error, isPending} = useReserveKitMutation();
  // Without an answer it is offered, and the server checks it anyway.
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
            <Conditions items={items} />
          </>
        )}
        {error ? <ErrorAlert>{problemOf(error)}</ErrorAlert> : null}
      </div>
    </div>
  );
};

/**
 * Reserves a kit, and says as what for as long as the kit is held. A second one
 * takes a press on a button that says so.
 */
export const ReserveKitButton: FC<ReserveKitButtonProps> = (props) => (
  <Suspense
    fallback={props.outOfStock ? null : <ReserveKitWaiting {...props} />}
  >
    <Reserve {...props} />
  </Suspense>
);
