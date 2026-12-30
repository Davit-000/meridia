import type {ConnectionState} from '@tensorpass/aiconnect';

import {useEffect, useEffectEvent, useRef} from 'react';
import {useAiConnect} from '@tensorpass/aiconnect-react';

type SignIn = Readonly<{account: string; signInId: string | undefined}>;

/** What the page knows of the visitor's sign-in to a web account. */
export type SignInFollow = Readonly<{
  signIn?: SignIn;
  /**
   * The visitor started another sign-in on this page while one answered. It
   * holds until a new one connects, since the old account can show in between:
   * AI Connect leaves the sign-in when its window looks closed, and still takes
   * its answer. A sign-in that was cancelled looks the same from here.
   */
  switching: boolean;
}>;

/**
 * How a sign-in ended. `switched`: the visitor signed in to another account
 * from this page. `signedOut`: anything else, which may be the next visitor.
 */
export type SignInEnd = 'none' | 'signedOut' | 'switched';

export const NO_SIGN_IN: SignInFollow = {switching: false};

/**
 * Reads the next state of the connection. AI Connect's own chat does the same
 * since 0.1.28: it drops what a visitor left unsent when their sign-in ends,
 * and lets it go on only with a sign-in it saw start. A site with its own
 * question box has to do it too, since AI Connect does not export that rule.
 */
export const followSignIn = (
  follow: SignInFollow,
  state: ConnectionState,
): Readonly<{follow: SignInFollow; end: SignInEnd}> => {
  if (state.status === 'signingIn') {
    return {follow: {...follow, switching: !!follow.signIn}, end: 'none'};
  }
  if (state.status === 'connected' && state.account) {
    const now = {account: state.account, signInId: state.signInId};
    const same =
      follow.signIn?.account === now.account &&
      follow.signIn.signInId === now.signInId;
    if (same) return {follow, end: 'none'};
    if (!follow.signIn) {
      return {follow: {signIn: now, switching: false}, end: 'none'};
    }
    return {
      follow: {signIn: now, switching: false},
      end: follow.switching ? 'switched' : 'signedOut',
    };
  }
  // The wallet answers beside the web account, which is still signed in.
  if (state.status === 'connected' && state.otherSource) {
    return {follow, end: 'none'};
  }
  return {
    follow: NO_SIGN_IN,
    end: follow.signIn ? 'signedOut' : 'none',
  };
};

/** Calls `onEnd` each time the visitor's sign-in to a web account ends. */
export const useSignInEnd = (
  onEnd: (end: 'signedOut' | 'switched') => void,
) => {
  const {state} = useAiConnect();
  const follow = useRef(NO_SIGN_IN);
  const ended = useEffectEvent(onEnd);
  useEffect(() => {
    const next = followSignIn(follow.current, state);
    follow.current = next.follow;
    if (next.end !== 'none') ended(next.end);
  }, [state]);
};
