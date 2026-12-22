import type {FC} from 'react';

import {Button} from '#/components/ui/button';
import {useAssistant} from '#/features/assistant/views/assistant-provider';

type AskButtonProps = Readonly<{question: string; children: string}>;

export const AskButton: FC<AskButtonProps> = ({question, children}) => {
  const {ask} = useAssistant();

  return (
    <Button variant="outline" onClick={() => ask(question)}>
      {children}
    </Button>
  );
};
