import type {ConnectionState} from '@tensorpass/aiconnect';
import type {FC} from 'react';

import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Facts} from '#/components/common/key-value-list';
import {useIsScripted} from '#/features/scripted-demo/views/scripted-notice';
import {ScriptedOffer} from '#/features/scripted-demo/views/scripted-offer';

const STATES: Record<ConnectionState['status'], string> = {
  checking: 'Looking for a wallet',
  noWallet: 'No wallet in this browser',
  disconnected: 'A wallet is here, not connected to this site',
  connecting: 'Waiting for your approval in the wallet',
  signingIn: 'Waiting for a sign-in to finish',
  connected: 'Connected',
  error: 'The connection failed',
};

export const Connection: FC = () => {
  const {client, state} = useAiConnect();
  const scripted = useIsScripted();
  const connected = state.status === 'connected' ? state : undefined;
  const wallet = scripted ? 'this page, as a stand-in' : client.walletHost;

  return (
    <>
      <Facts
        facts={{
          State: STATES[state.status],
          'Answered by': connected?.providerName ?? 'Nobody yet',
          Model: connected?.model ?? 'Chosen in the wallet',
          'Wallet runs in':
            state.status === 'checking' ? 'Checking' : (wallet ?? 'None found'),
        }}
      />
      <ScriptedOffer />
    </>
  );
};
