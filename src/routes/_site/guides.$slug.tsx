import {createFileRoute, notFound} from '@tanstack/react-router';

import {PageHeader} from '#/components/common/page-header';
import {Section} from '#/components/common/page-section';
import {TextLink} from '#/components/router/text-link';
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
      <PageHeader title={title}>{summary}</PageHeader>
      <ul className="flex max-w-[62ch] list-disc flex-col gap-2.5 pl-5">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
      <div>
        <AskButton
          question={`I have read the guide "${title}". What should I check first?`}
        >
          Ask about this guide
        </AskButton>
      </div>
      {instruments.length > 0 ? (
        <Section title="Instruments in this guide">
          <ul className="flex flex-col gap-2">
            {instruments.map((slug) => (
              <li key={slug}>
                <TextLink to="/instruments/$slug" params={{slug}}>
                  {instrumentBySlug(slug)?.name}
                </TextLink>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
