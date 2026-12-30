import type {ConnectionState} from '@tensorpass/aiconnect';

import {describe, expect, it} from 'vitest';

import {NO_SIGN_IN, followSignIn} from '#/integrations/ai-connect/sign-in-end';

const session = {} as Extract<
  ConnectionState,
  {status: 'connected'}
>['session'];

const web = (
  account: 'openrouter' | 'tensorpass',
  signInId: string,
): ConnectionState => ({
  status: 'connected',
  providerName: account,
  session,
  account,
  signInId,
});
const wallet: ConnectionState = {
  status: 'connected',
  providerName: 'AI Wallet',
  session,
};
const free: ConnectionState = {status: 'noWallet'};
const signingIn: ConnectionState = {status: 'signingIn', account: 'tensorpass'};

/** The ends a page sees, one for each state after the first. */
const endsOf = (states: ReadonlyArray<ConnectionState>) => {
  let follow = NO_SIGN_IN;
  return states.map((state) => {
    const next = followSignIn(follow, state);
    follow = next.follow;
    return next.end;
  });
};

describe('the end of a sign-in to a web account', () => {
  it('sees none while the same sign-in answers', () => {
    expect(endsOf([web('openrouter', 'a'), web('openrouter', 'a')])).toEqual([
      'none',
      'none',
    ]);
  });

  it('sees none for a sign-in the visitor makes from no account', () => {
    expect(endsOf([free, signingIn, web('tensorpass', 'a')])).toEqual([
      'none',
      'none',
      'none',
    ]);
  });

  it.each([
    ['the free answers', free],
    ['the wallet alone', wallet],
    ['a wallet that waits to connect', {status: 'disconnected'} as const],
  ])('ends with a sign-out that leaves %s', (_, after) => {
    expect(endsOf([web('openrouter', 'a'), after])).toEqual([
      'none',
      'signedOut',
    ]);
  });

  it('keeps a sign-in that the wallet answers beside', () => {
    const beside: ConnectionState = {...wallet, otherSource: 'openrouter'};
    expect(
      endsOf([web('openrouter', 'a'), beside, web('openrouter', 'a')]),
    ).toEqual(['none', 'none', 'none']);
  });

  it('calls a new sign-in started on this page a switch', () => {
    expect(
      endsOf([web('openrouter', 'a'), signingIn, web('tensorpass', 'b')]),
    ).toEqual(['none', 'none', 'switched']);
  });

  it('keeps the sign-in that a cancelled second one leaves', () => {
    expect(
      endsOf([web('openrouter', 'a'), signingIn, web('openrouter', 'a')]),
    ).toEqual(['none', 'none', 'none']);
  });

  it('calls it a switch when the old account shows until the new one connects', () => {
    // The window of the sign-in looked closed while the visitor was still in it.
    expect(
      endsOf([
        web('openrouter', 'a'),
        signingIn,
        web('openrouter', 'a'),
        web('tensorpass', 'b'),
      ]),
    ).toEqual(['none', 'none', 'none', 'switched']);
  });

  it('calls a sign-in this page did not see start a sign-out', () => {
    // Another tab signed out and the next visitor signed in there.
    expect(endsOf([web('openrouter', 'a'), web('openrouter', 'b')])).toEqual([
      'none',
      'signedOut',
    ]);
  });

  it('follows the next sign-in after a sign-out', () => {
    expect(
      endsOf([
        web('openrouter', 'a'),
        free,
        signingIn,
        web('tensorpass', 'b'),
        free,
      ]),
    ).toEqual(['none', 'signedOut', 'none', 'none', 'signedOut']);
  });
});
