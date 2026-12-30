import type {AssistantChat} from '#/features/assistant/hooks/use-assistant-chat';
import type {FC} from 'react';

import {useEffect} from 'react';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '#/components/ui/message-scroller';
import {AnswerTrouble} from '#/features/assistant/views/answer-trouble';
import {
  AssistantTurn,
  loadAnswerText,
} from '#/features/assistant/views/assistant-turn';
import {AssistantWelcome} from '#/features/assistant/views/assistant-welcome';
import {QuestionMessage} from '#/features/assistant/views/question-message';
import {ScriptedOffer} from '#/features/scripted-demo/views/scripted-offer';

type AssistantConversationProps = Readonly<{chat: AssistantChat}>;

export const AssistantConversation: FC<AssistantConversationProps> = ({
  chat,
}) => {
  const {turns, busy, waiting, safariUrl, error} = chat;

  // An open chat is about to need it.
  useEffect(() => {
    void loadAnswerText();
  }, []);

  if (turns.length === 0 && !waiting) {
    return <AssistantWelcome onAsk={chat.ask} />;
  }
  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller className="flex-1">
        <MessageScrollerViewport>
          <MessageScrollerContent
            role="log"
            aria-busy={busy}
            className="gap-6 p-4"
          >
            {turns.map((turn, index) => (
              <MessageScrollerItem
                key={index}
                messageId={String(index)}
                scrollAnchor={index === turns.length - 1}
              >
                <AssistantTurn
                  turn={turn}
                  live={busy && index === turns.length - 1}
                  answerer={
                    error && index === turns.length - 1
                      ? undefined
                      : chat.answererAt(index)
                  }
                  linkAllowed={chat.linkAllowed}
                />
              </MessageScrollerItem>
            ))}
            {waiting ? (
              <MessageScrollerItem messageId="waiting" scrollAnchor>
                <div className="flex flex-col gap-3">
                  <QuestionMessage
                    text={waiting.text}
                    attachments={waiting.attachments}
                  />
                  <Text variant="small">
                    Connect your AI, and your question goes out on its own.
                  </Text>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Button size="sm" onClick={chat.connect}>
                      Connect your AI
                    </Button>
                    {safariUrl ? (
                      <ExternalLink href={safariUrl}>
                        Open in Safari
                      </ExternalLink>
                    ) : null}
                  </div>
                  <ScriptedOffer />
                </div>
              </MessageScrollerItem>
            ) : null}
            {error && !waiting ? (
              <MessageScrollerItem messageId="error">
                <AnswerTrouble chat={chat} error={error} />
              </MessageScrollerItem>
            ) : null}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
};
