import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {KitPlanner} from '#/features/planner/views/kit-planner';

export const Route = createFileRoute('/_site/planner')({
  head: () => ({meta: [{title: 'Kit planner | Meridian'}]}),
  component: PlannerPage,
});

function PlannerPage() {
  return (
    <>
      <PageHeader
        title="Plan a kit for a trip"
        description="Your AI searches the catalog and the guides, then proposes a kit inside your budget and weight."
      />
      <KitPlanner />
    </>
  );
}
