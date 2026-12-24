import type {ChatTurn} from '@tensorpass/aiconnect-react';
import type {Answerer} from '#/features/visitor-ai/utils/answerer';
import type {FC} from 'react';

import {Suspense, lazy} from 'react';

import {Text} from '#/components/common/text';
import {Marker, MarkerContent} from '#/components/ui/marker';
import {Message, MessageContent, MessageGroup} from '#/components/ui/message';
import {AnswerResults} from '#/features/assistant/views/answer-results';
import {PaidLine} from '#/features/assistant/views/paid-line';
import {QuestionMessage} from '#/features/assistant/views/question-message';
import {ToolActivityItem} from '#/features/assistant/views/tool-activity-item';

/** The words alone, for when the code that formats them did not load. */
const PlainAnswer: FC<Readonly<{text: string}>> = ({text}) => (
  <Text className="whitespace-pre-wrap">{text}</Text>
);

/** Markdown is most of the assistant's code, and a page without a chat needs none. */
export const loadAnswerText = async () => {
  try {
    const module = await import('#/features/assistant/views/answer-text');
    return {default: module.AnswerText};
  } catch {
    return {default: PlainAnswer};
  }
};
const AnswerText = lazy(loadAnswerText);

type AssistantTurnProps = Readonly<{
  turn: ChatTurn;
  /** This is the turn being answered now. */
  live: boolean;
  /** Who answered, where the page knows it. */
  answerer?: Answerer;
  linkAllowed: (href: string) => boolean;
}>;

/** One question with what the assistant did and said about it. */
export const AssistantTurn: FC<AssistantTurnProps> = ({
  turn,
  live,
  answerer,
  linkAllowed,
}) => {
  const shown = turn.tools.filter(({visible}) => visible !== false);
  const thinking =
    live && !turn.answer && shown.every(({result}) => result !== null);

  // Words that a guard put there are nobody's answer.
  const answered = turn.answer && !live && !turn.blocked && !turn.stopped;

  return (
    <MessageGroup className="gap-4">
      <QuestionMessage
        text={turn.question}
        attachments={turn.attachments}
        unread={turn.unread}
      />
      <Message>
        <MessageContent>
          {shown.map((activity) => (
            <ToolActivityItem
              key={activity.call.id}
              activity={activity}
              live={live}
            />
          ))}
          {thinking ? (
            <Marker role="status">
              <MarkerContent className="shimmer">Thinking</MarkerContent>
            </Marker>
          ) : null}
          {turn.answer ? (
            // The words come first where the code is late.
            <Suspense fallback={<PlainAnswer text={turn.answer} />}>
              <AnswerText
                text={turn.answer}
                streaming={live}
                linkAllowed={linkAllowed}
              />
            </Suspense>
          ) : null}
          {turn.stopped ? (
            <Marker>
              <MarkerContent>You stopped this answer</MarkerContent>
            </Marker>
          ) : null}
          <AnswerResults turn={turn} />
          {answered && answerer ? <PaidLine answerer={answerer} /> : null}
        </MessageContent>
      </Message>
    </MessageGroup>
  );
};
