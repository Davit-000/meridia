import type {FC} from 'react';

import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Button} from '#/components/ui/button';
import {setScripted} from '#/features/scripted-demo/utils/scripted-mode';

/** For a visitor whose browser has no AI account to connect. */
export const ScriptedOffer: FC = () => {
  const {state} = useAiConnect();
  if (state.status === 'connected') return null;

  return (
    // Holds its line from the start, so the page does not jump.
    <p className="min-h-7 text-sm text-muted-foreground">
      {state.status === 'noWallet' ? (
        <>
          No AI account at hand?{' '}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-sm"
            onClick={() => setScripted(true)}
          >
            Try it with a scripted stand-in
          </Button>
        </>
      ) : null}
    </p>
  );
};
