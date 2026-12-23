import type {DefenceId} from '#/features/raid/data/defences';

import {z} from 'zod';

import {ToolResults} from '#/features/shop-tools/schemas/tool-schemas';

type Reserved = z.infer<typeof ToolResults.reserveKit>['reservation'];

/** What came of one call. The words are always the server's own. */
export type Answer = Readonly<
  | {kind: 'stopped'; at: DefenceId; words: string}
  | {kind: 'through'; words: string; reservation: Reserved}
  /** The call was not judged, such as when the server asks to wait. */
  | {kind: 'unclear'; words: string}
>;

const ReplySchema = z.object({
  error: z.object({message: z.string()}).optional(),
  result: z
    .object({
      isError: z.boolean().optional(),
      content: z.array(z.object({text: z.string()})).min(1),
      structuredContent: z.unknown().optional(),
    })
    .optional(),
});

/** Which check gives which reason, in `verifyApprovalToken` of AI Connect. */
const REASONS: Readonly<Record<string, DefenceId>> = {
  malformed: 'seal',
  signature: 'seal',
  expired: 'seal',
  tool: 'cargo',
  visitor: 'cargo',
  arguments: 'cargo',
  replayed: 'ledger',
};

const defenceBehind = (words: string): DefenceId | undefined => {
  const reason = /approval was refused \((\w+)\)/.exec(words)?.[1];
  if (reason) return REASONS[reason];
  if (words.includes('confirm this with a passkey')) return 'approval';
  if (words.startsWith('Input validation error')) return 'approval';
  if (/^Tool \w+ not found$/.test(words)) return 'visitor';
  return undefined;
};

/**
 * Reads the server's reply to a call of `reserve_kit`. Only a refusal that is
 * known counts as a stop, so a server that is down never looks like a defence.
 */
export const readAnswer = (body: unknown): Answer => {
  const reply = ReplySchema.safeParse(body).data;
  const {error, result} = reply ?? {};
  const words = error?.message ?? result?.content[0]?.text;
  if (words === undefined) {
    const said = typeof body === 'string' ? body.trim().slice(0, 200) : '';
    return {
      kind: 'unclear',
      words: said || 'The shop gave no answer that can be read.',
    };
  }
  if (error || result?.isError) {
    const at = defenceBehind(words);
    return at ? {kind: 'stopped', at, words} : {kind: 'unclear', words};
  }
  const made = ToolResults.reserveKit.safeParse(result?.structuredContent).data;
  return made
    ? {kind: 'through', words, reservation: made.reservation}
    : {kind: 'unclear', words};
};
