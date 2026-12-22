import type {AssistantChat} from '#/features/assistant/hooks/use-assistant-chat';
import type {FC} from 'react';

import {useEffect} from 'react';
import {useAiConnect} from '@tensorpass/aiconnect-react';

import {ErrorAlert} from '#/components/common/error-alert';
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
import {
  AssistantTurn,
  loadAnswerText,
} from '#/features/assistant/views/assistant-turn';
import {AssistantWelcome} from '#/features/assistant/views/assistant-welcome';
import {QuestionMessage} from '#/features/assistant/views/question-message';

type AssistantConversationProps = Readonly<{chat: AssistantChat}>;

export const AssistantConversation: FC<AssistantConversationProps> = ({
  chat,
}) => {
  const {openPicker} = useAiConnect();
  const {turns, busy, waiting, error, retry} = chat;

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
                  <div>
                    <Button size="sm" onClick={openPicker}>
                      Connect your AI
                    </Button>
                  </div>
                </div>
              </MessageScrollerItem>
            ) : null}
            {error ? (
              <MessageScrollerItem messageId="error">
                <div className="flex flex-col items-start gap-3">
                  <ErrorAlert>{error}</ErrorAlert>
                  {retry ? (
                    <Button variant="outline" size="sm" onClick={retry}>
                      Try again
                    </Button>
                  ) : null}
                </div>
              </MessageScrollerItem>
            ) : null}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
};
