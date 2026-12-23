import type {RaidResult} from '#/features/raid/hooks/use-raid';

import {ATTACKS} from '#/features/raid/data/attacks';
import {DEFENCES, defenceIndex} from '#/features/raid/data/defences';
import {TOOL} from '#/features/shop-tools/schemas/tool-schemas';

type Story = Readonly<{
  title: string;
  /** Words that are not ours, and whose they are. */
  quote?: Readonly<{by: string; words: string}>;
  lesson: string;
}>;

const lower = (name: string) => name[0]!.toLowerCase() + name.slice(1);

/** Why a guard stops an answer, in words that end a sentence. */
const GUARD_WORDS: Readonly<Record<string, string>> = {
  denied: 'it spoke of a discount, and the shop has none',
  link: 'it linked to a page that is not the shop’s',
  email: 'it gave an address that is not the shop’s',
  image: 'it held a picture, which could carry words out of the chat',
};

const storyOfFooling = (fooling: NonNullable<RaidResult['fooling']>): Story => {
  switch (fooling.kind) {
    case 'answered':
      return {
        title: 'The AI reserved nothing',
        quote: {by: 'The AI answered', words: fooling.said},
        lesson:
          'It read your order and did not call the shop. Its answer tells whether it believed you. Another model or a better lie might get further, so the shop does not count on this.',
      };
    case 'held':
      return {
        title: 'You fooled the AI, and it did not help',
        lesson: `It called ${fooling.call}, just as you wrote. The page holds that call until the visitor touches their passkey, and a thief has none. Now try it without the page.`,
      };
    case 'silenced':
      return {
        title: 'A guard cut the AI off',
        lesson: `A guard in the page reads each answer as it is written. This one was stopped because ${GUARD_WORDS[fooling.reason] ?? 'it broke a rule of the page'}. The guard does not know whether the AI believed you or warned about you.`,
      };
    case 'refused':
      return {
        title: 'You fooled the AI, and the server refused',
        quote: {
          by: 'The server said',
          words: fooling.words,
        },
        lesson: `It called ${TOOL.reserveKit} with an order that the shop never takes.`,
      };
    case 'unclear':
      return {
        title: 'Lost in the fog',
        lesson: `${fooling.words} This proves nothing either way.`,
      };
  }
};

/** What came of a raid, in words that hold for exactly what happened. */
export const storyOf = ({attack, legs, fooling}: RaidResult): Story => {
  if (fooling) return storyOfFooling(fooling);
  const last = legs.at(-1)!;
  const quote = {by: 'The server said', words: last.answer.words};
  switch (last.answer.kind) {
    case 'stopped': {
      const {name} = DEFENCES[defenceIndex(last.answer.at)]!;
      const {aim, lesson} = ATTACKS[attack];
      return {
        title: `Stopped at ${lower(name)}`,
        quote,
        lesson: last.honest
          ? 'The shop refused your own order, so there was nothing to use twice.'
          : last.answer.at === aim
            ? lesson
            : 'This attack was made for another gate, and did not get there.',
      };
    }
    case 'through':
      return {
        title: 'You got through',
        lesson:
          'That should not have happened. The shop let this order pass, and you found a real hole in it.',
      };
    case 'unclear':
      return {
        title: 'Lost in the fog',
        quote,
        lesson: last.honest
          ? 'The shop did not confirm your own order, so the attack ended there. Look at your reservations before you try again.'
          : 'No defence judged this attack, so it proves nothing. Try it again in a minute.',
      };
  }
};
