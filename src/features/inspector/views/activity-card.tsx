import type {FC} from 'react';
import type {TraceEntry} from '#/integrations/ai-connect/trace';

import {useSyncExternalStore} from 'react';

import {Section} from '#/components/common/page-section';
import {Button} from '#/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {trace} from '#/integrations/ai-connect/trace';

const COLUMNS = ['Part', 'Step', 'Detail', 'Tokens', 'Time'];

const tokensOf = ({usage}: TraceEntry) =>
  usage ? `${usage.inputTokens} in, ${usage.outputTokens} out` : null;

export const Activity: FC = () => {
  const entries = useSyncExternalStore(
    trace.subscribe,
    trace.read,
    trace.readOnServer,
  );

  return (
    <Section
      title="Activity in this tab"
      aside={
        entries.length > 0 ? (
          <Button variant="link" className="h-auto p-0" onClick={trace.clear}>
            Clear
          </Button>
        ) : null
      }
    >
      {entries.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              {COLUMNS.map((name) => (
                <TableHead key={name}>{name}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow
                key={entry.id}
                data-status={entry.status}
                className="align-top data-[status=failed]:text-destructive"
              >
                <TableCell>{entry.surface}</TableCell>
                <TableCell>{entry.name}</TableCell>
                <TableCell className="min-w-64 whitespace-normal wrap-anywhere">
                  {entry.detail}
                </TableCell>
                <TableCell>{tokensOf(entry)}</TableCell>
                <TableCell>
                  {entry.ms === undefined ? 'Running' : `${entry.ms} ms`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="text-muted-foreground">
          Nothing yet. Ask the assistant, use the finder or plan a kit, then
          come back here.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        The assistant keeps its model requests to itself, so only its tool calls
        and approvals show here.
      </p>
    </Section>
  );
};
