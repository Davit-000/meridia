import type {FC} from 'react';

import {ExternalLink} from '#/components/common/external-link';
import {QUICKSTART_URL} from '#/utils/ai-connect-links';

/** For whoever saw what a visitor's own AI does here, and has a site too. */
export const QuickstartLink: FC = () => (
  <ExternalLink
    href={QUICKSTART_URL}
    target="_blank"
    rel="noopener"
    className="self-start text-sm"
  >
    Add this to your site
  </ExternalLink>
);
