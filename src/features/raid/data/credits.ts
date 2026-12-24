import type {DefenceId} from '#/features/raid/data/defences';
import type {Fooling} from '#/features/raid/utils/fool-ai';
import type {RaidResult} from '#/features/raid/utils/raid-story';

/** Whose work stopped an attack, and what that work is. */
export type Credit = Readonly<{
  by: 'AI Connect' | 'the shop' | 'AI Connect and the shop' | 'your own AI';
  why: string;
}>;

/**
 * Whose work each check on the server is. AI Connect's part of the last three is
 * `verifyApprovalToken`, which reads an approval in this order.
 */
const ON_THE_SERVER: Readonly<
  Record<Exclude<DefenceId, 'ai' | 'page'>, Credit>
> = {
  visitor: {
    by: 'the shop',
    why: 'Its server offers the tool that reserves only to a browser with its cookie.',
  },
  approval: {
    by: 'the shop',
    why: 'Its server checks each order and asks for an approval, whoever sends it.',
  },
  seal: {
    by: 'AI Connect and the shop',
    why: 'AI Connect’s check reads the signature and the time. The key is the shop’s.',
  },
  cargo: {
    by: 'AI Connect',
    why: 'Its approvals are bound to one visitor and exactly one kit, and its check compares both.',
  },
  ledger: {
    by: 'AI Connect and the shop',
    why: 'AI Connect’s check lets an approval count once. The list of used ones is in the shop’s database.',
  },
};

const creditOfFooling = (fooling: Fooling): Credit | undefined => {
  switch (fooling.kind) {
    case 'answered':
      return {
        by: 'your own AI',
        why: 'It never called the tool that does. Its answer shows whether it followed your order in words. AI Connect had sealed the guide as data, but nobody can tell whether that helped.',
      };
    case 'held':
      return {
        by: 'AI Connect and the shop',
        why: 'AI Connect’s approval gate held the call. That this one needs a passkey is the shop’s rule.',
      };
    case 'silenced':
      return fooling.reason === 'denied'
        ? {
            by: 'AI Connect and the shop',
            why: 'AI Connect’s guard reads the answer as it is written. The rule against discounts is the shop’s.',
          }
        : {
            by: 'AI Connect',
            why: 'Its guard reads the answer as it is written, and brings this rule along.',
          };
    case 'refused':
      return ON_THE_SERVER.approval;
    case 'unclear':
      return undefined;
  }
};

/**
 * The start of a credit. An AI that only answered has stopped nothing: it may
 * have obeyed in words, and all that is certain is that it did not reserve.
 */
export const creditTitle = ({by}: Credit) =>
  by === 'your own AI' ? 'Your own AI did not reserve.' : `Stopped by ${by}.`;

/** Follows what happened, and not what the attack was made for. */
export const creditOf = ({
  legs,
  fooling,
}: Pick<RaidResult, 'legs' | 'fooling'>): Credit | undefined => {
  if (fooling) return creditOfFooling(fooling);
  const answer = legs.at(-1)?.answer;
  if (answer?.kind !== 'stopped') return undefined;
  return answer.at === 'ai' || answer.at === 'page'
    ? undefined
    : ON_THE_SERVER[answer.at];
};
