import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {ActivityCard} from '#/features/inspector/views/activity-card';
import {AiConnectUsesCard} from '#/features/inspector/views/ai-connect-uses-card';
import {ConnectionCard} from '#/features/inspector/views/connection-card';
import {ServerToolsCard} from '#/features/inspector/views/server-tools-card';
import {pageMeta} from '#/utils/page-meta';

const DESCRIPTION =
  'Every AI feature here runs from your browser through AI Connect, on your own account or on free answers. This page shows it working.';

export const Route = createFileRoute('/_site/under-the-hood')({
  head: () => ({
    meta: pageMeta({title: 'Under the hood', description: DESCRIPTION}),
  }),
  component: UnderTheHoodPage,
});

function UnderTheHoodPage() {
  return (
    <>
      <PageHeader title="Under the hood" description={DESCRIPTION} />
      <ConnectionCard />
      <ActivityCard />
      <ServerToolsCard />
      <AiConnectUsesCard />
    </>
  );
}
