import type {FC} from 'react';

type CodeBlockProps = Readonly<{
  /** Names the block for a screen reader. It can be scrolled by keyboard. */
  label: string;
  children: string;
}>;

/** Text from a machine, as it is. */
export const CodeBlock: FC<CodeBlockProps> = ({label, children}) => (
  <pre
    data-slot="code-block"
    role="region"
    aria-label={label}
    tabIndex={0}
    className="max-h-80 overflow-auto rounded-md bg-muted p-4 font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap"
  >
    {children}
  </pre>
);
