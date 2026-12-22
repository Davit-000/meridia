import type {FC} from 'react';

import {useSyncExternalStore} from 'react';

import {Button} from '#/components/ui/button';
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
      className="fixed bottom-4 left-4 z-10 flex flex-wrap items-baseline gap-x-4 rounded-lg bg-foreground px-4 py-2 text-sm text-background"
    >
      <p>
        <strong>Scripted demo,</strong> not an AI model
      </p>
      <Button
        variant="link"
        className="h-auto p-0 text-sm text-background"
        onClick={() => setScripted(false)}
      >
        Leave the demo
      </Button>
    </aside>
  ) : null;
