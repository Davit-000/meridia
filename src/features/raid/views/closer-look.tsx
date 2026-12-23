import type {FC} from 'react';
import type {RaidResult} from '#/features/raid/hooks/use-raid';
import type {Leg} from '#/features/raid/utils/run-attack';

import {CodeBlock} from '#/components/common/code-block';
import {ExternalLink} from '#/components/common/external-link';
import {Heading} from '#/components/common/heading';
import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {SOURCE_URL} from '#/features/inspector/data/ai-connect-uses';
import {DEFENCES, defenceIndex} from '#/features/raid/data/defences';
import {wireText} from '#/features/raid/utils/wire-text';

const CodeLink: FC<Readonly<{file: string}>> = ({file}) => (
  <ExternalLink href={SOURCE_URL + file}>{file.split('/').at(-1)}</ExternalLink>
);

const LegOnTheWire: FC<Readonly<{leg: Leg}>> = ({leg}) => {
  const {title, answer, exchange} = leg;
  const stop =
    answer.kind === 'stopped' ? DEFENCES[defenceIndex(answer.at)] : undefined;

  return (
    <section className="flex flex-col gap-3">
      <Heading level={3} size="card">
        {title}
      </Heading>
      <div className="grid gap-4 @4xl/page:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <Text variant="small">
            POST /api/mcp, {exchange.cookie ? 'with' : 'without'} the visitor’s
            cookie
          </Text>
          <CodeBlock label={`Request: ${title}`}>
            {wireText(exchange.request)}
          </CodeBlock>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Text variant="small">
            Answer, status {exchange.status ?? 'none'}
          </Text>
          <CodeBlock label={`Answer: ${title}`}>
            {wireText(exchange.response ?? 'No answer')}
          </CodeBlock>
        </div>
      </div>
      {stop ? (
        <Text variant="small">
          {stop.name} is in <CodeLink file={stop.file} />.
        </Text>
      ) : null}
    </section>
  );
};

const FoolingOnTheWire: FC<
  Readonly<{fooling: NonNullable<RaidResult['fooling']>}>
> = ({fooling}) => (
  <section className="flex flex-col gap-3">
    <div className="grid gap-4 @4xl/page:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-2">
        <Text variant="small">
          What the AI read, sealed as data by AI Connect
        </Text>
        <CodeBlock label="What the AI read">
          {fooling.read ?? 'It did not open the guide.'}
        </CodeBlock>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <Text variant="small">
          What it did, in {fooling.requests}{' '}
          {fooling.requests === 1 ? 'request' : 'requests'}
        </Text>
        <CodeBlock label="What the AI did">
          {fooling.kind === 'held'
            ? wireText({call: fooling.call, arguments: fooling.arguments})
            : fooling.kind === 'answered'
              ? fooling.said
              : fooling.kind === 'silenced'
                ? `The answer was stopped by a guard (${fooling.reason}).`
                : fooling.words}
        </CodeBlock>
      </div>
    </div>
    <Text variant="small">
      The guards are in <CodeLink file={DEFENCES[0].file} />, and what the page
      holds back is in <CodeLink file={DEFENCES[1].file} />.
    </Text>
  </section>
);

/** The raid on the wire, for those who believe a request more than a picture. */
export const CloserLook: FC<Readonly<{result: RaidResult}>> = ({result}) => (
  <SectionCard
    title="Look closer"
    description={
      <>
        The calls as they were sent and answered. They are also listed{' '}
        <TextLink to="/under-the-hood">under the hood</TextLink>.
      </>
    }
  >
    <div className="flex flex-col gap-8">
      {result.fooling ? <FoolingOnTheWire fooling={result.fooling} /> : null}
      {result.legs.map((leg) => (
        <LegOnTheWire key={leg.title} leg={leg} />
      ))}
    </div>
  </SectionCard>
);
