import { ConnectButton, useAiConnect } from '@tensorpass/aiconnect-react';

export function ConnectionBar() {
  const { state, client } = useAiConnect();

  if (state.status === 'checking') {
    return <p className="connection">Looking for your AI…</p>;
  }
  if (state.status === 'connected') {
    return (
      <p className="connection connected">
        Answered by your {state.providerName} account
        {state.model ? ` · ${state.model}` : ''}
        <button type="button" className="text-button" onClick={() => void client.disconnect()}>
          {state.account ? 'Sign out' : 'Disconnect'}
        </button>
      </p>
    );
  }
  if (state.status === 'connecting' || state.status === 'signingIn') {
    return <p className="connection">Waiting for approval…</p>;
  }
  if (state.status === 'error') {
    return (
      <p className="connection error" role="alert">
        The connection failed. <ConnectButton />
      </p>
    );
  }
  return (
    <div className="connection">
      <ConnectButton />
    </div>
  );
}
