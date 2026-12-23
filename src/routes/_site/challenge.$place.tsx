import {
  createFileRoute,
  useHydrated,
  useLocation,
} from '@tanstack/react-router';

import {readChallenge} from '#/features/duel/utils/challenge-link';
import {BrokenChallenge} from '#/features/duel/views/broken-challenge';
import {FirstScreen} from '#/features/duel/views/first-screen';
import {TRIPS} from '#/features/trips/data/trips';

/** A path of ours by its name in an address, or undefined. */
const tripNamed = (place: string) =>
  Object.values(TRIPS).find(({slug}) => slug === place);

/**
 * A friend's challenge. The kit is behind the # of the address, which browsers
 * keep to themselves, so the server knows the path and not the kit.
 */
export const Route = createFileRoute('/_site/challenge/$place')({
  head: ({params}) => {
    const trip = tripNamed(params.place);
    const title = trip
      ? `Can you out-pack your friend on ${trip.called}?`
      : 'A challenge | Meridian';
    const description =
      'Pack a kit for a real path. Then one real past night tests yours and your friend’s. It takes no account and no AI.';
    return {
      meta: [
        {title},
        {name: 'description', content: description},
        {property: 'og:title', content: title},
        {property: 'og:description', content: description},
        {name: 'robots', content: 'noindex'},
      ],
    };
  },
  component: ChallengePage,
});

function ChallengePage() {
  const {place} = Route.useParams();
  const letters = useLocation({select: ({hash}) => hash});
  const hydrated = useHydrated();
  const trip = tripNamed(place);
  const challenge = readChallenge(place, letters);
  if (!trip || (hydrated && !challenge)) return <BrokenChallenge />;

  return (
    <FirstScreen
      // Another link in the same tab starts afresh.
      key={place + letters}
      challenge={{place: trip.slug, kit: challenge?.kit}}
    />
  );
}
