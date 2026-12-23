import {linkOptions} from '@tanstack/react-router';

import {RESERVE_QUESTION} from '#/features/assistant/data/reserve-question';
import {askHash} from '#/features/assistant/utils/ask-link';
import {KIT_FOR_TWO} from '#/features/second-approval/data/class-kit';

type StepWords = Readonly<{
  title: string;
  /** What to press. One sentence. */
  how: string;
  /** Why it is worth a look. One sentence. */
  why: string;
  /** What it takes, and what works without an AI. */
  needs: string;
  /** On the button that leads there from another page. */
  open: string;
}>;

/** The way through the demo, the strongest proof first. */
export const TOUR_STEPS = [
  {
    title: 'Ask the assistant to reserve something',
    how: 'Ask the assistant for a compass, then confirm with your passkey.',
    why: 'AI Connect holds the AI’s call until you do.',
    needs:
      'About 3 requests and your passkey. That can be all 3 free answers. Without an AI, a script can stand in.',
    open: 'Ask the assistant',
    link: linkOptions({
      to: '/instruments/$slug',
      params: {slug: 'night-compass'},
      hash: askHash(RESERVE_QUESTION),
    }),
  },
  {
    title: 'Attack the approvals',
    how: 'Press Swap the cargo.',
    why: 'An approval from AI Connect is good for one kit only.',
    needs: 'Your passkey, and no AI.',
    open: 'Open Rob us',
    link: linkOptions({to: '/rob-the-shop', search: {attack: 'swapped'}}),
  },
  {
    title: 'Let your AI plan a kit',
    how: 'Press Plan my kit.',
    why: 'The bill below the kit says who paid, never Meridian.',
    needs:
      'Up to 9 requests on your own AI, or up to 3 free answers, so those cover this step or the first. Without an AI, a script can stand in, with an example in place of the bill.',
    open: 'Open the planner',
    link: linkOptions({to: '/planner'}),
  },
] as const satisfies ReadonlyArray<StepWords & {link: unknown}>;

type MoreWords = Readonly<{title: string; text: string}>;

/** For visitors with more time, in one line each. */
export const MORE_TO_SEE = [
  {
    title: 'Fool your own AI',
    text: 'Hide an order in a guide, and see whether your AI obeys. Up to 3 requests.',
    link: linkOptions({to: '/rob-the-shop', search: {attack: 'bottle'}}),
  },
  {
    title: 'Reserve with a second person',
    text: 'A kit above $500 also needs someone on a phone. Alone, rehearse both sides.',
    link: linkOptions({to: '/reservations', hash: KIT_FOR_TWO}),
  },
  {
    title: 'Play the game',
    text: 'Pack a kit against your AI, and a past night tests both.',
    link: linkOptions({to: '/'}),
  },
  {
    title: 'Look under the hood',
    text: 'Every request, tool call and passkey of your visit, with its time.',
    link: linkOptions({to: '/under-the-hood'}),
  },
] as const satisfies ReadonlyArray<MoreWords & {link: unknown}>;
