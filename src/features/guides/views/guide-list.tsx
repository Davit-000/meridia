import type {FC} from 'react';
import type {Guide} from '#/features/guides/data/guides';

import {ChevronRightIcon} from 'lucide-react';

import {PlainLink} from '#/components/router/plain-link';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '#/components/ui/item';

type GuideListProps = Readonly<{guides: ReadonlyArray<Guide>}>;

export const GuideList: FC<GuideListProps> = ({guides}) => (
  <ItemGroup className="max-w-3xl gap-3">
    {guides.map(({slug, title, summary}) => (
      <div key={slug} role="listitem">
        <Item asChild variant="outline">
          <PlainLink to="/guides/$slug" params={{slug}}>
            <ItemContent>
              <ItemTitle className="text-base">{title}</ItemTitle>
              <ItemDescription>{summary}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <ChevronRightIcon className="size-4" />
            </ItemActions>
          </PlainLink>
        </Item>
      </div>
    ))}
  </ItemGroup>
);
