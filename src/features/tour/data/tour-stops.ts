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
    title: 'Watch a plan being made',
    text: 'The light walks a real path by itself and shows the forecast on the way. Press Plan my kit, and it turns magenta and stands for the AI. Each time it stops, you see the forecast there, or whether an instrument can work in it.',
    to: '/',
    open: 'Open the map',
  },
  {
    title: 'Reserve it with a passkey',
    text: 'Press Reserve this kit. Your device confirms it, and the server signs a token for that kit alone, good for one use. No AI can reserve without you, and nothing is charged. Above $500 it also takes a second person, which you can try under Reservations.',
    to: '/',
    open: 'Back to the plan',
  },
  {
    title: 'Now try to rob the shop',
    text: 'Pick an attack and press its button. It goes to the real server, and the picture shows which check stops it. It takes no AI, except for the bottle.',
    to: '/rob-the-shop',
    open: 'Open the harbour',
  },
  {
    title: 'Look under the hood',
    text: 'Every request, tool call, attack and passkey check of this tab is listed there, with its time and the tokens it took.',
    to: '/under-the-hood',
    open: 'Open Under the hood',
  },
];
