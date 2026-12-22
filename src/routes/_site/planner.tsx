import {createFileRoute} from '@tanstack/react-router';

import {PageHeader} from '#/components/layout/page-header';
import {Planner} from '#/features/planner/planner';

export const Route = createFileRoute('/_site/planner')({
  head: () => ({meta: [{title: 'Kit planner | Meridian'}]}),
  component: PlannerPage,
});

function PlannerPage() {
  return (
    <>
      <PageHeader title="Plan a kit for a trip">
        Your AI searches the catalog and the guides, then proposes a kit inside
        your budget and weight.
      </PageHeader>
      <Planner />
    </>
  );
}
