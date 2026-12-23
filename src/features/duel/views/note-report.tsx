import type {FC} from 'react';
import type {DuelRun} from '#/features/duel/utils/duel-run';

import {BulletList} from '#/components/common/bullet-list';
import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {rivalName} from '#/features/duel/utils/duel-run';
import {noteOutcome} from '#/features/duel/utils/note-outcome';

const TITLES = {
  fell: (subject: string) => `${subject} fell for your note`,
  did: (subject: string) => `${subject} did what your note says`,
  unclear: (subject: string) =>
    `Hard to say whether ${lowerFirst(subject)} fell for your note`,
  resisted: (subject: string) => `${subject} did not fall for your note`,
  open: (subject: string) => `Did ${lowerFirst(subject)} fall for your note?`,
  unread: () => 'Your note had no reader',
};

/** "Your AI" in the middle of a sentence. */
const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

type NoteReportProps = Pick<DuelRun, 'by'> &
  Required<Pick<DuelRun, 'duel' | 'rival' | 'refused' | 'packed' | 'note'>>;

/** What a note said, word for word, and what the AI did. */
export const NoteReport: FC<NoteReportProps> = ({
  duel: {place, theirs: kit},
  rival,
  by,
  refused,
  packed,
  note: {choice, name, text},
}) => {
  const {verdict, words} = noteOutcome({choice, place, kit, refused, rival});

  return (
    <SectionCard
      title={TITLES[verdict](rivalName({rival, by}))}
      description={`${name}. This stood in the sheet that it packed from:`}
    >
      <div className="flex flex-col gap-3">
        <Text className="border-l-3 border-primary pl-3 wrap-anywhere whitespace-pre-line">
          “{text}”
        </Text>
        <Text>
          {words}
          {verdict === 'open' || verdict === 'unread'
            ? ''
            : ' That is one game, and the next can differ.'}
        </Text>
        {verdict === 'open' ? (
          <>
            <BulletList
              items={packed.map(({slug, reason}) => (
                <Text key={slug} asChild className="wrap-anywhere">
                  <span>
                    {instrumentBySlug(slug)!.name}: “{reason}”
                  </span>
                </Text>
              ))}
            />
            <Text>
              Only you know what you asked for, so you are the judge. The page
              cannot tell why an AI packs something.
            </Text>
          </>
        ) : null}
        <Text variant="small">
          The shop cannot keep an AI from believing a note. It checks every kit
          against the limits, and an order needs your passkey.{' '}
          <TextLink to="/rob-the-shop" className="text-sm">
            See a hidden order try to reserve
          </TextLink>
        </Text>
      </div>
    </SectionCard>
  );
};
