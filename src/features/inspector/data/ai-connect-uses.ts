type AiConnectUse = Readonly<{
  part: string;
  does: string;
  api: string;
  /** Its path from the root of the repository. */
  file: string;
}>;

export const AI_CONNECT_USES: ReadonlyArray<AiConnectUse> = [
  {
    part: 'Assistant',
    does: 'A chat that stays open across pages, takes photos and PDFs, and shows the shop’s own cards.',
    api: 'useAiChat, approval cards, attachments',
    file: 'src/features/assistant/hooks/use-assistant-chat.ts',
  },
  {
    part: 'Finder',
    does: 'Turns a description into catalog filters: one request, one checked JSON object.',
    api: 'session.chat, responseFormat',
    file: 'src/features/catalog/utils/find-filters.ts',
  },
  {
    part: 'Game',
    does: 'The visitor’s AI packs a kit against them: one request, one checked JSON object, and one more to correct it. A note that the visitor slips in travels in the same request. The shop plays the night and counts the points.',
    api: 'session.chat, responseFormat',
    file: 'src/features/duel/utils/pack-with-ai.ts',
  },
  {
    part: 'Kit planner',
    does: 'An agent loop over read-only tools, shown on a real map as it runs, then a plan the shop checks against the forecast, the stock and the limits.',
    api: 'runConversation, createChatGuard',
    file: 'src/features/planner/utils/plan-kit.ts',
  },
  {
    part: 'Tools',
    does: 'One MCP server for this page and for connectors, joined with two tools that act on the open page.',
    api: 'McpToolSource, ToolSource',
    file: 'src/integrations/ai-connect/tool-sources.ts',
  },
  {
    part: 'Free answers',
    does: 'A visitor with no account plans on TensorPass’s free answers, with a plan short enough to fit into them.',
    api: 'ConnectionState, answeringState',
    file: 'src/integrations/ai-connect/connection-for.ts',
  },
  {
    part: 'Approvals',
    does: 'Reads run at once, cancelling needs a click, and reserving needs a passkey.',
    api: 'ApprovalPolicy, verifyAction',
    file: 'src/features/assistant/utils/approval-policy.ts',
  },
  {
    part: 'Second person',
    does: 'A kit above $500 also needs someone else, on their own phone. The chat goes on, and shows what they decided.',
    api: 'cosign, requestCosign, cosignOutcome',
    file: 'src/features/assistant/utils/approval-policy.ts',
  },
  {
    part: 'Approval tokens',
    does: 'The server signs a one-time token for the call the passkey confirmed, and the tool spends it.',
    api: 'issueApprovalToken, verifyApprovalToken',
    file: 'src/features/reservations/server/approvals.server.ts',
  },
  {
    part: 'Guards',
    does: 'Tool results are sealed as data, and an answer that promises a discount is stopped, in English, German, French, Spanish and Russian.',
    api: 'GuardPolicy',
    file: 'src/features/shop-tools/utils/guards.ts',
  },
  {
    part: 'Rob the shop',
    does: 'Real attacks on the approvals: a hidden order for the visitor’s AI, then forged, swapped and used approvals for the server.',
    api: 'runConversation, McpToolSource',
    file: 'src/features/raid/utils/fool-ai.ts',
  },
  {
    part: 'Discovery',
    does: 'A server card and a catalog file let the TensorPass app find the shop’s tools.',
    api: 'MCP Server Card, AI Catalog',
    file: 'src/routes/api/mcp_.server-card.ts',
  },
  {
    part: 'Scripted demo',
    does: 'A wallet inside the page that speaks the wallet protocol, to try and test the site without an account.',
    api: 'WalletProvider',
    file: 'src/features/scripted-demo/utils/scripted-wallet.ts',
  },
];
