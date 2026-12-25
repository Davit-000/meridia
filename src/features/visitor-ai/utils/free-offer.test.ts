import type {ProviderSession} from '@tensorpass/aiconnect';

import {expect, it} from 'vitest';

import {freeHint, freeOffer} from '#/features/visitor-ai/utils/free-offer';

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

it('says what a plan can take when more are left than that', () => {
  const offer = freeOffer({session, left: null}, 2);

  expect(offer?.description).toContain('One plan can take 2. ');
  expect(freeOffer({session, left: 2}, 2)?.description).toContain(
    'One plan can take both. ',
  );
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

it('counts the free answers beside the button, as long as they are enough', () => {
  expect(freeHint({session, left: null}, 2)).toBe('3 free answers, no sign-up');
  expect(freeHint({session, left: 3}, 2)).toBe('3 free answers, no sign-up');
  // One game took one of them.
  expect(freeHint({session, left: 2}, 2)).toBe(
    '2 free answers left, no sign-up',
  );
  expect(freeHint({session, left: 1}, 1)).toBe(
    '1 free answer left, no sign-up',
  );
});

it('promises nothing beside the button that a visitor cannot have', () => {
  expect(freeHint(undefined, 2)).toBeNull();
  expect(freeHint({session, left: 1}, 2)).toBeNull();
  expect(freeHint({left: 0, ended: 'free_used'}, 2)).toBeNull();
  expect(freeHint({left: 0, ended: 'free_refused'}, 2)).toBeNull();
});
