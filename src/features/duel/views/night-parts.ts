import {later} from '#/components/common/later';

// The night and its result, which nobody sees before both kits are packed. So
// their code is not in the first load, and comes while the visitor packs.

export const NightPanel = later(
  async () => (await import('#/features/duel/views/night-panel')).NightPanel,
  {name: 'The score'},
);

export const NightDetails = later(
  async () =>
    (await import('#/features/duel/views/night-details')).NightDetails,
  {name: 'The two kits'},
);

/** Beside the lights on the map. The score has the same words. */
export const NightNote = later(
  async () => (await import('#/features/duel/views/night-note')).NightNote,
  {name: 'The note', place: () => null},
);

/** Ends when all of it is there or did not load. */
export const preloadNight = () =>
  Promise.all([
    NightPanel.preload(),
    NightDetails.preload(),
    NightNote.preload(),
  ]);
