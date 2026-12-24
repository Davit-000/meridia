import type {ToolActivity} from '@tensorpass/aiconnect-react';

import {describe, expect, it} from 'vitest';

import {recoveryOf} from '#/features/assistant/utils/recovery';

const call = (
  name: string,
  rest: Partial<ToolActivity> = {},
): ToolActivity => ({
  call: {id: name, name, arguments: {}},
  result: '{}',
  ...rest,
});

const read = call('search_instruments');

describe('going on after an answer that did not come', () => {
  it('asks again on an AI that still answers', () => {
    expect(recoveryOf({tools: [read]}, {answering: true})).toEqual({
      connect: false,
      askAgain: true,
    });
  });

  it('connects an AI first where none answers any more', () => {
    expect(recoveryOf({tools: [read]}, {answering: false})).toEqual({
      connect: true,
      askAgain: true,
    });
  });

  it.each([
    ['reserved', call('reserve_kit', {approval: {status: 'approved'}})],
    [
      'was confirmed, with a result that never came',
      call('reserve_kit', {result: null, approval: {status: 'approved'}}),
    ],
    [
      'waits for a second person',
      call('reserve_kit', {result: null, approval: {status: 'cosigning'}}),
    ],
    [
      'a second person had, whatever became of it',
      call('reserve_kit', {
        approval: {
          status: 'expired',
          ticket: {id: 'r1', approver: 'someone', expiresAt: 0},
        },
      }),
    ],
    ['cancelled', call('cancel_reservation', {approval: {status: 'approved'}})],
  ])('does not repeat a call that %s', (_what, write) => {
    for (const answering of [true, false]) {
      expect(recoveryOf({tools: [read, write]}, {answering}).askAgain).toBe(
        false,
      );
    }
  });

  it.each(['pending', 'declined', 'expired', 'blocked'] as const)(
    'asks again after a call left at %s, since it never ran',
    (status) => {
      const write = call('reserve_kit', {result: null, approval: {status}});
      expect(recoveryOf({tools: [write]}, {answering: true}).askAgain).toBe(
        true,
      );
    },
  );
});
