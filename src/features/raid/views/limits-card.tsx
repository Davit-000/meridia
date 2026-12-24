import type {FC} from 'react';

import {BulletList} from '#/components/common/bullet-list';
import {ExternalLink} from '#/components/common/external-link';
import {SectionCard} from '#/components/common/section-card';
import {SECOND_PERSON_ABOVE_USD} from '#/features/reservations/utils/kit';
import {formatPrice} from '#/utils/format';
import {sourceUrl} from '#/utils/source-code';

/** What the shop's defences do not do, said before someone else says it. */
export const LimitsCard: FC = () => (
  <SectionCard title="What this does not protect you from">
    <BulletList
      items={[
        `Yourself. If an AI talks you into confirming a kit with your passkey, the shop reserves it. Only above ${formatPrice(SECOND_PERSON_ABOVE_USD)} does someone else have to agree.`,
        'Cancelling. That needs a click in the page and nothing on the server, so whoever controls your open page could cancel for you.',
        'A stolen cookie. The shop knows you by nothing else, so whoever has it can make a passkey of their own and order in your name.',
        'Software that plays the device. The shop does not ask who made your passkey, so an approval says that a passkey agreed, and not that a person did. A fooled AI has none to agree with, and that is what it is for.',
        'Wrong advice. A fooled AI can still tell you nonsense. Prices, totals and stock come from the shop, but its opinions do not.',
        <>
          Everything we did not think of. These are six fixed attacks on one
          approval, and no proof that nobody finds a seventh.{' '}
          <ExternalLink href={sourceUrl('tests/mcp.test.ts')}>
            The tests
          </ExternalLink>{' '}
          also try another visitor’s approval, which this page cannot do
          honestly with one visitor.
        </>,
      ]}
    />
  </SectionCard>
);
