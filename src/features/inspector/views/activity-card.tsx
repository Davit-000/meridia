import type {FC} from 'react';
import type {TraceEntry} from '#/integrations/ai-connect/trace';

import {ActivityIcon} from 'lucide-react';
import {useSelector} from '@tanstack/react-store';

import {SectionCard} from '#/components/common/section-card';
import {Badge} from '#/components/ui/badge';
import {Button} from '#/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {clearTrace, traceAtom} from '#/integrations/ai-connect/trace';

const tokensOf = ({usage}: TraceEntry) =>
  usage ? `${usage.inputTokens} in, ${usage.outputTokens} out` : null;

const timeOf = ({status, ms}: TraceEntry) =>
  status === 'running' ? (
    <Badge variant="secondary">Running</Badge>
  ) : (
    <Badge variant={status === 'failed' ? 'destructive' : 'outline'}>
      {status === 'failed' ? `Failed, ${ms} ms` : `${ms} ms`}
    </Badge>
  );

export const ActivityCard: FC = () => {
  const entries = useSelector(traceAtom);

  return (
    <SectionCard
      title="Activity in this tab"
      description="The assistant keeps its model requests to itself, so only its tool calls and approvals show here."
      action={
        entries.length > 0 ? (
          <Button variant="outline" size="sm" onClick={clearTrace}>
            Clear
          </Button>
        ) : null
      }
    >
      {entries.length > 0 ? (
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
            {entries.map((entry) => (
              <TableRow key={entry.id}>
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
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ActivityIcon />
            </EmptyMedia>
            <EmptyTitle>Nothing yet</EmptyTitle>
            <EmptyDescription>
              Ask the assistant, use the finder or plan a kit, then come back
              here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </SectionCard>
  );
};
