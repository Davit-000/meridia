import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {GUIDES} from '#/features/guides/data/guides';
import {GuideList} from '#/features/guides/views/guide-list';

export const Route = createFileRoute('/_site/guides/')({
  head: () => ({meta: [{title: 'Guides | Meridian'}]}),
  component: GuidesPage,
});

function GuidesPage() {
  return (
    <>
      <PageHeader
        title="Guides"
        description="Choosing, calibrating and using instruments. The assistant reads these before it gives advice."
      />
      <GuideList guides={GUIDES} />
    </>
  );
}
