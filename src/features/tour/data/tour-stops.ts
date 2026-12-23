import type {LinkProps} from '@tanstack/react-router';

import {KIT_FOR_TWO} from '#/features/second-approval/data/class-kit';

type TourStop = Readonly<{
  title: string;
  text: string;
  /** Where it happens, and the button that leads there from another page. */
  to: LinkProps['to'];
  hash?: string;
  open: string;
}>;

export const TOUR_STOPS: ReadonlyArray<TourStop> = [
  {
    title: 'Pack against an AI',
    text: 'Press Pack my kit and tap what you would take on a real path. Then an AI packs from the same list. Then comes a past night, the one of ten years that catches the most instruments. You see each one stop and what it costs. No AI decides who wins. Slip your AI a note to fool it, or send a friend the link and let them pack against you.',
    to: '/',
    open: 'Open the game',
  },
  {
    title: 'Reserve a kit with a passkey',
    text: 'Now without a game: press Plan my kit, and an AI packs for today while the map shows what the shop finds out. Then press Reserve this kit. Your device confirms it, and the server signs a token for that kit alone, good for one use. No AI can reserve without you, and nothing is charged.',
    to: '/planner',
    open: 'Open the planner',
  },
  {
    title: 'Ask a second person',
    text: 'A kit above $500 takes two people. Press Reserve it with someone and let them scan the code, or rehearse both sides here if you are alone.',
    to: '/reservations',
    hash: KIT_FOR_TWO,
    open: 'Show me that kit',
  },
  {
    title: 'Now try to rob the shop',
    text: 'Pick an attack and press its button. It goes to the real server, and the picture shows which check stops it. It takes no AI, except for the bottle.',
    to: '/rob-the-shop',
    open: 'Open the harbour',
  },
  {
    title: 'Look under the hood',
    text: 'The small strip below the header shows each step as it happens. Every request, tool call, attack and check of this tab is listed there, with its time and the tokens it took.',
    to: '/under-the-hood',
    open: 'Open Under the hood',
  },
];
