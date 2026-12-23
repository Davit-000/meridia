import type {FC} from 'react';

import {TheaterIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from '#/components/ui/item';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {setScripted} from '#/features/scripted-demo/utils/scripted-mode';

/** Says on every page that no model is answering, while that is so. */
export const ScriptedNotice: FC = () =>
  useIsScripted() ? (
    <aside
      aria-label="Scripted demo"
      className="fixed bottom-2 left-2 z-10 rounded-lg bg-card sm:bottom-4 sm:left-4"
    >
      {/* One line on a phone, where it lies over the page. */}
      <Item variant="outline" size="sm" className="px-3 py-2 sm:px-4 sm:py-3">
        <ItemMedia className="hidden sm:flex">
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
