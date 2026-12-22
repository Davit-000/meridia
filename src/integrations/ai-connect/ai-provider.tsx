import type {FC, ReactNode} from 'react';

import {useState} from 'react';
import {
  AiConnectProvider,
  builtInModuleMessages,
} from '@tensorpass/aiconnect-react';

import {createClient} from '#/integrations/ai-connect/create-client';

const moduleMessages = {
  ...builtInModuleMessages.en,
  approvalTitle: 'Your approval is needed:',
  verifyTitle: 'Confirm with your passkey:',
};

type AiProviderProps = Readonly<{children: ReactNode}>;

export const AiProvider: FC<AiProviderProps> = ({children}) => {
  const [client] = useState(createClient);

  return (
    <AiConnectProvider
      client={client}
      locale="en"
      moduleMessages={moduleMessages}
    >
      {children}
    </AiConnectProvider>
  );
};
