import type {FC} from 'react';

import {ExternalLink} from '#/components/common/external-link';
import {SectionCard} from '#/components/common/section-card';
import {Badge} from '#/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';
import {AI_CONNECT_USES} from '#/features/inspector/data/ai-connect-uses';
import {sourceUrl} from '#/utils/source-code';

export const AiConnectUsesCard: FC = () => (
  <SectionCard title="Where AI Connect is used">
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Part</TableHead>
          <TableHead>What it does</TableHead>
          <TableHead>API</TableHead>
          <TableHead>Source</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {AI_CONNECT_USES.map(({part, does, api, file}) => (
          <TableRow key={part}>
            <TableCell className="font-medium">{part}</TableCell>
            <TableCell className="min-w-72 whitespace-normal">{does}</TableCell>
            <TableCell className="min-w-48">
              <div className="flex flex-wrap gap-1">
                {api.split(', ').map((name) => (
                  <Badge key={name} variant="outline">
                    {name}
                  </Badge>
                ))}
              </div>
            </TableCell>
            <TableCell>
              <ExternalLink href={sourceUrl(file)}>
                {file.split('/').at(-1)}
              </ExternalLink>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </SectionCard>
);
