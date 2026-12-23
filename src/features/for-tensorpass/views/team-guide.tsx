import type {FC} from 'react';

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
import {FINDINGS, FOUND_ON} from '#/features/for-tensorpass/data/findings';
import {MAIN_USES} from '#/features/for-tensorpass/data/main-uses';
import {QUICK_PATH} from '#/features/for-tensorpass/data/quick-path';
import {
  COUNTED_ON,
  NOT_TESTED,
  TESTED,
} from '#/features/for-tensorpass/data/testing';
import {QUICKSTART_URL} from '#/utils/ai-connect-links';
import {sourceUrl} from '#/utils/source-code';

const QuickPath: FC = () => (
  <PageSection title="Two minutes through the demo">
    <ItemGroup className="max-w-3xl gap-3">
      {QUICK_PATH.map(({title, look, needs, link}, index) => (
        <Item key={title} role="listitem" variant="outline">
          <ItemMedia variant="icon">{index + 1}</ItemMedia>
          <ItemContent>
            <ItemTitle>
              <TextLink {...link} className="text-base whitespace-normal">
                {title}
              </TextLink>
            </ItemTitle>
            <Text>{look}</Text>
            <ItemDescription className="line-clamp-none">
              {needs}
            </ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
    <Text>
      If you have a few more minutes, <TextLink to="/">play the game</TextLink>.
      Your AI packs a kit against yours, and a past night tests both.
    </Text>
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
  <PageSection title="What could be better in AI Connect">
    <Text>
      Each of these was tested on {FOUND_ON.version} and on your main at{' '}
      {FOUND_ON.commit}, on {FOUND_ON.date}. I found no issue or pull request
      about them. The models were scripted.
    </Text>
    {FINDINGS.map(({title, happens, reproduce, suggestion, test}) => (
      <div key={title} className="flex flex-col gap-2 pt-2">
        <Heading level={3} size="card">
          {title}
        </Heading>
        <Text>{happens}</Text>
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
  </PageSection>
);

const YourOwnSite: FC = () => (
  <PageSection title="Add it to your own site">
    <Text>
      A chat that uses your shop’s MCP server, and asks the visitor before it
      runs a tool that isn’t marked as read-only. This code is type-checked
      against {FOUND_ON.version}.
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
      description="I’m David, and I built Meridian to see how far AI Connect can carry a whole shop. Here is what to look at first, and what I’d improve."
    />
    <QuickPath />
    <MainUses />
    <Findings />
    <Testing />
    <YourOwnSite />
  </>
);
