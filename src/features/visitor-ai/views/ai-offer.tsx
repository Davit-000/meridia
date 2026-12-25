import type {FC} from 'react';

import {GiftIcon} from 'lucide-react';
import {useAiConnect} from '@tensorpass/aiconnect-react';

import {Text} from '#/components/common/text';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '#/components/ui/item';
import {freeOffer} from '#/features/visitor-ai/utils/free-offer';
import {ScriptedOffer} from '#/features/scripted-demo/views/scripted-offer';

type AiOfferProps = Readonly<{
  /** The most free answers that what stands beside the offer can take. */
  answers?: number;
  /** What one of them is called. */
  task?: string;
  /** Without a frame, where there is little room. */
  compact?: boolean;
  /** Leaves the script out, where fixed rules are offered in another way. */
  withScript?: boolean;
}>;

/** How a visitor with no AI connected can go on: free answers, then the script. */
export const AiOffer: FC<AiOfferProps> = ({
  answers = 1,
  task,
  compact = false,
  withScript = true,
}) => {
  const {state} = useAiConnect();
  const free = state.status === 'noWallet' ? state.free : undefined;
  const offer = free && freeOffer(free, answers, task);

  return (
    <div className="flex flex-col gap-3 empty:hidden">
      {offer && compact ? (
        <Text variant="small">
          {offer.title}. {offer.description}
        </Text>
      ) : null}
      {offer && !compact ? (
        <Item variant="muted" size="sm" className="items-start text-left">
          <ItemMedia variant="icon">
            <GiftIcon />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{offer.title}</ItemTitle>
            <ItemDescription className="line-clamp-none">
              {offer.description}
            </ItemDescription>
          </ItemContent>
        </Item>
      ) : null}
      {withScript ? (
        <ScriptedOffer lead={offer ? 'Or with no AI at all:' : undefined} />
      ) : null}
    </div>
  );
};
