import type {FC} from 'react';

import {FileIcon, XIcon} from 'lucide-react';

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentMedia,
  AttachmentTitle,
} from '#/components/ui/attachment';

type FileChipProps = Readonly<{
  name: string;
  reading?: boolean;
  onRemove?: () => void;
}>;

export const FileChip: FC<FileChipProps> = ({
  name,
  reading = false,
  onRemove,
}) => (
  <Attachment size="xs" state={reading ? 'processing' : 'done'}>
    <AttachmentMedia>
      <FileIcon />
    </AttachmentMedia>
    <AttachmentContent>
      <AttachmentTitle>{name}</AttachmentTitle>
    </AttachmentContent>
    {onRemove ? (
      <AttachmentActions>
        <AttachmentAction aria-label={`Remove ${name}`} onClick={onRemove}>
          <XIcon />
        </AttachmentAction>
      </AttachmentActions>
    ) : null}
  </Attachment>
);
