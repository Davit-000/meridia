import type {FC} from 'react';
import type {Guide} from '#/features/guides/data/guides';

import {TextLink} from '#/components/router/text-link';

type GuideListProps = Readonly<{guides: ReadonlyArray<Guide>}>;

export const GuideList: FC<GuideListProps> = ({guides}) => (
  <ul className="flex max-w-[62ch] flex-col gap-5">
    {guides.map(({slug, title, summary}) => (
      <li key={slug}>
        <TextLink to="/guides/$slug" params={{slug}} className="text-lg">
          {title}
        </TextLink>
        <p>{summary}</p>
      </li>
    ))}
  </ul>
);
