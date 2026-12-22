import type {ConnectionState, ProviderSession} from '@tensorpass/aiconnect';

import {expect, it} from 'vitest';

import {connectionFor} from '#/integrations/ai-connect/connection-for';

const session: ProviderSession = {
  providerId: 'tensorpass',
  model: 'free',
  chat: () => Promise.reject(new Error('not asked')),
};

const free = (left: number | null): ConnectionState => ({
  status: 'noWallet',
  free: {session, left},
});

it.each([3, 4, null])('starts on free answers with %s left', (left) => {
  expect(connectionFor(free(left), 3)).toMatchObject({session});
});

it('does not start what the free answers could not finish', () => {
  expect(connectionFor(free(2), 3)).toBeNull();
  expect(connectionFor(free(2), 1)).toMatchObject({session});
});

it('has no connection once the free answers are over', () => {
  const over: ConnectionState = {
    status: 'noWallet',
    free: {left: 0, ended: 'free_used'},
  };

  expect(connectionFor(over, 1)).toBeNull();
  expect(connectionFor({status: 'noWallet'}, 1)).toBeNull();
});

it('never counts on an account of the visitor', () => {
  const connected: ConnectionState = {
    status: 'connected',
    providerName: 'Claude',
    session,
  };

  expect(connectionFor(connected, 3)).toBe(connected);
});
