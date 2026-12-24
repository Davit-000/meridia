import {useEffect, useRef} from 'react';
import {useLocation, useRouter} from '@tanstack/react-router';

import {questionIn} from '#/features/assistant/utils/ask-link';

/**
 * Hands over the question that a link has behind its #. The address loses it, so
 * that neither a reload nor the way back opens the assistant again.
 */
export const useLinkedQuestion = (onQuestion: (question: string) => void) => {
  const router = useRouter();
  const question = useLocation({select: ({hash}) => questionIn(hash)});
  const latest = useRef(onQuestion);
  useEffect(() => {
    latest.current = onQuestion;
  });

  useEffect(() => {
    if (!question) return;
    void router
      .navigate({
        to: '.',
        search: true,
        hash: '',
        replace: true,
        resetScroll: false,
      })
      // On a phone, each change of the address closes an open assistant.
      .then(() => latest.current(question));
  }, [question, router]);
};
