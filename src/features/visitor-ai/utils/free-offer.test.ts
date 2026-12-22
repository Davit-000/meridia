import type {ProviderSession} from '@tensorpass/aiconnect';

import {expect, it} from 'vitest';

import {freeOffer} from '#/features/visitor-ai/utils/free-offer';

const session: ProviderSession = {
  providerId: 'tensorpass',
  model: 'free',
  chat: () => Promise.reject(new Error('not asked')),
};

it('offers the first answers, and says where the words go', () => {
  const offer = freeOffer({session, left: null}, 3);

  expect(offer?.title).toContain('3 free answers');
  expect(offer?.description).toContain('One plan can take all 3');
  expect(offer?.description).toContain('may train on what you write');
});

it('names the answers that are left', () => {
  expect(freeOffer({session, left: 1}, 1)?.title).toContain(
    '1 free answer left',
  );
});

it('says so when they are too few for a plan', () => {
  expect(freeOffer({session, left: 2}, 3)).toMatchObject({
    title: 'You have 2 free answers left',
    description: expect.stringContaining('needs your own AI'),
  });
});

it('says when they are used up, and offers none that TensorPass refuses', () => {
  expect(freeOffer({left: 0, ended: 'free_used'}, 1)?.title).toContain(
    'used up',
  );
  expect(freeOffer({left: 0, ended: 'free_refused'}, 1)).toBeNull();
});
