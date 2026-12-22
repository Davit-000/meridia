import type {PreparedAttachment} from '@tensorpass/aiconnect-react';
import type {FC} from 'react';

import {Text} from '#/components/common/text';
import {Bubble, BubbleContent} from '#/components/ui/bubble';
import {Message, MessageContent} from '#/components/ui/message';
import {AttachmentGroup} from '#/components/ui/attachment';
import {FileChip} from '#/features/assistant/views/file-chip';

type QuestionMessageProps = Readonly<{
  text: string;
  attachments?: ReadonlyArray<PreparedAttachment>;
  /** Images and pages left out, since the model does not read them. */
  unread?: number;
}>;

export const QuestionMessage: FC<QuestionMessageProps> = ({
  text,
  attachments = [],
  unread = 0,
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
      {unread > 0 ? (
        <Text variant="small">
          Your AI does not read images, so it did not get{' '}
          {unread === 1 ? 'one image or page' : `${unread} images or pages`}.
        </Text>
      ) : null}
    </MessageContent>
  </Message>
);
