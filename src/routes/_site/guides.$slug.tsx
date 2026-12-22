import {createFileRoute, notFound} from '@tanstack/react-router';

import {BulletList} from '#/components/common/bullet-list';
import {PageHeader} from '#/components/common/page-header';
import {PageSection} from '#/components/common/page-section';
import {ButtonLink} from '#/components/router/button-link';
import {PlainLink} from '#/components/router/plain-link';
import {AskButton} from '#/features/assistant/views/ask-button';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {guideBySlug} from '#/features/guides/data/guides';

export const Route = createFileRoute('/_site/guides/$slug')({
  loader: ({params}) => {
    const guide = guideBySlug(params.slug);
    if (!guide) throw notFound();
    return guide;
  },
  head: ({loaderData}) => ({
    meta: loaderData
      ? [
          {title: `${loaderData.title} | Meridian`},
          {name: 'description', content: loaderData.summary},
        ]
      : [],
  }),
  component: GuidePage,
});

function GuidePage() {
  const {title, summary, steps, instruments} = Route.useLoaderData();

  return (
    <>
      <PageHeader
        title={title}
        description={summary}
        parent={<PlainLink to="/guides">Guides</PlainLink>}
      />
      <BulletList items={steps} />
      <div>
        <AskButton
          question={`I have read the guide "${title}". What should I check first?`}
        >
          Ask about this guide
        </AskButton>
      </div>
      {instruments.length > 0 ? (
        <PageSection title="Instruments in this guide">
          <div className="flex flex-wrap gap-2">
            {instruments.map((slug) => (
              <ButtonLink
                key={slug}
                to="/instruments/$slug"
                params={{slug}}
                variant="secondary"
                size="sm"
              >
                {instrumentBySlug(slug)?.name}
              </ButtonLink>
            ))}
          </div>
        </PageSection>
      ) : null}
    </>
  );
}
