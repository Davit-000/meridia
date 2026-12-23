import type {FC} from 'react';

import {ArrowRightIcon} from 'lucide-react';

import {PageSection} from '#/components/common/page-section';
import {PlainLink} from '#/components/router/plain-link';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '#/components/ui/item';
import {DOORWAYS} from '#/features/tour/data/doorways';

/**
 * The ways to the other things to try, as stops on a path of the map: one line
 * goes through all of them.
 */
export const Doorways: FC = () => (
  <PageSection title="More to try from here">
    <ItemGroup className="gap-1 @3xl/page:grid @3xl/page:grid-cols-3 @3xl/page:gap-x-6">
      {DOORWAYS.map(({title, text, to, hash, icon: Icon}) => (
        <div key={title} role="listitem" className="group/stop relative">
          {/* From the middle of this stop to the middle of the next one. */}
          <div
            aria-hidden="true"
            className="absolute top-8.75 -bottom-9.75 left-5.25 w-0.75 -translate-x-1/2 bg-foreground group-last/stop:hidden @3xl/page:top-5.75 @3xl/page:-right-11.25 @3xl/page:bottom-auto @3xl/page:h-0.75 @3xl/page:w-auto @3xl/page:translate-x-0 @3xl/page:-translate-y-1/2"
          />
          <Item
            asChild
            className="relative flex-nowrap items-start px-0 py-3 @3xl/page:flex-col @3xl/page:pt-0 [a]:hover:bg-transparent"
          >
            <PlainLink to={to} hash={hash}>
              <ItemMedia className="size-10 rounded-full border-2 border-foreground bg-background group-hover/item:bg-muted">
                <Icon className="size-4" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle className="text-base font-semibold group-hover/item:underline">
                  {title}
                  <ArrowRightIcon className="size-4 text-primary" />
                </ItemTitle>
                <ItemDescription className="line-clamp-none text-pretty">
                  {text}
                </ItemDescription>
              </ItemContent>
            </PlainLink>
          </Item>
        </div>
      ))}
    </ItemGroup>
  </PageSection>
);
