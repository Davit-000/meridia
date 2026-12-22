import type {FC} from 'react';

import {useSyncExternalStore} from 'react';
import {TheaterIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from '#/components/ui/item';
import {
  isScripted,
  setScripted,
} from '#/features/scripted-demo/utils/scripted-mode';

const never = () => () => {};

export const useIsScripted = () =>
  useSyncExternalStore(never, isScripted, () => false);

/** Says on every page that no model is answering, while that is so. */
export const ScriptedNotice: FC = () =>
  useIsScripted() ? (
    <aside
      aria-label="Scripted demo"
      className="fixed bottom-4 left-4 z-10 rounded-lg bg-card"
    >
      <Item variant="outline" size="sm">
        <ItemMedia>
          <TheaterIcon />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>Scripted demo, not an AI model</ItemTitle>
        </ItemContent>
        <ItemActions>
          <Button
            variant="link"
            className="h-auto p-0"
            onClick={() => setScripted(false)}
          >
            Leave the demo
          </Button>
        </ItemActions>
      </Item>
    </aside>
  ) : null;
