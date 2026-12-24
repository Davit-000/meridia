import {instrumentBySlug} from '#/features/catalog/data/instruments';

/**
 * Whether the visitor's own reservations are the reason that none is left. The
 * stock is counted for each visitor, so nobody else can be.
 */
export const holdsAll = (slug: string, left: number) =>
  left < 1 && (instrumentBySlug(slug)?.units ?? 0) > 0;

/** What a visitor reads about the units that they can still reserve. */
export const stockWords = (slug: string, left: number) => {
  if (left > 0) return `${left} in stock`;
  return holdsAll(slug, left) ? 'You hold them all' : 'Out of stock';
};
