type MainUse = Readonly<{
  name: string;
  why: string;
  /** Its path from the root of the repository. */
  file: string;
}>;

/** The parts of AI Connect that carry the demo. Under the hood has them all. */
export const MAIN_USES: ReadonlyArray<MainUse> = [
  {
    name: 'The visitor’s own account',
    why: 'I wanted AI all over the shop without a model key or a bill for tokens.',
    file: 'src/integrations/ai-connect/ai-provider.tsx',
  },
  {
    name: 'Free answers',
    why: 'Someone who has connected nothing should still get a game or a plan.',
    file: 'src/integrations/ai-connect/connection-for.ts',
  },
  {
    name: 'runConversation with MCP tools',
    why: 'The planner shows each step on a map, with the same tools as the chat.',
    file: 'src/features/planner/utils/plan-kit.ts',
  },
  {
    name: 'Approvals with a passkey and a second person',
    why: 'A model can be talked into a call, so the yes comes from a person and the server checks it.',
    file: 'src/features/assistant/utils/approval-policy.ts',
  },
  {
    name: 'Guards',
    why: 'The shop has no discounts, so an answer that promises one is stopped.',
    file: 'src/features/shop-tools/utils/guards.ts',
  },
  {
    name: 'Discovery',
    why: 'A server card and an AI catalog say where the shop’s tools are.',
    file: 'src/routes/api/mcp_.server-card.ts',
  },
];
