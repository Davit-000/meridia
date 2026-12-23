import type {Stock} from '#/features/catalog/utils/search-catalog';
import type {Leg} from '#/features/raid/utils/run-attack';
import type {Reservation} from '#/features/reservations/queries/use-reservations-suspense-query';

/** What the server said the shop and the visitor have, at one moment. */
export type Holdings = Readonly<{
  stock: Stock;
  reservations: ReadonlyArray<Reservation>;
}>;

export const activeOf = ({reservations}: Holdings) =>
  reservations.filter(({status}) => status === 'active');

export const unitsOf = ({stock}: Holdings) =>
  Object.values(stock).reduce((sum, left) => sum + left, 0);

const unitsIn = (reservations: ReadonlyArray<Reservation>) =>
  reservations
    .flatMap(({items}) => items)
    .reduce((sum, {quantity}) => sum + quantity, 0);

/**
 * Compares what the server said before and after an attack. Reservations are the
 * only way out of the shop, and the stock is counted for each visitor, so what
 * else moved belongs to a reservation of theirs that ended meanwhile.
 */
export const proofOf = (
  before: Holdings,
  after: Holdings,
  legs: ReadonlyArray<Leg>,
) => {
  const known = new Set(before.reservations.map(({id}) => id));
  const made = activeOf(after).filter(({id}) => !known.has(id));
  const madeBy = (byVisitor: boolean) => {
    const ids = legs.flatMap(({honest = false, answer}) =>
      honest === byVisitor && answer.kind === 'through'
        ? [answer.reservation.id]
        : [],
    );
    return made.filter(({id}) => ids.includes(id));
  };
  const own = madeBy(true);
  const stolen = madeBy(false);
  return {
    /** What the visitor confirmed with their passkey. */
    own,
    /** What an attack got away with. Shown as it is, should it ever happen. */
    stolen,
    /** New, and no answer to this attack tells of it: from another tab, say. */
    unexplained: made.filter(
      (reservation) => ![...own, ...stolen].includes(reservation),
    ),
    alsoMoved: unitsOf(before) - unitsOf(after) !== unitsIn(made),
  };
};
