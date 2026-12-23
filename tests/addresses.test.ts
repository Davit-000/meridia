import {describe, expect, it} from 'vitest';

import {send} from './support/site';

const open = (path: string) =>
  send(path, '', {headers: {accept: 'text/html'}, redirect: 'manual'});

/** Where an address leads to, as its path and its filters. */
const leadsTo = async (path: string) => {
  const response = await open(path);
  const location = response.headers.get('location');
  if (!location) return null;
  const {pathname, searchParams} = new URL(location, 'http://localhost');
  return {pathname, search: Object.fromEntries(searchParams)};
};

describe('an old address of the catalog', () => {
  it.each([
    ['/?query=wind', {query: 'wind'}],
    ['/?query=%2242%22', {query: '"42"'}],
    [
      '/?environment=alpine&maxPriceUsd=150&batteryFree=true',
      {environment: 'alpine', maxPriceUsd: '150', batteryFree: 'true'},
    ],
    // What the catalog does not know, or cannot make sense of, stays behind.
    ['/?query=wind&utm_source=mail&maxPriceUsd=cheap', {query: 'wind'}],
  ])('%s leads to the same filters', async (path, search) => {
    expect(await leadsTo(path)).toEqual({pathname: '/catalog', search});
  });

  it('is not kept by a browser, since it would never see the game again', async () => {
    const response = await open('/?query=wind');

    expect([302, 307]).toContain(response.status);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('leads somewhere that leads nowhere else', async () => {
    const first = await open('/?query=wind');
    const second = await open(first.headers.get('location')!);

    expect(second.status).toBe(200);
    expect(await second.text()).toContain('Summit Anemometer');
  });
});

it.each([
  '/',
  '/?utm_source=mail',
  '/?query=',
  '/?query[]=wind',
  '/?maxPriceUsd=cheap',
  '/planner',
  '/catalog',
  '/catalog?utm_source=mail',
  '/guides',
  '/challenge/aragats',
])('%s is a page of its own', async (path) => {
  const response = await open(path);

  expect(response.status).toBe(200);
});
