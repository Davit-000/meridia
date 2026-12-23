import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {PlainLink} from '#/components/router/plain-link';
import {GUIDES} from '#/features/guides/data/guides';
import {GuideList} from '#/features/guides/views/guide-list';
import {pageMeta} from '#/utils/page-meta';

const DESCRIPTION =
  'Choosing, calibrating and using instruments. The assistant reads these before it gives advice.';

export const Route = createFileRoute('/_site/guides/')({
  head: () => ({meta: pageMeta({title: 'Guides', description: DESCRIPTION})}),
  component: GuidesPage,
});

function GuidesPage() {
  return (
    <>
      <PageHeader
        title="Guides"
        description={DESCRIPTION}
        parent={<PlainLink to="/catalog">Shop</PlainLink>}
      />
      <GuideList guides={GUIDES} />
    </>
  );
}
