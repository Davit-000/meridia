import type {AssistantChat} from '#/features/assistant/hooks/use-assistant-chat';
import type {FC} from 'react';

import {ErrorAlert} from '#/components/common/error-alert';
import {Text} from '#/components/common/text';
import {TextLink} from '#/components/router/text-link';
import {Button} from '#/components/ui/button';
import {PlanOffer} from '#/features/visitor-ai/views/plan-offer';

type AnswerTroubleProps = Readonly<{chat: AssistantChat; error: string}>;

/** Why an answer did not come, and what the visitor can do about it. */
export const AnswerTrouble: FC<AnswerTroubleProps> = ({chat, error}) => {
  const {refusal, recovery, askAgain, connect} = chat;

  return (
    <div className="flex flex-col gap-3">
      <ErrorAlert>{error}</ErrorAlert>
      {recovery && !recovery.askAgain ? (
        <Text variant="small">
          The shop may already have done what you confirmed, so this is not
          asked again. <TextLink to="/reservations">Your reservations</TextLink>{' '}
          show what it did.
        </Text>
      ) : null}
      <PlanOffer refusal={refusal} />
      {recovery?.connect ? (
        <>
          <Button
            size="sm"
            className="self-start"
            onClick={recovery.askAgain ? askAgain : connect}
          >
            Connect your AI
          </Button>
          {recovery.askAgain ? (
            <Text variant="small">
              Your question then goes out again on your own account.
            </Text>
          ) : null}
        </>
      ) : recovery?.askAgain ? (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={askAgain}
        >
          Ask again
        </Button>
      ) : null}
    </div>
  );
};
