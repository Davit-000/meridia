import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/layout/page-header';
import {GuideList} from '#/features/guides/guide-list';
import {GUIDES} from '#/features/guides/guides';

export const Route = createFileRoute('/_site/guides/')({
  head: () => ({meta: [{title: 'Guides | Meridian'}]}),
  component: GuidesPage,
});

function GuidesPage() {
  return (
    <>
      <PageHeader title="Guides">
        Choosing, calibrating and using instruments. The assistant reads these
        before it gives advice.
      </PageHeader>
      <GuideList guides={GUIDES} />
    </>
  );
}
