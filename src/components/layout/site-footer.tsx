import type {FC} from 'react';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {Separator} from '#/components/ui/separator';

export const SiteFooter: FC = () => (
  <footer className="flex flex-col gap-6 pb-20">
    <Separator />
    <div className="flex flex-wrap justify-between gap-x-8 gap-y-2">
      <Text variant="small">
        Meridian is a demonstration shop. Nothing is sold and nothing is
        charged.
      </Text>
      <Text variant="small">
        <ExternalLink href="https://github.com/Davit-000/meridia">
          Source code
        </ExternalLink>
      </Text>
    </div>
  </footer>
);
