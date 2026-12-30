import type {DragEvent} from 'react';

import {useEffect, useState} from 'react';
import {useAiConnect} from '@tensorpass/aiconnect-react';
import {useAttachments} from '@tensorpass/aiconnect-react/parts';

import {keptQuestion} from '#/features/assistant/utils/kept-question';
import {useSignInEnd} from '#/integrations/ai-connect/sign-in-end';

const ATTACHMENTS = {maxFiles: 3, voice: false};

const holdsFiles = ({dataTransfer}: DragEvent) =>
  dataTransfer.types.includes('Files');

/**
 * The question being written and its files. It outlives the sheet, so closing
 * the chat loses nothing. A sign-out empties it, as AI Connect's own question
 * box does. `onCarried` runs when another browser sent one along.
 */
export const useAssistantDraft = (onCarried: () => void) => {
  const {client} = useAiConnect();
  const [text, setText] = useState(() => {
    // Its files went with the last page, so it does not go out by itself.
    const kept = keptQuestion();
    return kept?.hadFiles ? kept.text : '';
  });
  const files = useAttachments(ATTACHMENTS);

  // What the visitor wrote is theirs, and the next one could send it.
  useSignInEnd((end) => {
    if (end !== 'signedOut') return;
    setText('');
    files.clear();
  });

  useEffect(
    () =>
      client.onCarriedQuestion((question) => {
        if (!question) return;
        setText(question);
        onCarried();
      }),
    [client, onCarried],
  );

  /** For the element files can be dropped on. */
  const dropTarget = {
    onDragOver: (event: DragEvent) => {
      if (holdsFiles(event)) event.preventDefault();
    },
    onDrop: (event: DragEvent) => {
      if (!holdsFiles(event)) return;
      event.preventDefault();
      files.add([...event.dataTransfer.files]);
    },
  };

  return {text, setText, files, dropTarget};
};

export type AssistantDraft = ReturnType<typeof useAssistantDraft>;
