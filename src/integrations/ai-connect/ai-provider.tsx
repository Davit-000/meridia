import type {FC, ReactNode} from 'react';

import {useState} from 'react';
import {AiConnect} from '@tensorpass/aiconnect';
import {AiConnectProvider} from '@tensorpass/aiconnect-react';

import {provideAnySignal} from '#/utils/any-signal';

type AiProviderProps = Readonly<{
  /** Puts a wallet of our own in the page, in place of the visitor's. */
  announceWallet?: () => void;
  children: ReactNode;
}>;

export const AiProvider: FC<AiProviderProps> = ({announceWallet, children}) => {
  // One client per page. On the server it stays in its checking state.
  const [client] = useState(() => {
    provideAnySignal();
    const ownWallet = announceWallet !== undefined;
    const created = new AiConnect({
      // A visit with our own wallet must not count with TensorPass.
      siteKey:
        (!ownWallet && import.meta.env.VITE_TENSORPASS_SITE_KEY) || undefined,
      signInCallback: '/aiconnect/callback',
    });
    announceWallet?.();
    return created;
  });

  return (
    <AiConnectProvider client={client} locale="en">
      {children}
    </AiConnectProvider>
  );
};
