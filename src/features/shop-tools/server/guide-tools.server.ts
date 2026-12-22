import type {McpServer} from '@modelcontextprotocol/server';
import type {Guide} from '#/features/guides/data/guides';
import type {GuideFacts} from '#/features/shop-tools/schemas/tool-schemas';

import {guideBySlug} from '#/features/guides/data/guides';
import {searchGuides} from '#/features/guides/utils/search-guides';
import {
  TOOL,
  TOOL_TITLES,
  ToolInputs,
  ToolResults,
} from '#/features/shop-tools/schemas/tool-schemas';
import {READS, answer} from '#/features/shop-tools/server/tool-answer.server';
import {Refusal} from '#/utils/refusal';

export const guideFacts = ({slug, title, summary}: Guide): GuideFacts => ({
  slug,
  title,
  summary,
  url: `/guides/${slug}`,
});

export const addGuideTools = (server: McpServer) => {
  server.registerTool(
    TOOL.searchGuides,
    {
      title: TOOL_TITLES[TOOL.searchGuides],
      description:
        'Search the guides on choosing, calibrating and using instruments, on batteries, and on reservations and returns.',
      annotations: READS,
      inputSchema: ToolInputs.searchGuides,
      outputSchema: ToolResults.searchGuides,
    },
    ({query}) =>
      answer(() => ({
        guides: searchGuides(query).slice(0, 3).map(guideFacts),
      })),
  );

  server.registerTool(
    TOOL.getGuide,
    {
      title: TOOL_TITLES[TOOL.getGuide],
      description:
        'The full steps of one guide. Read it before you give advice on using an instrument.',
      annotations: READS,
      inputSchema: ToolInputs.getGuide,
      outputSchema: ToolResults.getGuide,
    },
    ({slug}) =>
      answer(() => {
        const guide = guideBySlug(slug);
        if (!guide) {
          throw new Refusal(
            `There is no guide with the slug "${slug}". Use a slug from ${TOOL.searchGuides}.`,
          );
        }
        return {guide: {...guideFacts(guide), steps: [...guide.steps]}};
      }),
  );
};
