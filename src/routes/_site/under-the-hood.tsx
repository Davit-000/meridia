import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {Section} from '#/components/common/page-section';
import {Activity} from '#/features/inspector/views/activity-card';
import {Connection} from '#/features/inspector/views/connection-card';
import {ServerTools} from '#/features/inspector/views/server-tools-card';
import {Uses} from '#/features/inspector/views/ai-connect-uses-card';

export const Route = createFileRoute('/_site/under-the-hood')({
  head: () => ({meta: [{title: 'Under the hood | Meridian'}]}),
  component: UnderTheHoodPage,
});

function UnderTheHoodPage() {
  return (
    <>
      <PageHeader title="Under the hood">
        Every AI feature here runs in your browser, on your account, through AI
        Connect. This page shows it working.
      </PageHeader>
      <Section title="Connection">
        <Connection />
      </Section>
      <Activity />
      <ServerTools />
      <Uses />
    </>
  );
}
