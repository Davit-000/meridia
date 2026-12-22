import type {FC} from 'react';

import {SparklesIcon} from 'lucide-react';
import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Badge} from '#/components/ui/badge';
import {Button} from '#/components/ui/button';

type AccountStatusProps = Readonly<{
  /** For a header with little room. */
  compact?: boolean;
  /** Runs before the connect window opens. */
  onConnect?: () => void;
}>;

/** Whose AI answers on this page, or the way to connect one. */
export const AccountStatus: FC<AccountStatusProps> = ({
  compact = false,
  onConnect,
}) => {
  const {client, state, openPicker} = useAiConnect();

  const connect = () => {
    onConnect?.();
    openPicker();
  };

  if (state.status !== 'connected') {
    return compact ? (
      <Button
        variant="outline"
        size="icon"
        aria-label="Connect your AI"
        onClick={connect}
      >
        <SparklesIcon />
      </Button>
    ) : (
      <Button variant="outline" onClick={connect}>
        <SparklesIcon data-icon="inline-start" />
        Connect your AI
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-3">
      {compact ? null : (
        <Badge variant="secondary">
          <SparklesIcon />
          Your AI: {state.providerName}
        </Badge>
      )}
      <Button
        variant="link"
        className="h-auto p-0"
        onClick={() => void client.disconnect()}
      >
        {state.account ? 'Sign out' : 'Disconnect'}
      </Button>
    </div>
  );
};
