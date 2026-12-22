import type {AssistantChat} from '#/features/assistant/hooks/use-assistant-chat';
import type {FC, KeyboardEvent, RefObject} from 'react';

import {useRef, useState} from 'react';
import {ArrowUpIcon, PaperclipIcon, SquareIcon} from 'lucide-react';
import {useAttachments} from '@tensorpass/aiconnect-react/parts';

import {ExternalLink} from '#/components/common/external-link';
import {Text} from '#/components/common/text';
import {AttachmentGroup} from '#/components/ui/attachment';
import {Input} from '#/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '#/components/ui/input-group';
import {SheetFooter} from '#/components/ui/sheet';
import {FileChip} from '#/features/assistant/views/file-chip';

const ATTACHMENTS = {maxFiles: 3, voice: false};

/** A phone's keyboard has no other way to start a new line. */
const typesOnGlass = () => window.matchMedia('(pointer: coarse)').matches;

type AssistantComposerProps = Readonly<{
  chat: AssistantChat;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
}>;

export const AssistantComposer: FC<AssistantComposerProps> = ({
  chat,
  fieldRef,
}) => {
  const [text, setText] = useState('');
  const files = useAttachments(ATTACHMENTS);
  const picker = useRef<HTMLInputElement>(null);
  const empty = !text.trim() && files.items.length === 0;
  const free = chat.free?.left;

  const submit = () => {
    if (empty || chat.busy || files.reading) return;
    chat.ask(text, files.ready);
    setText('');
    files.clear();
  };

  const submitOnEnter = (event: KeyboardEvent) => {
    const writing = event.shiftKey || event.nativeEvent.isComposing;
    if (event.key !== 'Enter' || writing || typesOnGlass()) return;
    event.preventDefault();
    submit();
  };

  return (
    <SheetFooter>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <InputGroup>
          {files.items.length > 0 ? (
            <InputGroupAddon align="block-start">
              <AttachmentGroup>
                {files.items.map(({id, name, prepared}) => (
                  <FileChip
                    key={id}
                    name={name}
                    reading={!prepared}
                    onRemove={() => files.remove(id)}
                  />
                ))}
              </AttachmentGroup>
            </InputGroupAddon>
          ) : null}
          <InputGroupTextarea
            ref={fieldRef}
            aria-label="Ask about an instrument"
            placeholder="Ask about an instrument"
            className="max-h-48"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={submitOnEnter}
            onPaste={(event) => {
              const pasted = [...event.clipboardData.files];
              if (pasted.length === 0) return;
              event.preventDefault();
              files.add(pasted);
            }}
          />
          <InputGroupAddon align="block-end">
            <Input
              ref={picker}
              type="file"
              multiple
              hidden
              onChange={({target}) => {
                files.add([...(target.files ?? [])]);
                // The same file can then be picked again.
                target.value = '';
              }}
            />
            <InputGroupButton
              size="icon-sm"
              aria-label="Attach files"
              onClick={() => picker.current?.click()}
            >
              <PaperclipIcon />
            </InputGroupButton>
            {chat.busy ? (
              <InputGroupButton
                variant="default"
                size="sm"
                className="ml-auto"
                onClick={() => void chat.stop()}
              >
                <SquareIcon data-icon="inline-start" />
                Stop
              </InputGroupButton>
            ) : (
              <InputGroupButton
                type="submit"
                variant="default"
                size="icon-sm"
                aria-label="Send"
                className="ml-auto"
                disabled={empty || files.reading}
              >
                <ArrowUpIcon />
              </InputGroupButton>
            )}
          </InputGroupAddon>
        </InputGroup>
      </form>
      {files.note ? (
        <Text role="alert" variant="small">
          {files.note}
        </Text>
      ) : null}
      <Text variant="small">
        {typeof free === 'number' ? `${free} free answers left. ` : null}
        AI features powered by{' '}
        <ExternalLink href="https://tensorpass.app">TensorPass</ExternalLink>
      </Text>
    </SheetFooter>
  );
};
