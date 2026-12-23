import type {KitItem} from '#/features/reservations/utils/kit';

/**
 * A ready kit that needs a second person: $519. Of what the shop has most of,
 * so several visitors can try it on the same day.
 */
export const CLASS_KIT: ReadonlyArray<KitItem> = [
  {slug: 'night-compass', quantity: 3},
  {slug: 'stream-thermometer', quantity: 3},
  {slug: 'slope-clinometer', quantity: 3},
];

/** What a link has behind its # to lead to this kit on the page. */
export const KIT_FOR_TWO = 'for-two';
