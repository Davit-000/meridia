import type {FC} from 'react';

import {TheaterIcon} from 'lucide-react';

import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {useIsScripted} from '#/features/scripted-demo/hooks/use-is-scripted';
import {setScripted} from '#/features/scripted-demo/utils/scripted-mode';

/**
 * Says on every page that no model is answering, while that is so. It is the
 * lower edge of the window, as high as `--notice`, so the page ends above it and
 * nothing is half hidden behind a box.
 */
export const ScriptedNotice: FC = () =>
  useIsScripted() ? (
    <aside
      aria-label="Scripted demo"
      className="fixed inset-x-0 bottom-0 z-30 flex h-(--notice) items-center gap-2 border-t bg-card px-4.5 md:px-10"
    >
      <TheaterIcon aria-hidden="true" className="size-4 shrink-0" />
      <Text className="truncate text-sm font-medium">
        Scripted demo, not an AI model
      </Text>
      <Button
        variant="link"
        className="h-auto p-0 text-sm"
        onClick={() => setScripted(false)}
      >
        Leave the demo
      </Button>
    </aside>
  ) : null;
