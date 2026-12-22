import {useEffect} from 'react';
import {finishSignIn} from '@tensorpass/aiconnect/callback';
import {createFileRoute} from '@tanstack/react-router';

/** Where OpenRouter and TensorPass send the visitor back after a sign-in. */
export const Route = createFileRoute('/aiconnect/callback')({
  head: () => ({meta: [{name: 'robots', content: 'noindex'}]}),
  component: CallbackPage,
});

function CallbackPage() {
  useEffect(() => {
    finishSignIn();
  }, []);

  return (
    <p role="status" className="p-8">
      Finishing the sign-in
    </p>
  );
}
