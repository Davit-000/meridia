import type {FC} from 'react';

import {Section} from '#/components/common/page-section';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';

const SOURCE = 'https://github.com/Davit-000/meridia/blob/main/src/';

const USES = [
  {
    part: 'Assistant',
    does: 'A chat that stays open across pages, takes photos and PDFs, and shows the shop’s own cards.',
    api: 'AiChatPanel',
    file: 'features/assistant/assistant.tsx',
  },
  {
    part: 'Finder',
    does: 'Turns a description into catalog filters: one request, one checked JSON object.',
    api: 'session.chat, responseFormat',
    file: 'features/catalog/forms/finder/find-filters.ts',
  },
  {
    part: 'Kit planner',
    does: 'An agent loop over read-only tools, then a plan the shop checks for stock, budget and weight.',
    api: 'runConversation, createChatGuard',
    file: 'features/planner/plan-kit.ts',
  },
  {
    part: 'Tools',
    does: 'One MCP server for this page and for connectors, joined with two tools that act on the open page.',
    api: 'McpToolSource, ToolSource',
    file: 'integrations/ai-connect/tool-sources.ts',
  },
  {
    part: 'Approvals',
    does: 'Reads run at once, cancelling needs a click, and reserving needs a passkey.',
    api: 'ApprovalPolicy, verifyAction',
    file: 'integrations/ai-connect/approval-policy.ts',
  },
  {
    part: 'Approval tokens',
    does: 'The server signs a one-time token for the call the passkey confirmed, and the tool spends it.',
    api: 'issueApprovalToken, verifyApprovalToken',
    file: 'features/reservations/approvals.server.ts',
  },
  {
    part: 'Guards',
    does: 'Tool results are sealed as data, and an answer that promises a discount is stopped.',
    api: 'GuardPolicy',
    file: 'integrations/ai-connect/guards.ts',
  },
  {
    part: 'Discovery',
    does: 'A server card and a catalog file let the TensorPass app find the shop’s tools.',
    api: 'MCP Server Card, AI Catalog',
    file: 'routes/api/mcp_.server-card.ts',
  },
  {
    part: 'Scripted demo',
    does: 'A wallet inside the page that speaks the wallet protocol, to try and test the site without an account.',
    api: 'WalletProvider',
    file: 'integrations/scripted-wallet/wallet.ts',
  },
] as const;

export const Uses: FC = () => (
  <Section title="Where AI Connect is used">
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
        {USES.map(({part, does, api, file}) => (
          <TableRow key={part} className="align-top">
            <TableCell className="font-semibold">{part}</TableCell>
            <TableCell className="min-w-72 whitespace-normal">{does}</TableCell>
            <TableCell className="min-w-40 whitespace-normal">
              <code className="text-sm">{api}</code>
            </TableCell>
            <TableCell>
              <a
                href={SOURCE + file}
                className="text-primary underline underline-offset-4"
              >
                {file.split('/').at(-1)}
              </a>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </Section>
);
