import type {FC} from 'react';
import type {SharedRequest} from '#/features/second-approval/queries/use-shared-request-query';
import type {KitItem} from '#/features/reservations/utils/kit';

import {useEffect, useState} from 'react';

import {Badge} from '#/components/ui/badge';
import {Button} from '#/components/ui/button';
import {kitTotals} from '#/features/reservations/utils/kit';
import {REQUEST_LIFE_MS} from '#/features/second-approval/utils/watch-interval';
import {SecondApprovalView} from '#/features/second-approval/views/second-approval-view';
import {SharedRequestView} from '#/features/second-approval/views/shared-request-view';

/** As long as it takes to scan a code. */
const SCAN_MS = 1200;

type Step = 'waiting' | 'opened' | 'approved' | 'refused';

const WORDS: Record<Step, {title: string; text: string}> = {
  waiting: {
    title: 'A rehearsal, with both sides',
    text: 'On the right is the page that the second person gets on their phone. Nothing here reaches the shop.',
  },
  opened: {
    title: 'Now you are the second person',
    text: 'Their light is on. Slide it into line on the phone, and watch this side. Nothing here reaches the shop.',
  },
  approved: {
    title: 'Both lights in line',
    text: 'In earnest the shop would now hold the kit and show its code here. This was a rehearsal, so nothing is reserved. It takes a second browser to approve for real.',
  },
  refused: {
    title: 'The second person refused',
    text: 'In earnest the link would be used up now. This was a rehearsal, so nothing changed.',
  },
};

type RehearsalProps = Readonly<{
  items: ReadonlyArray<KitItem>;
  onEnd: () => void;
}>;

/**
 * Both screens side by side for someone alone. The same views as the real ones,
 * but the answer stays in this component: the shop is never asked.
 */
export const Rehearsal: FC<RehearsalProps> = ({items, onEnd}) => {
  const [step, setStep] = useState<Step>('waiting');
  const [expiresAt] = useState(() =>
    new Date(Date.now() + REQUEST_LIFE_MS).toISOString(),
  );
  const {priceUsd} = kitTotals(items);
  const kit = {items: [...items], priceUsd};

  useEffect(() => {
    if (step !== 'waiting') return;
    const timer = setTimeout(() => setStep('opened'), SCAN_MS);
    return () => clearTimeout(timer);
  }, [step]);

  const over = step === 'approved' || step === 'refused';
  const onPhone: Record<Step, SharedRequest | undefined> = {
    waiting: undefined,
    opened: {state: 'waiting', ...kit, expiresAt},
    approved: {state: 'approved', byYou: true, ...kit},
    refused: {state: 'refused', byYou: true, ...kit},
  };

  return (
    <SecondApprovalView
      request={{
        ...kit,
        state: over ? step : 'waiting',
        opened: step !== 'waiting',
        problem: null,
        reservationId: null,
      }}
      words={WORDS[step]}
      side={
        <div className="flex flex-col items-center gap-3">
          <Badge variant="secondary">Rehearsal, nothing is reserved</Badge>
          <div
            role="group"
            aria-label="The second person’s phone"
            className="h-[min(40rem,calc(100dvh-8rem))] w-80 overflow-hidden rounded-[2.5rem] border-8 border-muted shadow-2xl"
          >
            <SharedRequestView
              level={3}
              request={onPhone[step]}
              onDecide={(decision) =>
                setStep(decision === 'approve' ? 'approved' : 'refused')
              }
            />
          </div>
        </div>
      }
      actions={
        <>
          <Button onClick={onEnd}>End the rehearsal</Button>
          {over ? (
            <Button variant="ghost" onClick={() => setStep('waiting')}>
              Once more
            </Button>
          ) : null}
        </>
      }
    />
  );
};
