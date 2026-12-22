import type {FC} from 'react';

import {useQuery} from '@tanstack/react-query';

import {Section} from '#/components/common/page-section';
import {shopTools} from '#/features/shop-tools/utils/shop-tools';

export const ServerTools: FC = () => {
  const {data: tools, isError} = useQuery({
    queryKey: ['server-tools'],
    queryFn: ({signal}) => shopTools.listTools({signal}),
    // The tools connect from the page, not while it renders on the server.
    enabled: typeof window !== 'undefined',
  });

  return (
    <Section title="Tools on the MCP server">
      {isError ? (
        <p role="alert" className="text-destructive">
          The MCP server did not answer.
        </p>
      ) : null}
      {!tools && !isError ? <p role="status">Reading the tool list</p> : null}
      <dl className="flex max-w-3xl flex-col gap-4">
        {tools?.map(({name, description, annotations}) => (
          <div key={name}>
            <dt>
              <code className="font-semibold">{name}</code>{' '}
              <span className="text-muted-foreground">
                {annotations?.readOnlyHint ? 'reads' : 'writes'}
              </span>
            </dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
};
