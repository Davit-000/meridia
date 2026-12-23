import type {LinkProps} from '@tanstack/react-router';

type TourStop = Readonly<{
  title: string;
  text: string;
  /** Where it happens, and the button that leads there from another page. */
  to: LinkProps['to'];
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
    text: 'Below the result, press Reserve this kit under one that suits today’s forecast. Or have a kit planned for today, without a game. Your device confirms it, and the server signs a token for that kit alone, good for one use. No AI can reserve without you, and nothing is charged. Above $500 it also takes a second person, which you can try under Reservations.',
    to: '/',
    open: 'Back to the game',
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
