import type {ToolDefinition, ToolSource} from '@tensorpass/aiconnect';
import type {useRouter} from '@tanstack/react-router';

import {toolError} from '@tensorpass/aiconnect';
import {z} from 'zod';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {guideBySlug} from '#/features/guides/data/guides';
import {TOOL, TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';

/** Pages with nothing to choose, by the names that the assistant has for them. */
const PLACES = {
  game: '/',
  planner: '/planner',
  'rob-the-shop': '/rob-the-shop',
  catalog: '/catalog',
  guides: '/guides',
  reservations: '/reservations',
  'under-the-hood': '/under-the-hood',
} as const;

export const PageSchema = z.strictObject({
  page: z.enum([
    'instrument',
    'guide',
    ...(Object.keys(PLACES) as Array<keyof typeof PLACES>),
  ]),
  slug: z
    .string()
    .max(80)
    .optional()
    .describe('Required for instrument and guide. A slug from a search.'),
});

type Router = ReturnType<typeof useRouter>;

/** Opens the page, or returns false when there is no such page. */
const open = async (
  router: Router,
  {page, slug = ''}: z.infer<typeof PageSchema>,
) => {
  switch (page) {
    case 'instrument':
      if (!instrumentBySlug(slug)) return false;
      await router.navigate({to: '/instruments/$slug', params: {slug}});
      return true;
    case 'guide':
      if (!guideBySlug(slug)) return false;
      await router.navigate({to: '/guides/$slug', params: {slug}});
      return true;
    default:
      await router.navigate({to: PLACES[page]});
      return true;
  }
};

const READS = {readOnlyHint: true, openWorldHint: false};

const PAGE_TOOLS: Array<ToolDefinition> = [
  {
    name: TOOL.currentPage,
    title: TOOL_TITLES[TOOL.currentPage],
    description:
      'The page the visitor has open. Call it when they say "this", "this one" or "here".',
    annotations: READS,
    inputSchema: {type: 'object', properties: {}, additionalProperties: false},
  },
  {
    name: TOOL.openPage,
    title: TOOL_TITLES[TOOL.openPage],
    description:
      'Open a page of the site beside the chat. Call it when the visitor asks to see or open something.',
    annotations: READS,
    inputSchema: z.toJSONSchema(PageSchema),
  },
];

/** Tools that act on the open page and never reach the server. */
export const pageTools = (router: Router): ToolSource => ({
  listTools: () => Promise.resolve(PAGE_TOOLS),
  callTool: async (name, args) => {
    if (name === TOOL.currentPage) {
      const [, section, slug] = router.state.location.pathname.split('/');
      return JSON.stringify({section: section || 'game', slug});
    }
    const target = PageSchema.safeParse(args);
    const opened = target.success && (await open(router, target.data));
    return opened
      ? JSON.stringify({opened: target.data})
      : toolError('There is no such page. Use a slug a search returned.');
  },
});
