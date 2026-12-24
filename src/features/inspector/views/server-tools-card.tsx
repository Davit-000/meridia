import type {FC} from 'react';

import {FailedReading} from '#/components/common/failed-reading';
import {SectionCard} from '#/components/common/section-card';
import {SkeletonOf} from '#/components/common/skeleton-of';
import {Badge} from '#/components/ui/badge';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';
import {useServerToolsQuery} from '#/features/inspector/queries/use-server-tools-query';
import {hasFailed} from '#/integrations/query-client';

type ToolItemProps = Readonly<{
  name: string;
  description?: string;
  reads: boolean;
}>;

const ToolItem: FC<ToolItemProps> = ({name, description, reads}) => (
  <Item role="listitem" variant="outline" size="sm">
    <ItemContent>
      <ItemTitle className="font-mono">
        {name}
        <Badge variant={reads ? 'outline' : 'default'}>
          {reads ? 'Reads' : 'Writes'}
        </Badge>
      </ItemTitle>
      <ItemDescription className="line-clamp-none">
        {description}
      </ItemDescription>
    </ItemContent>
  </Item>
);

/** About as many as the server has, each as long as most of them. */
const WAITING = Array.from({length: 8}, (_, index) => (
  <SkeletonOf key={index} className="w-full">
    <ToolItem
      name="read_something"
      description="What the tool does, what a model has to give it, and what comes back, in a sentence or two."
      reads
    />
  </SkeletonOf>
));

export const ServerToolsCard: FC = () => {
  const tools = useServerToolsQuery();

  return (
    <SectionCard title="Tools on the MCP server">
      {tools.data ? (
        <ItemGroup className="gap-3">
          {tools.data.map(({name, description, annotations}) => (
            <ToolItem
              key={name}
              name={name}
              description={description}
              reads={annotations?.readOnlyHint === true}
            />
          ))}
        </ItemGroup>
      ) : hasFailed(tools) ? (
        <FailedReading onRetry={tools.refetch}>
          The MCP server did not answer.
        </FailedReading>
      ) : (
        <div
          role="status"
          aria-label="Reading the tool list"
          className="flex flex-col gap-3"
        >
          {WAITING}
        </div>
      )}
    </SectionCard>
  );
};
