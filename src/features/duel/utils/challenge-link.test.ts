import {expect, it} from 'vitest';

import {INSTRUMENTS} from '#/features/catalog/data/instruments';
import {KIT_LETTERS} from '#/features/duel/data/kit-letters';
import {MISSIONS} from '#/features/duel/data/missions';
import {
  challengeLink,
  readChallenge,
} from '#/features/duel/utils/challenge-link';
import {allKits, judge} from '#/features/duel/utils/duel-rules';
import {TRIP_SLUGS} from '#/features/trips/data/trips';

const SHOP = 'https://shop.example';

/** What the friend's browser finds in the address. */
const opened = (link: string) => {
  const {pathname, hash} = new URL(link);
  return readChallenge(pathname.split('/').at(-1)!, hash.slice(1));
};

it('gives the friend the same path and the same kit', () => {
  const link = challengeLink(SHOP, 'aragats', [
    'summit-anemometer',
    'night-compass',
  ]);

  expect(opened(link)).toEqual({
    place: 'aragats',
    kit: ['summit-anemometer', 'night-compass'],
  });
});

it('carries every kit that may set off, on every path', () => {
  for (const place of TRIP_SLUGS) {
    for (const kit of allKits(place)) {
      const challenge = opened(challengeLink(SHOP, place, kit));
      expect(challenge?.kit.toSorted()).toEqual(kit.toSorted());
    }
  }
});

it('works out the same game from the link as from the kits', () => {
  const kit = ['summit-anemometer', 'night-compass', 'soil-moisture-probe'];
  const {kit: theirs} = opened(challengeLink(SHOP, 'aragats', kit))!;

  // The points of the whole game that `tests/browser/duel.spec.ts` plays.
  expect(judge({place: 'aragats', mine: [], theirs}).theirs.points).toBe(24);
});

it('names no instrument, no points and no person', () => {
  const link = challengeLink(SHOP, 'hornisgrinde', [
    'pocket-seismograph',
    'night-compass',
  ]);

  expect(link).toMatch(
    /^https:\/\/shop\.example\/challenge\/hornisgrinde#[a-z]{2}$/,
  );
  for (const {slug} of INSTRUMENTS) expect(link).not.toContain(slug);
});

it.each([
  ['a path that we do not have', 'everest', 'c'],
  ['a path that is a word of JavaScript', 'constructor', 'c'],
  ['no kit', 'aragats', ''],
  ['a letter of no instrument', 'aragats', 'c1'],
  ['an instrument that answers nothing on this path', 'aragats', 'l'],
  ['an instrument twice', 'aragats', 'cc'],
  ['words for the page to say', 'aragats', '<b>You lost</b>'],
  ['an escaped letter', 'aragats', '%63'],
  ['far too much', 'aragats', 'c'.repeat(100_000)],
])('opens nothing for %s', (_what, place, letters) => {
  expect(readChallenge(place, letters)).toBeNull();
});

it('opens nothing for a kit over the limits', () => {
  // The two dearest on Mount Aragats: $310 and $240, of $500.
  expect(readChallenge('aragats', 's')).not.toBeNull();
  expect(readChallenge('aragats', 'r')).not.toBeNull();
  expect(readChallenge('aragats', 'sr')).toBeNull();
});

it('has a letter of its own for each instrument that can be packed', () => {
  const slugs = TRIP_SLUGS.flatMap((place) =>
    MISSIONS[place].questions.map(({slug}) => slug),
  );
  for (const slug of slugs) expect(KIT_LETTERS).toHaveProperty(slug);
  const letters = Object.values(KIT_LETTERS);
  expect(new Set(letters).size).toBe(letters.length);
});
