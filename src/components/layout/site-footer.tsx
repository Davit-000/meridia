import type {FC} from 'react';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {GUIDES, MENU, RESERVATIONS} from '#/components/layout/site-pages';
import {TextLink} from '#/components/router/text-link';
import {Separator} from '#/components/ui/separator';
import {REPOSITORY_URL} from '#/utils/source-code';

const PAGES = [...MENU.flatMap(({pages}) => pages), GUIDES, RESERVATIONS];

export const SiteFooter: FC = () => (
  <footer className="flex flex-col gap-6 pb-20">
    <Separator />
    <nav aria-label="All pages" className="flex flex-wrap gap-x-6 gap-y-3">
      {PAGES.map(({to, name}) => (
        <TextLink key={name} to={to} className="text-sm">
          {name}
        </TextLink>
      ))}
    </nav>
    <div className="flex flex-wrap justify-between gap-x-8 gap-y-2">
      <Text variant="small">
        Meridian is a demonstration shop. Nothing is sold and nothing is
        charged.
      </Text>
      <Text variant="small">
        <ExternalLink href={REPOSITORY_URL}>Source code</ExternalLink>
      </Text>
    </div>
  </footer>
);
