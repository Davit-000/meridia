import {AiConnect} from '@tensorpass/aiconnect';

import {isScripted} from '#/integrations/ai-connect/scripted';

/** One client per page. On the server it stays in its checking state. */
export const createClient = () => {
  if (!isScripted()) {
    return new AiConnect({
      siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY || undefined,
      signInCallback: '/aiconnect/callback',
    });
  }
  // Without the site key: a scripted visit must not count with TensorPass.
  const client = new AiConnect();
  void import('#/integrations/scripted-wallet/wallet').then(
    ({announceScriptedWallet}) => announceScriptedWallet(),
  );
  return client;
};
