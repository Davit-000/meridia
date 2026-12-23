import type {TripSlug} from '#/features/trips/data/trips';

import {toast} from 'sonner';

const idFor = (place: TripSlug) => `game-${place}`;

/**
 * Tells a visitor on another page that both kits are packed. It stays until
 * they press or close it, since an AI account paid for this game.
 */
export const announceGame = (place: TripSlug, onView: () => void) =>
  toast.success('Both kits are packed', {
    id: idFor(place),
    duration: Infinity,
    action: {label: 'View', onClick: onView},
    cancel: {label: 'Close', onClick: () => undefined},
  });

export const dismissGame = (place: TripSlug) => toast.dismiss(idFor(place));
