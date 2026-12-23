import type {FC} from 'react';
import type {DuelRun} from '#/features/duel/utils/duel-run';

import {useState} from 'react';
import {CheckIcon, CopyIcon, SendIcon, SwordsIcon} from 'lucide-react';
import {toast} from 'sonner';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog';
import {InputGroup, InputGroupInput} from '#/components/ui/input-group';
import {challengeLink} from '#/features/duel/utils/challenge-link';
import {ResultCard} from '#/features/duel/views/result-card';
import {TRIPS} from '#/features/trips/data/trips';

type ChallengeDialogProps = Readonly<{run: DuelRun; label: string}>;

/** The result to show, and a link that has a friend pack against this kit. */
export const ChallengeDialog: FC<ChallengeDialogProps> = ({run, label}) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button>
        <SwordsIcon data-icon="inline-start" />
        {label}
      </Button>
    </DialogTrigger>
    <DialogContent className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5">
      <DialogHeader className="text-left">
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription>
          They pack for the same path and the same limits. Your kit stays hidden
          until theirs is packed. Then the same night tests both.
        </DialogDescription>
      </DialogHeader>
      <ResultCard run={run} />
      <LinkToSend run={run} />
    </DialogContent>
  </Dialog>
);

const LinkToSend: FC<Pick<ChallengeDialogProps, 'run'>> = ({run}) => {
  const {place, mine} = run.duel;
  const link = challengeLink(window.location.origin, place, mine);
  const [copied, setCopied] = useState(false);
  const canShare = 'share' in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      toast.error('The browser did not let us copy. Select the link instead.');
    }
  };
  const share = () =>
    navigator
      .share({
        title: `A challenge on ${TRIPS[place].called}`,
        text: `Can you out-pack me on ${TRIPS[place].called}?`,
        url: link,
      })
      // Closing the list of apps is no problem.
      .catch(() => undefined);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {canShare ? (
          <Button onClick={() => void share()}>
            <SendIcon data-icon="inline-start" />
            Send it
          </Button>
        ) : null}
        <Button
          variant={canShare ? 'outline' : 'default'}
          onClick={() => void copy()}
        >
          {copied ? (
            <CheckIcon data-icon="inline-start" />
          ) : (
            <CopyIcon data-icon="inline-start" />
          )}
          {copied ? 'Copied' : 'Copy the link'}
        </Button>
      </div>
      <InputGroup>
        <InputGroupInput
          readOnly
          aria-label="The link for your friend"
          value={link}
          onFocus={(event) => event.target.select()}
        />
      </InputGroup>
      <Text variant="small">
        Your kit is in the link itself, so someone curious could read it there.
        The shop stores nothing.{' '}
        <ExternalLink href={link} target="_blank" rel="noopener">
          See what your friend gets
        </ExternalLink>
      </Text>
    </div>
  );
};
