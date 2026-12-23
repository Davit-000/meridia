import type {ConnectionState} from '@tensorpass/aiconnect';
import type {FC} from 'react';

import {useAiConnect} from '@tensorpass/aiconnect-react';

import {KeyValueList} from '#/components/common/key-value-list';
import {SectionCard} from '#/components/common/section-card';
import {Badge} from '#/components/ui/badge';
import {useIsScripted} from '#/features/scripted-demo/views/scripted-notice';
import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';

const STATES: Record<ConnectionState['status'], string> = {
  checking: 'Looking for a wallet',
  noWallet: 'No wallet in this browser',
  disconnected: 'A wallet is here, not connected to this site',
  connecting: 'Waiting for your approval in the wallet',
  signingIn: 'Waiting for a sign-in to finish',
  connected: 'Connected',
  error: 'The connection failed',
};

export const ConnectionCard: FC = () => {
  const {client, state} = useAiConnect();
  const scripted = useIsScripted();
  const free = useAnswerer() === 'free';
  const connected = state.status === 'connected' ? state : undefined;
  const wallet = scripted ? 'This page, as a stand-in' : client.walletHost;

  return (
    <SectionCard
      title="Connection"
      action={
        <Badge variant={connected ? 'default' : 'outline'}>
          {STATES[state.status]}
        </Badge>
      }
      footer={connected ? null : <AiOffer />}
    >
      <KeyValueList
        items={[
          {
            label: 'Answered by',
            value:
              connected?.providerName ??
              (free
                ? 'TensorPass’s free answers, until you connect your AI'
                : 'Nobody, until you connect your AI'),
          },
          {
            label: 'Model',
            value:
              connected?.model ??
              (free ? 'A free one, not named' : 'Chosen in the wallet'),
          },
          {
            label: 'Wallet runs in',
            value:
              state.status === 'checking'
                ? 'Checking'
                : (wallet ?? 'None found'),
          },
        ]}
      />
    </SectionCard>
  );
};
