import type {FC} from 'react';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {GUIDES, MENU, RESERVATIONS} from '#/components/layout/site-pages';
import {TextLink} from '#/components/router/text-link';
import {Separator} from '#/components/ui/separator';
import {QUICKSTART_URL} from '#/utils/ai-connect-links';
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
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <ExternalLink href={QUICKSTART_URL}>Add this to your site</ExternalLink>
        <TextLink to="/for-tensorpass" className="text-sm">
          For the TensorPass team
        </TextLink>
        <ExternalLink href={REPOSITORY_URL}>Source code</ExternalLink>
      </div>
    </div>
  </footer>
);
