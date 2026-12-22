import type {FC} from 'react';
import type {KitItem} from '#/features/reservations/utils/kit';

import {useMutation} from '@tanstack/react-query';

import {TextLink} from '#/components/router/text-link';
import {Button} from '#/components/ui/button';
import {callShop, problemOf} from '#/features/shop-tools/utils/call-shop';
import {confirmWithPasskey} from '#/features/reservations/utils/confirm-with-passkey';
import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';

const reserve = async (items: ReadonlyArray<KitItem>) => {
  const token = await confirmWithPasskey(items);
  const result = await callShop(TOOL.reserveKit, {items}, token);
  return ToolResults.reserveKit.parse(result).reservation;
};

type ReserveKitProps = Readonly<{
  items: ReadonlyArray<KitItem>;
  children: string;
}>;

export const ReserveKit: FC<ReserveKitProps> = ({items, children}) => {
  const {mutate, data, error, isPending} = useMutation({mutationFn: reserve});

  if (data) {
    return (
      <p role="status" className="text-success">
        Reserved as <strong>{data.id}</strong>.{' '}
        <TextLink to="/reservations">See your reservations</TextLink>
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <Button disabled={isPending} onClick={() => mutate(items)}>
        {isPending ? 'Waiting for your passkey' : children}
      </Button>
      <p className="text-sm text-muted-foreground">
        Your passkey confirms it. Held for 48 hours, paid when you collect.
      </p>
      {error ? (
        <p role="alert" className="text-destructive">
          {problemOf(error)}
        </p>
      ) : null}
    </div>
  );
};
