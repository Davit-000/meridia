import type {ChatTurn} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {Suspense, lazy} from 'react';

import {Marker, MarkerContent} from '#/components/ui/marker';
import {Message, MessageContent, MessageGroup} from '#/components/ui/message';
import {AnswerResults} from '#/features/assistant/views/answer-results';
import {QuestionMessage} from '#/features/assistant/views/question-message';
import {ToolActivityItem} from '#/features/assistant/views/tool-activity-item';

/** Markdown is most of the assistant's code, and a page without a chat needs none. */
export const loadAnswerText = async () => {
  const module = await import('#/features/assistant/views/answer-text');
  return {default: module.AnswerText};
};
const AnswerText = lazy(loadAnswerText);

type AssistantTurnProps = Readonly<{
  turn: ChatTurn;
  /** This is the turn being answered now. */
  live: boolean;
  linkAllowed: (href: string) => boolean;
}>;

/** One question with what the assistant did and said about it. */
export const AssistantTurn: FC<AssistantTurnProps> = ({
  turn,
  live,
  linkAllowed,
}) => {
  const shown = turn.tools.filter(({visible}) => visible !== false);
  const thinking =
    live && !turn.answer && shown.every(({result}) => result !== null);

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
            <Suspense>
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
        </MessageContent>
      </Message>
    </MessageGroup>
  );
};
