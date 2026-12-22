import type {FC} from 'react';

import {ErrorAlert} from '#/components/common/error-alert';
import {SectionCard} from '#/components/common/section-card';
import {Badge} from '#/components/ui/badge';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';
import {Skeleton} from '#/components/ui/skeleton';
import {useServerToolsQuery} from '#/features/inspector/queries/use-server-tools-query';

export const ServerToolsCard: FC = () => {
  const {data: tools, isError} = useServerToolsQuery();

  return (
    <SectionCard title="Tools on the MCP server">
      {isError ? <ErrorAlert>The MCP server did not answer.</ErrorAlert> : null}
      {!tools && !isError ? (
        <div
          role="status"
          aria-label="Reading the tool list"
          className="flex flex-col gap-3"
        >
          {Array.from({length: 5}, (_, index) => (
            <Skeleton key={index} className="h-14" />
          ))}
        </div>
      ) : null}
      {tools ? (
        <ItemGroup className="gap-3">
          {tools.map(({name, description, annotations}) => (
            <Item key={name} role="listitem" variant="outline" size="sm">
              <ItemContent>
                <ItemTitle className="font-mono">
                  {name}
                  <Badge
                    variant={annotations?.readOnlyHint ? 'outline' : 'default'}
                  >
                    {annotations?.readOnlyHint ? 'Reads' : 'Writes'}
                  </Badge>
                </ItemTitle>
                <ItemDescription className="line-clamp-none">
                  {description}
                </ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      ) : null}
    </SectionCard>
  );
};
