import type {FC} from 'react';
import type {TraceEntry} from '#/integrations/ai-connect/trace';

import {useState} from 'react';
import {useSelector} from '@tanstack/react-store';

import {SectionCard} from '#/components/common/section-card';
import {useReveal} from '#/hooks/use-reveal';
import {Badge} from '#/components/ui/badge';
import {Button} from '#/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {EXAMPLE_ACTIVITY} from '#/features/inspector/data/example-activity';
import {clearTrace, traceAtom} from '#/integrations/ai-connect/trace';

const tokensOf = ({usage}: TraceEntry) =>
  usage ? `${usage.inputTokens} in, ${usage.outputTokens} out` : null;

const ENDED = {done: '', failed: 'Failed, ', refused: 'Refused, '} as const;

const timeOf = ({status, ms}: TraceEntry) =>
  status === 'running' ? (
    <Badge variant="secondary">Running</Badge>
  ) : (
    <Badge variant={status === 'done' ? 'outline' : 'destructive'}>
      {ENDED[status]}
      {ms} ms
    </Badge>
  );

type ActivityTableProps = Readonly<{
  entries: ReadonlyArray<TraceEntry>;
  /** How many of the oldest entries to show. The others keep their room. */
  shown?: number;
}>;

const ActivityTable: FC<ActivityTableProps> = ({
  entries,
  shown = entries.length,
}) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Part</TableHead>
        <TableHead>Step</TableHead>
        <TableHead>Detail</TableHead>
        <TableHead>Tokens</TableHead>
        <TableHead>Time</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {entries.map((entry, index) => (
        <TableRow
          key={entry.id}
          data-waiting={index < entries.length - shown || undefined}
          className="transition-opacity duration-300 data-waiting:opacity-0"
        >
          <TableCell>{entry.surface}</TableCell>
          <TableCell>{entry.name}</TableCell>
          <TableCell className="min-w-64 whitespace-normal wrap-anywhere">
            {entry.detail}
          </TableCell>
          <TableCell>{tokensOf(entry)}</TableCell>
          <TableCell>{timeOf(entry)}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

const ExampleActivity: FC = () => (
  <ActivityTable
    entries={EXAMPLE_ACTIVITY}
    shown={useReveal(EXAMPLE_ACTIVITY.length, 350)}
  />
);

/** What AI Connect did in this tab. Until it did something, an example. */
export const ActivityCard: FC = () => {
  const entries = useSelector(traceAtom);
  const [replay, setReplay] = useState(0);

  return entries.length > 0 ? (
    <SectionCard
      title="Activity in this tab"
      description="The assistant keeps its model requests to itself, so only its tool calls and approvals show here."
      action={
        <Button variant="outline" size="sm" onClick={clearTrace}>
          Clear
        </Button>
      }
    >
      <ActivityTable entries={entries} />
    </SectionCard>
  ) : (
    <SectionCard
      title="Example of the activity in a tab"
      description={
        <>
          <Badge variant="secondary">Example, not yours</Badge> Recorded with
          the scripted demo: a kit for the Seven Sisters, planned with the
          forecast of that day, then its reservation. Your own activity takes
          its place as soon as you plan a kit or ask something.
        </>
      }
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => setReplay(replay + 1)}
        >
          Play again
        </Button>
      }
    >
      <ExampleActivity key={replay} />
    </SectionCard>
  );
};
