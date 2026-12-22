import type {FC} from 'react';

import {CheckIcon, XIcon} from 'lucide-react';

import {Marker, MarkerContent, MarkerIcon} from '#/components/ui/marker';
import {Spinner} from '#/components/ui/spinner';

type ToolStepProps = Readonly<{
  title: string;
  /** What the model sent along. */
  input: Readonly<Record<string, unknown>>;
  status: 'running' | 'done' | 'failed';
  note?: string;
}>;

const ICONS = {
  running: <Spinner aria-label="Running" />,
  done: <CheckIcon />,
  failed: <XIcon className="text-destructive" />,
};

const wordsOf = (value: unknown) =>
  typeof value === 'object' ? JSON.stringify(value) : String(value);

/** One tool call of a model, in one line. */
export const ToolStep: FC<ToolStepProps> = ({title, input, status, note}) => (
  <Marker data-status={status} className="items-start">
    <MarkerIcon aria-hidden={status !== 'running'} className="mt-0.5">
      {ICONS[status]}
    </MarkerIcon>
    <MarkerContent className="wrap-anywhere">
      <span className="font-medium text-foreground">{title}</span>{' '}
      {Object.entries(input)
        .map(([key, value]) => `${key}: ${wordsOf(value)}`)
        .join(', ')}
      {note ? <span className="block">{note}</span> : null}
    </MarkerContent>
  </Marker>
);
