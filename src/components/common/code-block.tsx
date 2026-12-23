import type {FC} from 'react';

import {cn} from '#/utils/cn';

type CodeBlockProps = Readonly<{
  /** Names the block for a screen reader. It can be scrolled by keyboard. */
  label: string;
  /** Shows all of it, where it is short and there to be read. */
  whole?: boolean;
  children: string;
}>;

/** Text from a machine, as it is. */
export const CodeBlock: FC<CodeBlockProps> = ({
  label,
  whole = false,
  children,
}) => (
  <pre
    data-slot="code-block"
    role="region"
    aria-label={label}
    tabIndex={0}
    className={cn(
      'overflow-auto rounded-md bg-muted p-4 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap',
      !whole && 'max-h-80',
    )}
  >
    {children}
  </pre>
);
