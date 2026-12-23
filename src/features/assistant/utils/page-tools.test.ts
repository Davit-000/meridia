import {expect, it, vi} from 'vitest';

import {pageTools} from '#/features/assistant/utils/page-tools';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

type Router = Parameters<typeof pageTools>[0];

/** The page's tools on a site that is open at this address. */
const siteAt = (pathname: string) => {
  const navigate = vi.fn(async () => {});
  const router = {navigate, state: {location: {pathname}}};
  const tools = pageTools(router as unknown as Router);
  const call = (name: string, args = {}) =>
    tools.callTool(name, args, {signal: new AbortController().signal});
  return {navigate, call};
};

it.each([
  ['game', '/'],
  ['planner', '/planner'],
  ['rob-the-shop', '/rob-the-shop'],
  ['catalog', '/catalog'],
  ['guides', '/guides'],
  ['reservations', '/reservations'],
  ['under-the-hood', '/under-the-hood'],
])('opens the page %s at %s, and calls it so there', async (page, to) => {
  const {navigate, call} = siteAt(to);

  await call(TOOL.openPage, {page});
  expect(navigate).toHaveBeenCalledWith({to});
  expect(await call(TOOL.currentPage)).toBe(JSON.stringify({section: page}));
});

it('opens an instrument, and only one that there is', async () => {
  const {navigate, call} = siteAt('/');

  await call(TOOL.openPage, {page: 'instrument', slug: 'telescope'});
  expect(navigate).not.toHaveBeenCalled();
  await call(TOOL.openPage, {page: 'instrument', slug: 'night-compass'});
  expect(navigate).toHaveBeenCalledWith({
    to: '/instruments/$slug',
    params: {slug: 'night-compass'},
  });
});
