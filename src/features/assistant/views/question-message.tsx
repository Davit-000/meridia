import type {PreparedAttachment} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {Bubble, BubbleContent} from '#/components/ui/bubble';
import {Message, MessageContent} from '#/components/ui/message';
import {AttachmentGroup} from '#/components/ui/attachment';
import {FileChip} from '#/features/assistant/views/file-chip';

type QuestionMessageProps = Readonly<{
  text: string;
  attachments?: ReadonlyArray<PreparedAttachment>;
}>;

export const QuestionMessage: FC<QuestionMessageProps> = ({
  text,
  attachments = [],
}) => (
  <Message align="end">
    <MessageContent>
      {attachments.length > 0 ? (
        <AttachmentGroup>
          {attachments.map(({name}, index) => (
            <FileChip key={index} name={name} />
          ))}
        </AttachmentGroup>
      ) : null}
      {text ? (
        <Bubble align="end" variant="secondary">
          <BubbleContent>
            <span className="sr-only">Your question: </span>
            {text}
          </BubbleContent>
        </Bubble>
      ) : null}
    </MessageContent>
  </Message>
);
