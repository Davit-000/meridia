import type {FC} from 'react';
import type {WaitingTask} from '#/integrations/ai-connect/waiting-task';

import {useEffect, useEffectEvent} from 'react';

import {Button} from '#/components/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from '#/components/ui/item';
import {isScripted} from '#/features/scripted-demo/utils/scripted-mode';

type LeftTaskProps = Readonly<{
  /** The task that waited when the page was left: see `useVisitorAi`. */
  left: WaitingTask | undefined;
  /** What the visitor had asked for, in a sentence. */
  children: string;
  onGoOn: (task: WaitingTask) => void;
}>;

/**
 * Goes on with what the visitor asked for before the page loaded again. The
 * script costs nothing, so it starts by itself. An account is asked for only
 * after a press.
 */
export const LeftTask: FC<LeftTaskProps> = ({left, children, onGoOn}) => {
  const goOn = useEffectEvent((task: WaitingTask) => onGoOn(task));
  useEffect(() => {
    if (left && isScripted()) goOn(left);
  }, [left]);

  return left && !isScripted() ? (
    <Item variant="muted" size="sm" role="status">
      <ItemContent>
        <ItemTitle>Your AI is connected</ItemTitle>
        <ItemDescription className="line-clamp-none">
          {children}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button type="button" size="sm" onClick={() => onGoOn(left)}>
          Go on
        </Button>
      </ItemActions>
    </Item>
  ) : null;
};
