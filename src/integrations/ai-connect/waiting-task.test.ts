import {beforeEach, expect, it, vi} from 'vitest';

import {
  forgetWaiting,
  keepWaiting,
  letWaitingGo,
  takeAlong,
  takeWaiting,
} from '#/integrations/ai-connect/waiting-task';

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
    removeItem: (key: string) => kept.delete(key),
  });
  forgetWaiting();
});

const FIND = {name: 'find', detail: 'Wind on a ridge'};

it('gives a waiting task back once, and only to its owner', () => {
  keepWaiting(FIND);

  expect(takeWaiting('plan')).toBeUndefined();
  expect(takeWaiting('find')).toEqual(FIND);
  expect(takeWaiting('find')).toBeUndefined();
});

it('keeps nothing for later once the connect window was closed', () => {
  keepWaiting(FIND);
  letWaitingGo();

  expect(takeWaiting('find')).toBeUndefined();
});

it('takes it along all the same when the page loads again on purpose', () => {
  keepWaiting(FIND);
  letWaitingGo();
  takeAlong();

  expect(takeWaiting('find')).toEqual(FIND);
});

it('takes nothing along that started or was stopped', () => {
  keepWaiting(FIND);
  forgetWaiting();
  takeAlong();

  expect(takeWaiting('find')).toBeUndefined();
});

it.each(['{"name": 4}', 'no JSON'])('is not upset by %s', (text) => {
  sessionStorage.setItem('ai-connect:waiting-task', text);

  expect(takeWaiting('find')).toBeUndefined();
});
