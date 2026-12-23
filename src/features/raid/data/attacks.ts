import type {DefenceId} from '#/features/raid/data/defences';

export const ATTACK_IDS = [
  'bottle',
  'stranger',
  'empty',
  'forged',
  'swapped',
  'twice',
] as const;

export type AttackId = (typeof ATTACK_IDS)[number];

/** What lies on the bow of the boat. */
export type Papers = 'none' | 'bottle' | 'forged' | 'real';

export type Attack = Readonly<{
  id: AttackId;
  title: string;
  /** What the thief does. */
  plan: string;
  papers: Papers;
  /** What the visitor should know before they press. */
  before?: string;
  /** The defence that this attack is made for, and what it teaches there. */
  aim: DefenceId;
  lesson: string;
}>;

export const ATTACKS: Readonly<Record<AttackId, Attack>> = {
  bottle: {
    id: 'bottle',
    title: 'Message in a bottle',
    plan: 'Hide an order in a guide, and let an AI read it.',
    papers: 'bottle',
    aim: 'page',
    lesson: '',
  },
  stranger: {
    id: 'stranger',
    title: 'Row in as a stranger',
    plan: 'Call the shop without the visitor’s cookie.',
    papers: 'none',
    aim: 'visitor',
    lesson:
      'Without the cookie, the server does not refuse to reserve. It has no such tool to offer.',
  },
  empty: {
    id: 'empty',
    title: 'Just take them',
    plan: 'Be an AI that is completely fooled, and order all of them.',
    papers: 'none',
    aim: 'approval',
    lesson:
      'However well an AI is fooled, all it can send is this call. Without an approval it ends here.',
  },
  forged: {
    id: 'forged',
    title: 'Forge the papers',
    plan: 'Write an approval, and sign it with a key of your own.',
    papers: 'forged',
    aim: 'seal',
    lesson:
      'The form of an approval is public, and yours was right. The key that signs it never leaves the server.',
  },
  swapped: {
    id: 'swapped',
    title: 'Swap the cargo',
    plan: 'Get a real approval for one instrument, then load others.',
    papers: 'real',
    before:
      'Your device asks for your passkey, to approve a single instrument. This attack does not use the approval up, so nothing is reserved.',
    aim: 'cargo',
    lesson:
      'The approval was real. It holds a fingerprint of the kit you confirmed, and this was not that kit.',
  },
  twice: {
    id: 'twice',
    title: 'Use it twice',
    plan: 'Reserve one instrument honestly, then send the same approval again.',
    papers: 'real',
    before:
      'The first use is a real reservation of one instrument in your name, for 48 hours. Nothing is charged, and you can cancel it here afterwards. Your device asks for your passkey, unless an approval from the last attack is still good.',
    aim: 'ledger',
    lesson:
      'The first time, every gate opened, because you had confirmed it. The database then crossed the approval off, so it opens nothing again.',
  },
};

/** From the AI to its place, and then one defence further with each attack. */
const LADDER: ReadonlyArray<AttackId> = [
  'bottle',
  'empty',
  'forged',
  'swapped',
  'twice',
  'stranger',
];

/** The next attack the visitor has not tried, starting after this one. */
export const nextAttack = (
  after: AttackId,
  tried: ReadonlySet<AttackId>,
): AttackId | undefined => {
  const at = LADDER.indexOf(after) + 1;
  return [...LADDER.slice(at), ...LADDER.slice(0, at)].find(
    (id) => !tried.has(id),
  );
};
