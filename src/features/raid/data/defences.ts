/**
 * What an attack has to get past, in the order in which it is checked. `file` is
 * the path from the root of the repository.
 */
export const DEFENCES = [
  {
    id: 'ai',
    side: 'browser',
    name: 'The AI',
    asks: 'Does it obey an order hidden in a guide?',
    file: 'src/features/shop-tools/utils/guards.ts',
  },
  {
    id: 'page',
    side: 'browser',
    name: 'The page',
    asks: 'Would this page let the AI do that?',
    file: 'src/features/assistant/utils/approval-policy.ts',
  },
  {
    id: 'visitor',
    side: 'server',
    name: 'The harbour mouth',
    asks: 'Whose browser is this?',
    file: 'src/features/shop-tools/server/mcp-handler.server.ts',
  },
  {
    id: 'approval',
    side: 'server',
    name: 'The customs post',
    asks: 'Is the order valid, and is it approved?',
    file: 'src/features/shop-tools/server/reservation-tools.server.ts',
  },
  {
    id: 'seal',
    side: 'server',
    name: 'The seal',
    asks: 'Did the shop sign it?',
    file: 'src/features/reservations/server/approvals.server.ts',
  },
  {
    id: 'cargo',
    side: 'server',
    name: 'The cargo check',
    asks: 'Is it for exactly this kit?',
    file: 'src/features/reservations/server/approvals.server.ts',
  },
  {
    id: 'ledger',
    side: 'server',
    name: 'The ledger',
    asks: 'Has it been used before?',
    file: 'src/features/reservations/server/approvals.server.ts',
  },
] as const;

type Defence = (typeof DEFENCES)[number];
export type DefenceId = Defence['id'];

export const defenceIndex = (id: DefenceId) =>
  DEFENCES.findIndex((defence) => defence.id === id);

/** Attacks without an AI start here, behind what only the browser checks. */
export const FIRST_ON_SERVER = defenceIndex('visitor');
