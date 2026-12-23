import {createFileRoute} from '@tanstack/react-router';

import {TeamGuide} from '#/features/for-tensorpass/views/team-guide';
import {pageMeta} from '#/utils/page-meta';

/** Written for a few readers, so it is linked from the site and not searched. */
const ROBOTS = 'noindex';

export const Route = createFileRoute('/_site/for-tensorpass')({
  head: () => ({
    meta: [
      ...pageMeta({
        title: 'For the TensorPass team',
        description:
          'A two-minute path through the demo, what it uses from AI Connect and why, and what could be better.',
      }),
      {name: 'robots', content: ROBOTS},
    ],
  }),
  headers: () => ({'X-Robots-Tag': ROBOTS}),
  component: TeamGuide,
});
