import {linkOptions} from '@tanstack/react-router';

import {KIT_FOR_TWO} from '#/features/second-approval/data/class-kit';

type StepWords = Readonly<{
  title: string;
  /** What to press, and what to look at. */
  look: string;
  /** What this step takes, and what stands in without an AI. */
  needs: string;
}>;

/** What is worth seeing in two minutes, in this order. */
export const QUICK_PATH = [
  {
    title: 'Attack the approvals',
    look: 'Try Just take them, Forge the papers and Swap the cargo. Each verdict says who stopped you, AI Connect or the shop.',
    needs: 'Needs no AI. The last one asks for your passkey.',
    link: linkOptions({to: '/rob-the-shop', search: {attack: 'empty'}}),
  },
  {
    title: 'Try to fool your own AI',
    look: 'Hide an order in a guide and let your AI read it. Below the verdict is the guide as AI Connect sealed it.',
    needs:
      'Up to 3 requests. Without an AI, a script can stand in, and it obeys the order.',
    link: linkOptions({to: '/rob-the-shop', search: {attack: 'bottle'}}),
  },
  {
    title: 'Reserve a kit that takes two people',
    look: 'Confirm with a passkey, then approve it on your phone. The laptop finishes by itself.',
    needs: 'Needs no AI. Without a phone, rehearse both sides.',
    link: linkOptions({to: '/reservations', hash: KIT_FOR_TWO}),
  },
  {
    title: 'See what just happened',
    look: 'The requests, tool calls and passkeys of these steps are listed here.',
    needs: 'Needs no AI.',
    link: linkOptions({to: '/under-the-hood'}),
  },
  {
    title: 'Play, if you have a few more minutes',
    look: 'Your AI packs a kit against yours, and a past night tests both. A bill afterwards shows who paid for the AI.',
    needs: 'Up to 2 requests. Without an AI, play against fixed rules.',
    link: linkOptions({to: '/'}),
  },
] satisfies ReadonlyArray<StepWords & {link: unknown}>;
