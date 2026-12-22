import {expect, it} from 'vitest';

import {newVisitor, send} from './support/site';

const cookiesOf = async (cookie = '', path = '/guides') => {
  const response = await send(path, cookie, {headers: {accept: 'text/html'}});
  return response.headers.getSetCookie();
};

it('knows a visitor who comes through a link on another site', async () => {
  // A browser leaves a Strict cookie out of such a visit.
  expect((await cookiesOf())[0]).toMatch(/HttpOnly; SameSite=Lax/i);
});

it('keeps the identity of someone it knows', async () => {
  const {cookie} = await newVisitor();

  expect(await cookiesOf(cookie)).toEqual([]);
});

it.each(['/api/health', '/.well-known/ai-catalog.json'])(
  'gives no identity to a program that reads %s',
  async (path) => {
    expect(await cookiesOf('', path)).toEqual([]);
  },
);
