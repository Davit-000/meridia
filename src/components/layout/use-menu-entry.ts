import type {SitePage} from '#/components/layout/site-pages';

import {useLocation} from '@tanstack/react-router';

import {menuEntryOf} from '#/components/layout/site-pages';

/**
 * Marks the entry of the open page. The router knows only the page of the entry
 * itself, and names that one `page` in place of `true`.
 */
export const useMenuEntry = () => {
  const open = useLocation({select: ({pathname}) => menuEntryOf(pathname)});

  return ({to}: Pick<SitePage, 'to'>) => ({
    to,
    activeOptions: {exact: true, includeSearch: false},
    'aria-current': to === open ? true : undefined,
  });
};
