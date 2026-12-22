import {useEffect} from 'react';
import {finishSignIn} from '@tensorpass/aiconnect/callback';
import {createFileRoute} from '@tanstack/react-router';

import {PendingComponent} from '#/components/pending-component';

/** Where OpenRouter and TensorPass send the visitor back after a sign-in. */
export const Route = createFileRoute('/aiconnect/callback')({
  head: () => ({meta: [{name: 'robots', content: 'noindex'}]}),
  component: CallbackPage,
});

function CallbackPage() {
  useEffect(() => {
    finishSignIn();
  }, []);

  return <PendingComponent />;
}
