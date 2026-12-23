import type {FC} from 'react';

import {Fragment} from 'react';

import {BulletList} from '#/components/common/bullet-list';
import {CodeBlock} from '#/components/common/code-block';
import {ExternalLink} from '#/components/common/external-link';
import {Heading} from '#/components/common/heading';
import {PageHeader} from '#/components/common/page-header';
import {PageSection} from '#/components/common/page-section';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '#/components/ui/item';
import exampleSite from '#/features/for-tensorpass/data/example-site.tsx?raw';
import {
  COUNTING_URL,
  FINDINGS,
  FINDINGS_IN_SHORT,
  FOUND_ON,
} from '#/features/for-tensorpass/data/findings';
import {MAIN_USES} from '#/features/for-tensorpass/data/main-uses';
import {
  COUNTED_ON,
  NOT_TESTED,
  TESTED,
} from '#/features/for-tensorpass/data/testing';
import {MORE_TO_SEE, TOUR_STEPS} from '#/features/tour/data/tour-steps';
import {goToStep} from '#/features/tour/hooks/use-tour';
import {QUICKSTART_URL} from '#/utils/ai-connect-links';
import {sourceUrl} from '#/utils/source-code';

/** Where the short line at the top leads. */
const FINDINGS_AT = 'findings';

const Path: FC = () => (
  <PageSection title="Start here: three steps">
    <ItemGroup className="max-w-3xl gap-3">
      {TOUR_STEPS.map(({title, how, why, needs, link}, index) => (
        <Item key={title} role="listitem" variant="outline">
          <ItemMedia variant="icon">{index + 1}</ItemMedia>
          <ItemContent>
            <ItemTitle>
              {/* A strip above each page then says what to do there. */}
              <TextLink
                {...link}
                className="shrink text-base whitespace-normal"
                onClick={() => goToStep(index)}
              >
                {title}
              </TextLink>
            </ItemTitle>
            <Text>
              {how} {why}
            </Text>
            <ItemDescription className="line-clamp-none">
              {needs}
            </ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
    <Heading level={3} size="card">
      If you have longer
    </Heading>
    <BulletList
      items={MORE_TO_SEE.map(({title, text, link}) => (
        <>
          <TextLink {...link}>{title}</TextLink>. {text}
        </>
      ))}
    />
  </PageSection>
);

const MainUses: FC = () => (
  <PageSection title="What I used, and why">
    <BulletList
      items={MAIN_USES.map(({name, why, file}) => (
        <>
          <ExternalLink href={sourceUrl(file)}>{name}</ExternalLink>. {why}
        </>
      ))}
    />
    <Text>
      The full list is <TextLink to="/under-the-hood">under the hood</TextLink>.
    </Text>
  </PageSection>
);

const Findings: FC = () => (
  <PageSection id={FINDINGS_AT} title="What could be better in AI Connect">
    <Text>
      Each of these was tested on {FOUND_ON.version} and on your main at{' '}
      {FOUND_ON.commit}, on {FOUND_ON.date}. I found no issue or pull request
      about exactly these. The models were scripted.
    </Text>
    {FINDINGS.map(({title, happens, beside, reproduce, suggestion, test}) => (
      <div key={title} className="flex flex-col gap-2 pt-2">
        <Heading level={3} size="card">
          {title}
        </Heading>
        <Text>{happens}</Text>
        {beside ? (
          <Text>
            {beside.words}{' '}
            {beside.links.map(({name, url}, index) => (
              <Fragment key={url}>
                {index > 0 ? ', ' : null}
                <ExternalLink href={url}>{name}</ExternalLink>
              </Fragment>
            ))}
            .
          </Text>
        ) : null}
        <Text>
          <span className="font-semibold">To reproduce:</span> {reproduce}{' '}
          <ExternalLink href={sourceUrl(test)}>My test</ExternalLink>
        </Text>
        <Text>
          <span className="font-semibold">What I’d suggest:</span> {suggestion}
        </Text>
      </div>
    ))}
  </PageSection>
);

const Testing: FC = () => (
  <PageSection title="What is tested, and what isn’t">
    <Text>As of {COUNTED_ON}, each pull request runs:</Text>
    <BulletList items={TESTED} />
    <Text>Not tested so far:</Text>
    <BulletList items={NOT_TESTED} />
    <Text>
      I count each request as one free answer, as{' '}
      <ExternalLink href={COUNTING_URL}>your pull request 902</ExternalLink>{' '}
      describes your gateway.
    </Text>
  </PageSection>
);

const YourOwnSite: FC = () => (
  <PageSection title="Add it to your own site">
    <Text>
      A chat on your shop’s MCP server that asks before it runs a tool that
      isn’t marked as read-only. It is type-checked against {FOUND_ON.version}.
    </Text>
    <div className="max-w-3xl">
      <CodeBlock whole label="A chat on your own site">
        {exampleSite.trim()}
      </CodeBlock>
    </div>
    <Text>
      The <ExternalLink href={QUICKSTART_URL}>React quickstart</ExternalLink>{' '}
      has the rest: the packages, the site key and the sign-in page.
    </Text>
  </PageSection>
);

/** A short guide for people who know AI Connect better than this demo. */
export const TeamGuide: FC = () => (
  <>
    <PageHeader
      title="For the TensorPass team"
      description="I’m David, and I built Meridian to see how far AI Connect can carry a whole shop."
    />
    <Text>
      <span className="font-semibold">What I’d improve in it:</span>{' '}
      {FINDINGS_IN_SHORT}{' '}
      <TextLink to="/for-tensorpass" hash={FINDINGS_AT}>
        The details and the tests
      </TextLink>
    </Text>
    <Path />
    <Findings />
    <MainUses />
    <Testing />
    <YourOwnSite />
  </>
);
