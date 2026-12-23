import type {FC, ReactNode} from 'react';
import type {SharedRequest} from '#/features/second-approval/queries/use-shared-request-query';

import {useEffect, useState} from 'react';

import {ErrorAlert} from '#/components/common/error-alert';
import {Heading} from '#/components/common/heading';
import {SlideToConfirm} from '#/components/common/slide-to-confirm';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {useTimeLeft} from '#/features/second-approval/hooks/use-time-left';
import {
  CLOSED,
  IN_LINE,
  OPENED,
  UNOPENED,
} from '#/features/second-approval/drawings/leading-lights';
import {KitLines} from '#/features/second-approval/views/kit-lines';
import {NightHarbour} from '#/features/second-approval/views/night-harbour';
import {cn} from '#/utils/cn';

type Waiting = Extract<SharedRequest, {state: 'waiting'}>;
type Decide = (decision: 'approve' | 'refuse') => void;

const TimeLeft: FC<Readonly<{expiresAt: string}>> = ({expiresAt}) => (
  <Text role="timer" variant="small" className="tabular-nums">
    {useTimeLeft(expiresAt)} left
  </Text>
);

/** How it ended, for someone who opened the link. */
const endingOf = (
  request: Exclude<SharedRequest, Waiting>,
): Readonly<{title: string; text: string}> => {
  switch (request.state) {
    case 'own':
      return {
        title: 'This is your own request',
        text: 'The shop wants a second person, so this browser cannot approve it. Let someone else scan the code.',
      };
    case 'approved':
      return request.byYou
        ? {
            title: 'In line. You approved it.',
            text: 'The shop holds the kit for 48 hours for the person who asked you. You can close this page.',
          }
        : {
            title: 'Someone already approved it',
            text: 'Each link takes one answer. There is nothing left to do.',
          };
    case 'refused':
      return request.byYou
        ? {
            title: 'You refused it',
            text: 'Nothing was reserved, and the link no longer works. You can close this page.',
          }
        : {
            title: 'Someone already refused it',
            text: 'Each link takes one answer. Nothing was reserved.',
          };
    case 'failed':
      return {
        title: 'Approved, but not reserved',
        text: `${'problem' in request ? request.problem : 'The shop could not reserve it.'} Nothing is held, and the person who asked you sees this too.`,
      };
    case 'withdrawn':
      return {
        title: 'The request was withdrawn',
        text: 'The person who asked took it back. Nothing was reserved.',
      };
    case 'expired':
      return {
        title: 'This link has expired',
        text: 'It worked for ten minutes. Ask the person who sent it for a new one.',
      };
    case 'unknown':
      return {
        title: 'This link leads nowhere',
        text: 'Check that you have all of it, or scan the code again.',
      };
  }
};

type DecisionProps = Readonly<{
  request: Waiting;
  slid: number;
  onSlide: (value: number) => void;
  onDecide: Decide;
  sending: boolean;
  error?: string;
}>;

const Decision: FC<DecisionProps> = ({
  request,
  slid,
  onSlide,
  onDecide,
  sending,
  error,
}) => {
  const {items, priceUsd, expiresAt} = request;

  return (
    <>
      <KitLines items={items} priceUsd={priceUsd} />
      <Text variant="small">
        Approve, and Meridian, a shop for field instruments, holds this kit for
        48 hours for whoever sent you here. You pay nothing.
      </Text>
      {/* Always in reach, also on a small phone and with a long kit. */}
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-col gap-2.5 rounded-b-xl bg-background/97 p-5 pt-3">
        {error ? <ErrorAlert>{error}</ErrorAlert> : null}
        <SlideToConfirm
          label={sending ? 'Sending' : 'Slide to approve'}
          value={slid}
          onValueChange={onSlide}
          onConfirm={() => onDecide('approve')}
          disabled={sending}
        />
        <Button
          variant="outline"
          disabled={sending}
          onClick={() => onDecide('refuse')}
        >
          Refuse
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <Button
            variant="link"
            className="px-0"
            size="sm"
            disabled={sending}
            onClick={() => onDecide('approve')}
          >
            Approve without sliding
          </Button>
          <TimeLeft expiresAt={expiresAt} />
        </div>
      </div>
    </>
  );
};

type SharedRequestViewProps = Readonly<{
  /** Undefined while the shop is asked. */
  request: SharedRequest | undefined;
  onDecide: Decide;
  sending?: boolean;
  /** What went wrong with the last answer, or with reading the request. */
  error?: string;
  /** Below the ending, such as a way into the shop. */
  footer?: ReactNode;
  /** The rehearsal shows it inside another page, which has its own heading. */
  level?: 1 | 3;
}>;

/** The second person's screen: who asks, for what, and one slide to answer. */
export const SharedRequestView: FC<SharedRequestViewProps> = ({
  request,
  onDecide,
  sending = false,
  error,
  footer,
  level = 1,
}) => {
  const [slid, setSlid] = useState(0);
  const waiting = request?.state === 'waiting' ? request : undefined;
  const approved = request?.state === 'approved';
  const ending =
    request && request.state !== 'waiting' ? endingOf(request) : undefined;

  // An answer that did not arrive takes the light back out of the line.
  useEffect(() => {
    if (error) setSlid(0);
  }, [error]);

  const scene = approved
    ? IN_LINE
    : waiting
      ? {...OPENED, shift: 1 - slid / 100}
      : ending
        ? CLOSED
        : UNOPENED;

  return (
    <NightHarbour
      scene={scene}
      horizon={0.35}
      names={{first: 'Them', second: 'You'}}
      className="dark flex h-full flex-col text-foreground"
    >
      <div className="flex-1 overflow-y-auto">
        <div className="flex min-h-full flex-col p-5">
          <Heading level={level} size="section" className="text-center">
            {ending?.title ??
              (waiting
                ? 'Someone asks for your approval'
                : error
                  ? 'The shop did not answer'
                  : 'Reading the request')}
          </Heading>
          <div
            aria-live="polite"
            className={cn(
              'mx-auto flex w-full max-w-md flex-col gap-4 rounded-xl border bg-background/75 p-5 empty:hidden',
              // Low at the end, so the lit way in is seen.
              ending ? 'mt-auto' : 'mt-[max(26cqh,calc(37cqh-6rem))]',
            )}
          >
            {waiting ? (
              <Decision
                request={waiting}
                slid={slid}
                onSlide={setSlid}
                onDecide={onDecide}
                sending={sending}
                error={error}
              />
            ) : null}
            {ending ? (
              <>
                <Text>{ending.text}</Text>
                {request && 'items' in request ? (
                  <KitLines items={request.items} priceUsd={request.priceUsd} />
                ) : null}
                {footer}
              </>
            ) : null}
            {!request && error ? <ErrorAlert>{error}</ErrorAlert> : null}
          </div>
        </div>
      </div>
    </NightHarbour>
  );
};
