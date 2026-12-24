import type {Duel, Verdict} from '#/features/duel/utils/duel-rules';

import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {bestPoints, judge, kitItems} from '#/features/duel/utils/duel-rules';
import {kitTotals} from '#/features/reservations/utils/kit';
import {TRIPS} from '#/features/trips/data/trips';
import {formatPrice, formatWeight} from '#/utils/format';

const nameOf = (slug: string) => instrumentBySlug(slug)?.name ?? slug;

const inSentence = (name: string) => name.replace(/^The /, 'the ');

/** Who won and why, in one or two sentences. The shop writes them, not an AI. */
export const verdictWords = (
  {place}: Pick<Duel, 'place'>,
  {winner, byPrice, turned, ...kits}: Verdict,
  /** Who packed the other kit, at the start of a sentence. */
  rival: string,
): Readonly<{title: string; why: string}> => {
  const {mine, theirs} = kits;
  if (winner === 'nobody') {
    return {
      title: `Nobody wins, ${mine.points} to ${theirs.points}`,
      why: 'You both packed the same kit.',
    };
  }
  const loser = winner === 'mine' ? 'theirs' : 'mine';
  const wins = winner === 'mine' ? 'You win' : `${rival} wins`;
  if (byPrice) {
    const [cheap, dear] = [winner, loser].map((side) =>
      kitTotals(kitItems(kits[side as typeof winner].kit)),
    );
    return {
      title: `${wins} at ${mine.points} points each`,
      why:
        cheap!.priceUsd < dear!.priceUsd
          ? `With the same points the cheaper kit wins: ${formatPrice(cheap!.priceUsd)} against ${formatPrice(dear!.priceUsd)}.`
          : `With the same points and price the lighter kit wins: ${formatWeight(cheap!.weightGrams)} against ${formatWeight(dear!.weightGrams)}.`,
    };
  }
  const title = `${wins}, ${kits[winner].points} to ${kits[loser].points}`;
  const best = kits[winner].answers
    .filter(({slug}) => !kits[loser].kit.includes(slug))
    .toSorted((a, b) => b.points - a.points)[0];
  const lead = best
    ? `${winner === 'mine' ? 'Your' : `${rival}’s`} ${nameOf(best.slug)} brought ${best.points} points, and ${loser === 'mine' ? 'you' : 'the other kit'} had none.`
    : null;
  const stop = TRIPS[place].stops[turned?.stoppedAt ?? -1];
  const loss =
    turned && stop
      ? `${loser === 'mine' ? 'Your' : `${rival}’s`} ${nameOf(turned.slug)} stopped at ${inSentence(stop.name)}, which cost ${turned.lost} points.`
      : null;
  return {title, why: [lead, loss].filter(Boolean).join(' ')};
};

/** The end of a game: who won and why, and what the best kit would have got. */
export const resultWords = (duel: Duel, rival: string) => {
  const verdict = judge(duel);
  const {title, why} = verdictWords(duel, verdict, rival);
  const best = bestPoints(duel.place);
  const most = Math.max(verdict.mine.points, verdict.theirs.points);
  return {
    title,
    why: `${why} ${
      most < best
        ? `The best possible kit brings ${best}.`
        : 'No other kit brings more.'
    }`,
  };
};
