import type {FC} from 'react';

import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {setScripted} from '#/features/scripted-demo/utils/scripted-mode';

type ScriptedOfferProps = Readonly<{lead?: string}>;

/** For a visitor whose browser has no AI account to connect. */
export const ScriptedOffer: FC<ScriptedOfferProps> = ({
  lead = 'No AI account at hand?',
}) => {
  const {state} = useAiConnect();
  if (state.status === 'connected') return null;

  return (
    // Holds its line from the start, so the page does not jump.
    <Text variant="small" className="min-h-6">
      {state.status === 'noWallet' ? (
        <>
          {lead}{' '}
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
    </Text>
  );
};
