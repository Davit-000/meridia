import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/layout/page-header';
import {Section} from '#/components/layout/section';
import {Activity} from '#/features/inspector/activity';
import {Connection} from '#/features/inspector/connection';
import {ServerTools} from '#/features/inspector/server-tools';
import {Uses} from '#/features/inspector/uses';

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
