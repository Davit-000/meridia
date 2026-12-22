import type {FC} from 'react';

import {useState} from 'react';
import {useMutation} from '@tanstack/react-query';

import {Button} from '#/components/ui/button';
import {callShop, problemOf} from '#/features/shop-tools/utils/call-shop';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

type CancelReservationProps = Readonly<{id: string}>;

export const CancelReservation: FC<CancelReservationProps> = ({id}) => {
  const [asking, setAsking] = useState(false);
  const {mutate, error, isPending} = useMutation({
    mutationFn: () => callShop(TOOL.cancelReservation, {id}),
    onError: () => setAsking(false),
  });

  return (
    <div className="flex flex-col items-start gap-2">
      {asking ? (
        <div className="flex flex-wrap gap-3">
          <Button disabled={isPending} onClick={() => mutate()}>
            Yes, cancel {id}
          </Button>
          <Button
            variant="outline"
            disabled={isPending}
            onClick={() => setAsking(false)}
          >
            Keep it
          </Button>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setAsking(true)}>
          Cancel reservation
        </Button>
      )}
      {error ? (
        <p role="alert" className="text-destructive">
          {problemOf(error)}
        </p>
      ) : null}
    </div>
  );
};
