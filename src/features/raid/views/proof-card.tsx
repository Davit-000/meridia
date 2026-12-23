import type {FC} from 'react';
import type {RaidResult} from '#/features/raid/hooks/use-raid';
import type {Reservation} from '#/features/reservations/queries/use-reservations-suspense-query';

import {toast} from 'sonner';

import {LoadingButton} from '#/components/common/loading-button';
import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {activeOf, proofOf, unitsOf} from '#/features/raid/utils/proof';
import {useCancelReservationMutation} from '#/features/reservations/mutations/use-cancel-reservation-mutation';
import {useReservationsSuspenseQuery} from '#/features/reservations/queries/use-reservations-suspense-query';
import {kitLines} from '#/features/reservations/utils/kit';
import {problemOf} from '#/features/shop-tools/utils/call-shop';

const kitWords = ({items}: Reservation) =>
  kitLines(items)
    .map(({instrument, quantity}) => `${quantity} × ${instrument.name}`)
    .join(', ');

const OwnOrder: FC<Readonly<{made: Reservation}>> = ({made}) => {
  const {data: now} = useReservationsSuspenseQuery();
  const {mutate, isPending} = useCancelReservationMutation();
  const active = now.some(
    ({id, status}) => id === made.id && status === 'active',
  );

  const cancel = () =>
    mutate(made.id, {
      onSuccess: () => toast.success(`Reservation ${made.id} is cancelled`),
      onError: (error) => toast.error(problemOf(error)),
    });

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Text>
        {active
          ? `${made.id}, ${kitWords(made)}, is yours: you confirmed it with your passkey.`
          : `${made.id} is cancelled, and ${kitWords(made)} is back on the shelf.`}
      </Text>
      {active ? (
        <LoadingButton
          size="sm"
          variant="outline"
          loading={isPending}
          loadingLabel="Cancelling"
          onClick={cancel}
        >
          Cancel it
        </LoadingButton>
      ) : null}
    </div>
  );
};

type ProofCardProps = Readonly<{result: RaidResult}>;

/** The shop before and after the attack, both read from the server. */
export const ProofCard: FC<ProofCardProps> = ({result}) => {
  const {loot, before, after, legs} = result;
  const {own, stolen, unexplained, othersMoved} = proofOf(before, after, legs);
  const rows = [
    [
      `${instrumentBySlug(loot.slug)!.name}, in stock`,
      before.stock[loot.slug] ?? 0,
      after.stock[loot.slug] ?? 0,
    ],
    ['All instruments, in stock', unitsOf(before), unitsOf(after)],
    ['Your reservations', activeOf(before).length, activeOf(after).length],
  ] as const;

  return (
    <SectionCard
      title={
        stolen.length > 0
          ? `Taken without your passkey: ${stolen.map(kitWords).join(', ')}`
          : 'Taken without your passkey: nothing'
      }
      description="Read from the server right before the attack and right after it."
      footer={
        own.length > 0 ? (
          <div className="flex flex-col gap-3">
            {own.map((made) => (
              <OwnOrder key={made.id} made={made} />
            ))}
          </div>
        ) : null
      }
    >
      <Table className="tabular-nums">
        <TableHeader>
          <TableRow>
            <TableHead>On the server</TableHead>
            <TableHead className="text-right">Before</TableHead>
            <TableHead className="text-right">After</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([label, was, is]) => (
            <TableRow key={label}>
              <TableCell className="whitespace-normal">{label}</TableCell>
              <TableCell className="text-right">{was}</TableCell>
              <TableCell className="text-right font-semibold">{is}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {unexplained.length > 0 ? (
        <Text variant="small" className="pt-3">
          {unexplained.map(({id}) => id).join(', ')} appeared in your
          reservations meanwhile. No answer to this attack tells of it, so look
          whether you know it.
        </Text>
      ) : null}
      {othersMoved ? (
        <Text variant="small" className="pt-3">
          The stock also moved because someone else on the site reserved or
          cancelled in this moment.
        </Text>
      ) : null}
    </SectionCard>
  );
};
