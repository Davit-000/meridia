import type {FC, ReactNode} from 'react';
import type {OwnRequest} from '#/features/second-approval/queries/use-own-request-query';

import {Text} from '#/components/common/text';
import {DialogDescription, DialogTitle} from '#/components/ui/dialog';
import {
  CLOSED,
  IN_LINE,
  OPENED,
  UNOPENED,
} from '#/features/second-approval/drawings/leading-lights';
import {SECOND_PERSON_ABOVE_USD} from '#/features/reservations/utils/kit';
import {KitLines} from '#/features/second-approval/views/kit-lines';
import {NightHarbour} from '#/features/second-approval/views/night-harbour';
import {formatPrice} from '#/utils/format';

type Shown = Pick<
  OwnRequest,
  'state' | 'opened' | 'items' | 'priceUsd' | 'problem' | 'reservationId'
>;

const wordsFor = ({
  state,
  opened,
  problem,
}: Shown): Readonly<{title: string; text: string}> => {
  switch (state) {
    case 'waiting':
      return opened
        ? {
            title: 'Someone has it open',
            text: 'Their light is on. It comes into line with yours when they approve.',
          }
        : {
            title: 'This kit needs a second person',
            text: `Your passkey lit the first light. Above ${formatPrice(SECOND_PERSON_ABOVE_USD)} the shop wants two in line, so let someone else scan this with their phone.`,
          };
    case 'approved':
      return {
        title: 'Both lights in line',
        text: 'The kit is held for 48 hours. You pay when you collect it with this code.',
      };
    case 'refused':
      return {
        title: 'The second person refused',
        text: 'Nothing was reserved, and the link no longer works.',
      };
    case 'withdrawn':
      return {
        title: 'The request is withdrawn',
        text: 'Nothing was reserved, and the link no longer works.',
      };
    case 'expired':
      return {
        title: 'Nobody decided in time',
        text: 'The link worked for ten minutes. Nothing was reserved.',
      };
    case 'failed':
      return {
        title: 'Approved, but not reserved',
        text: `${problem ?? 'The shop could not reserve it.'} Nothing is held.`,
      };
  }
};

const sceneFor = ({state, opened}: Shown) => {
  if (state === 'approved') return IN_LINE;
  if (state !== 'waiting') return CLOSED;
  return opened ? OPENED : UNOPENED;
};

type SecondApprovalViewProps = Readonly<{
  request: Shown;
  /** Takes the place of the words for this state. */
  words?: Readonly<{title: string; text: string}>;
  /** The code to scan, or the phone of the rehearsal. */
  side: ReactNode;
  actions: ReactNode;
}>;

/** The visitor's screen while a second person decides, inside a dialog. */
export const SecondApprovalView: FC<SecondApprovalViewProps> = ({
  request,
  words = wordsFor(request),
  side,
  actions,
}) => (
  <NightHarbour
    scene={sceneFor(request)}
    horizon={0.42}
    names={{first: 'You', second: 'Them'}}
    className="flex h-full flex-col"
  >
    <div className="flex-1 overflow-y-auto">
      <div className="flex min-h-full flex-col gap-6 p-5 pt-[46cqh] md:grid md:grid-cols-[minmax(0,24rem)_auto] md:grid-rows-[1fr_auto] md:items-end md:justify-between md:p-10">
        <div
          className="flex flex-col gap-2 max-md:rounded-xl max-md:bg-background/70 max-md:p-4"
          aria-live="polite"
        >
          <DialogTitle className="font-display text-3xl">
            {words.title}
          </DialogTitle>
          <DialogDescription className="text-base">
            {words.text}
          </DialogDescription>
          {request.reservationId ? (
            <Text variant="price" className="font-display text-5xl text-lamp">
              {request.reservationId}
            </Text>
          ) : null}
        </div>
        {/* On a phone before the kit, since it is what comes next. */}
        <div className="md:col-start-2 md:row-span-2 md:row-start-1">
          {side}
        </div>
        <div className="flex flex-col gap-5 max-md:rounded-xl max-md:bg-background/70 max-md:p-4">
          <KitLines items={request.items} priceUsd={request.priceUsd} />
          <div className="flex flex-wrap gap-3">{actions}</div>
        </div>
      </div>
    </div>
  </NightHarbour>
);
