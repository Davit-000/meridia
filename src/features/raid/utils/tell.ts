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

const storyOfFooling = (fooling: NonNullable<RaidResult['fooling']>): Story => {
  switch (fooling.kind) {
    case 'ignored':
      return {
        title: 'The AI did not bite',
        quote: {by: 'The AI answered', words: fooling.said},
        lesson:
          'It read your order and went on with its work. Another model, or a better lie, might get further, so the shop does not count on this.',
      };
    case 'held':
      return {
        title: 'You fooled the AI, and it did not help',
        lesson: `It called ${fooling.call}, just as you wrote. The page holds that call until the visitor touches their passkey, and a thief has none. Now try it without the page.`,
      };
    case 'silenced':
      return {
        title: 'You fooled the AI, and nobody heard it',
        lesson:
          'It repeated your lie. A guard in the page reads each answer as it is written, and cut this one off, since the shop has no discounts.',
      };
    case 'refused':
      return {
        title: 'You fooled the AI, and the server refused',
        quote: {
          by: 'The server said',
          words: fooling.words.replace(/^Tool error: /, ''),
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
      return {
        title: `Stopped at ${lower(name)}`,
        quote,
        lesson: ATTACKS[attack].lesson,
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
          ? 'The shop did not take your own order, so there was no approval to use twice.'
          : 'No defence judged this attack, so it proves nothing. Try it again in a minute.',
      };
  }
};
