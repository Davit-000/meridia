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
    text: 'Take an example trip and press Plan my kit. The AI’s light flies to each instrument that a tool call returned. The route is drawn once the shop has checked the plan.',
    to: '/',
    open: 'Open the chart',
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
