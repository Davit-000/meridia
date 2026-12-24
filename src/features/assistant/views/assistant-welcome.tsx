import type {FC} from 'react';

import {MessageCircleIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';
import {RESERVE_QUESTION} from '#/features/assistant/data/reserve-question';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';

const SUGGESTIONS = [
  'What should I carry on a windy ridge walk under $300?',
  'Compare instruments for a river survey',
  RESERVE_QUESTION,
];

type AssistantWelcomeProps = Readonly<{onAsk: (question: string) => void}>;

export const AssistantWelcome: FC<AssistantWelcomeProps> = ({onAsk}) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <MessageCircleIcon />
      </EmptyMedia>
      <EmptyTitle>What are you looking for?</EmptyTitle>
      <EmptyDescription>
        Ask about instruments, guides or your reservations. Answers use the
        shop’s live catalog.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      {SUGGESTIONS.map((suggestion) => (
        <Button
          key={suggestion}
          variant="outline"
          size="sm"
          className="h-auto w-full py-2 whitespace-normal"
          onClick={() => onAsk(suggestion)}
        >
          {suggestion}
        </Button>
      ))}
      <AiOffer />
    </EmptyContent>
  </Empty>
);
