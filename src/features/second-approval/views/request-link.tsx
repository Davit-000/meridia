import type {FC} from 'react';

import {CheckIcon, CopyIcon, ShareIcon} from 'lucide-react';
import {useState} from 'react';
import {toast} from 'sonner';

import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {useTimeLeft} from '#/features/second-approval/hooks/use-time-left';
import {linkOf} from '#/features/second-approval/utils/request-window';
import {QrCode} from '#/features/second-approval/views/qr-code';

type RequestLinkProps = Readonly<{secret: string; expiresAt: string}>;

/** The way for the second person: a code to scan, or the link to send. */
export const RequestLink: FC<RequestLinkProps> = ({secret, expiresAt}) => {
  const link = linkOf(secret);
  const left = useTimeLeft(expiresAt);
  const [copied, setCopied] = useState(false);
  const canShare = 'share' in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      toast.error('The browser did not let us copy. Scan the code instead.');
    }
  };
  const share = () =>
    navigator
      .share({title: 'Can you approve this kit?', url: link})
      // Closing the list of apps is no problem.
      .catch(() => undefined);

  return (
    <div className="flex flex-col items-start gap-3 md:w-64">
      <QrCode text={link} label="Code for the second person’s phone" />
      <div className="flex w-full flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? (
            <CheckIcon data-icon="inline-start" />
          ) : (
            <CopyIcon data-icon="inline-start" />
          )}
          {copied ? 'Copied' : 'Copy the link'}
        </Button>
        {canShare ? (
          <Button variant="secondary" size="sm" onClick={() => void share()}>
            <ShareIcon data-icon="inline-start" />
            Send it
          </Button>
        ) : null}
      </div>
      <Text variant="small">
        Works for {left}, for one answer. Whoever has it counts as the second
        person, so choose who gets it.
      </Text>
    </div>
  );
};
